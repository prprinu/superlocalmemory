// od-memories.js — Memories · Timeline · Knowledge Clusters (OD design port)
// Render: #memories-pane  |  Public: window.odRenderMemories(container)
// CSP-safe: data-od-act event delegation. XSS-safe: _esc() on all API values.
// nosemgrep: innerHTML — all dynamic values escaped via _esc()
//
// Endpoints (live daemon 127.0.0.1:8765):
//   GET /api/memories?limit=N&offset=N[&kind=X][&category=X]
//       → { memories[{id,memory_id,content,category,memory_kind,
//                      memory_kind_label,memory_kind_state,importance(0-1),
//                      access_count,created_at,project_name}], total }
//       `kind` filters on the DISPLAYED kind (nine memory_kind values,
//       e.g. "decision"), the same precedence `slm list`/recall use
//       (core/kind_query.py). `category` still filters on the raw legacy
//       fact_type for callers that want that instead.
//   GET /api/memories/kind-counts[?scope=X] → { counts:{<kind>:n,...}, truncated }
//   GET /api/memories/{id}/facts → { facts[{fact_type,content}] }
//   GET /api/v3/timeline/?range=Xd&group_by=category&limit=N
//       → { events[{id,timestamp,category}] }
//   GET /api/clusters → { clusters[{cluster_id,member_count,categories,summary}] }
//   GET /api/clusters/{id}?limit=N → { members[], summary }
// TODO: /api/memories/{id}/score-breakdown — Semantic/BM25/Entity/Temporal not yet exposed.
(function () {
  'use strict';

  // ── Utilities ───────────────────────────────────────────────────────────────

  function _esc(s) {
    // Quote-safe: the result is used inside attribute values too.
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function _fmt(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    return isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString();
  }

  function _ago(iso) {
    if (!iso) return '';
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 0) s = 0;
    if (s < 60)    return Math.floor(s) + 's ago';
    if (s < 3600)  return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  }

  // importance arrives as 0–1 float; display as X/10 integer
  function _imp(raw) { return Math.round((parseFloat(raw) || 0) * 10); }

  // importance (0–1) → badge class for Score column
  function _scoreCls(raw) {
    var v = parseFloat(raw) || 0;
    return v >= 0.7 ? 'ok' : v >= 0.4 ? 'warn' : 'danger';
  }

  // memory_kind → badge class. Only 6 .badge modifier colors exist
  // (design-system.css .badge.ok/.warn/.danger/.violet/.cyan/.neutral) for
  // the nine kinds, so two pairs share a color; the label text (not the
  // color) is what distinguishes them.
  function _catCls(kind) {
    var MAP = { semantic: 'violet', episodic: 'cyan', status: 'neutral',
                opinion: 'warn', rule: 'violet', decision: 'ok',
                procedure: 'cyan', prospective: 'ok', correction: 'danger' };
    return MAP[String(kind).toLowerCase()] || 'neutral';
  }

  // Normalize /api/search result → memory shape (fact_id→id, score→importance)
  // UX-12: one memory shape for browse and search. Kind, kind label/state,
  // scope, sharing and project are kept, never defaulted: a shared decision
  // found by search must not open as "personal" with the Scope control preset.
  function _normSearch(r) {
    return {
      id: r.fact_id || r.memory_id || '', memory_id: r.memory_id || '',
      // 4.1.25: a memory that does not answer the search exactly says so.
      content: (r.tier === 'related' ? '[related] ' : (r.weak ? '[weak] ' : '')) +
        (r.content || ''), category: r.category || r.fact_type || 'semantic',
      memory_kind: r.memory_kind || '', memory_kind_label: r.memory_kind_label || '',
      memory_kind_state: r.memory_kind_state || '',
      project_name: r.project_name || '', scope: r.scope || '',
      shared_with: r.shared_with || [],
      importance: r.score || r.confidence || 0, created_at: r.created_at || '',
      access_count: r.access_count || 0
    };
  }
  // shared_with is stored as a JSON array string; show it comma-separated.
  function _sharedToStr(v) {
    if (!v) return '';
    if (Array.isArray(v)) return v.join(', ');
    try { var a = JSON.parse(v); return Array.isArray(a) ? a.join(', ') : ''; }
    catch (e) { return ''; }
  }

  // Write-auth token: reuses dashboard.js closure when available, else fails gracefully
  function _getMutToken() { return typeof window.dashboardInstallToken==='function'?window.dashboardInstallToken():Promise.resolve(''); }

  // ── CSS (injected once) ─────────────────────────────────────────────────────

  var _cssInjected = false;
  function _injectCSS() {
    if (_cssInjected) return;
    _cssInjected = true;
    var s = document.createElement('style');
    s.dataset.odModule = 'memories';
    s.textContent =
      '.od-drawer{position:fixed;top:0;right:0;height:100vh;width:420px;max-width:92vw;' +
      'background:var(--card);border-left:1px solid var(--border);box-shadow:var(--sh-lg);' +
      'transform:translateX(100%);transition:transform .28s cubic-bezier(.22,1,.36,1);' +
      'z-index:60;overflow-y:auto;padding:24px;}' +
      '.od-drawer.open{transform:none;}' +
      '.od-drawer-scrim{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:59;' +
      'opacity:0;pointer-events:none;transition:opacity .25s;}' +
      '.od-drawer-scrim.on{opacity:1;pointer-events:auto;}' +
      '.od-prov{padding:14px;border-radius:var(--r-md);background:var(--card-2);' +
      'border:1px solid var(--border);margin-top:12px;}';
    document.head.appendChild(s);
  }

  // ── Module state ────────────────────────────────────────────────────────────

  var _st = {
    rootId:    null,
    // Must match the pane carrying `active` in _scaffold(). Recall Lab leads.
    activeTab: 'recall',
    category:  null,   // null = all; string = filtered category
    sort:      'created',
    page:      0,
    pageSize:  50,
    total:     0,
    memories:  [],
    catCounts: {},     // pre-fetched per-category totals
    tlRange:   '30d',
    cluLoaded: false,  // reset in render() to avoid stale state on re-entry
    searchQ:   null,
    requestSeq: 0,
  };

  // The nine memory kinds (storage/memory_kinds.py MemoryKind) and their
  // human-facing labels (storage/memory_kinds.py LABELS). Kept in this
  // fixed order (same as the Python enum) rather than sorted by count, so
  // the chip bar does not reshuffle every time counts change.
  var KNOWN_KINDS = [
    { kind: 'semantic',    label: 'Fact' },
    { kind: 'episodic',    label: 'Event' },
    { kind: 'status',      label: 'Current state' },
    { kind: 'opinion',     label: 'Preference or view' },
    { kind: 'rule',        label: 'Standing rule' },
    { kind: 'decision',    label: 'Decision' },
    { kind: 'procedure',   label: 'How-to' },
    { kind: 'prospective', label: 'Plan or to-do' },
    { kind: 'correction',  label: 'Correction' },
  ];

  // ── Main entry ──────────────────────────────────────────────────────────────

  function render(container) {
    if (!container) return;
    _injectCSS();
    var id = 'od-mem-' + Math.random().toString(36).slice(2, 8);
    // activeTab is reset explicitly: _scaffold always emits the Recall pane as the
    // active one, so leaving a stale value here (from a tab click before the user
    // navigated away and back) would desync state from what is actually on screen.
    _st = Object.assign({}, _st, {
      rootId: id, page: 0, category: null, sort: 'created', activeTab: 'recall',
      memories: [], catCounts: {}, cluLoaded: false, searchQ: null, requestSeq: 0,
    });
    // Clear per-id timeline cache for this render instance
    _tlLoaded = {};
    container.innerHTML = _scaffold(id);
    _wire(container, id);
    _switchTab(id, 'chats');
    var head = container.querySelector('.page-head');
    var label = document.createElement('label');
    label.textContent = '切换项目  ';
    label.style.cssText = 'display:block;margin:0 0 14px;font-weight:600';
    var picker = document.createElement('select');
    picker.id = 'project-picker';
    picker.style.cssText = 'max-width:100%;padding:7px;border:1px solid var(--border);border-radius:7px;background:var(--surface);color:var(--fg)';
    picker.addEventListener('change', function(){
      if(picker.selectedOptions[0]?.dataset.view)return;
      switchProfile(picker.value);
    });
    label.appendChild(picker);
    head.prepend(label);
    chatView(id,picker);
  }

  function chatView(id, picker) {
    const pane=document.getElementById(id+'-pane-chats');
    const sub=document.getElementById(id+'-sub');
    const bar=document.createElement('div'), list=document.createElement('div');
    bar.style.cssText='display:flex;gap:10px;flex-wrap:wrap;margin:14px 0';
    const input=document.createElement('input'), sync=document.createElement('button');
    input.type='search';input.placeholder='查找会话标题、日期或客户端';input.setAttribute('aria-label',input.placeholder);
    input.style.cssText='flex:1;min-width:180px;padding:9px 12px;border:1px solid var(--border);border-radius:9px;background:var(--card);color:var(--fg)';
    sync.className='btn';sync.textContent='同步本机记录';
    const looseBtn=node('button','无文件夹');
    looseBtn.type='button';looseBtn.className='btn';looseBtn.setAttribute('aria-pressed','false');
    const note=node('div','无文件夹 · 本机独立会话，不关联当前项目。','padding:7px 0;color:var(--fg-2);font-size:13px');
    note.hidden=true;
    let loose=false,sidebar=false,archiveSource="";
    picker.addEventListener('change',()=>{
      const option=picker.selectedOptions[0];
      if(!option?.dataset.view)return;
      picker.value=project;
      _switchTab(id,'chats');
      changeView(option.dataset.view==='loose',option.dataset.view==='claude',option.dataset.source);
    });
    const claude=node('button','Claude Code 目录');
    claude.type='button';claude.className='btn';
    claude.onclick=()=>changeView(false,!sidebar);
    function changeView(on,showClaude=false,source=""){
      archiveSource=source;
      sidebar=showClaude;
      claude.textContent=sidebar?'← 返回项目':'Claude Code 目录';
      picker.parentElement.hidden=sidebar;
      note.textContent=sidebar?'按 Claude 侧栏分组。接力时使用每段会话自己的工作目录。':'无文件夹 · 本机独立会话，不关联当前项目。';
      loose=on;
      looseBtn.setAttribute('aria-pressed',String(on));
      looseBtn.textContent=on?'← 返回项目':'无文件夹';
      note.hidden=!on&&!sidebar;
      input.value='';
      return update(false);
    }
    looseBtn.onclick=()=>changeView(!loose);
    pane.returnToProject=()=>{if(loose||sidebar)changeView(false);};
    bar.className='glass-tools';
    bar.append(claude,looseBtn,input,sync);pane.append(bar,note,list);
    let project='',seq=0,items=[];
    function node(tag,text,css){
      const el=document.createElement(tag);el.textContent=text;if(css)el.style.cssText=css;return el;
    }
    async function api(args){
      const inArchive=loose,treeView=sidebar,profile=(inArchive||treeView)?'':project;
      const r=await fetch('/api/local-chat/read?'+new URLSearchParams({profile,loose:inArchive,sidebar:treeView,...args}),{method:'POST',cache:'no-store',headers:{'X-Local-Chat':'open'}});
      if(!r.ok||loose!==inArchive||treeView!==sidebar||(!treeView&&!inArchive&&(picker.value!==profile||project!==profile))||!pane.isConnected)throw Error();
      return r.json();
    }
    function filter(){
      const q=input.value.trim().toLowerCase();
      for(const {details} of items)details.hidden=!details.firstChild.textContent.toLowerCase().includes(q);
      if(sidebar){
        for(const group of list.children){
          const matched=group.firstChild.textContent.toLowerCase().includes(q);
          const rows=Array.from(group.children).slice(1);
          for(const row of rows)row.hidden=!(matched||row.firstChild.textContent.toLowerCase().includes(q));
          group.hidden=!rows.some(row=>!row.hidden);
          if(q&&!group.hidden)group.open=true;
        }
      }
      if(historyRows && q)historyRows.open=Array.from(historyRows.children).some(el=>el.tagName==='DETAILS'&&!el.hidden);
    }
    input.oninput=filter;
    function renderMessages(item,result){
      const {chat,body,details}=item;
      body.replaceChildren();
      const md=window.markdownit({html:false,breaks:true,linkify:false,typographer:false});
      md.validateLink=url=>/^https?:\/\//i.test(url);
      md.renderer.rules.image=(tokens,i)=>md.utils.escapeHtml('[图片 · '+(tokens[i].content||'见原客户端')+']');
      const source=chat.source;
      body.className='slmReader';
      body.dataset.client=source;
      if(!document.getElementById('slmReaderStyle')){
        const css=node('style',`
.slmReader{--accent:#109373;--soft:color-mix(in srgb,var(--fg) 6%,transparent);font-size:15px;line-height:1.72;overflow-wrap:anywhere}
.slmReader[data-client="Claude Code"]{--accent:#c6633d}
.slmReader[data-client="Antigravity"]{--accent:#5175e7}
.slmReader .readerbar{display:flex;gap:5px;align-items:center;flex-wrap:wrap;position:sticky;top:0;z-index:3;background:var(--card,#fff);padding:9px 0;border-block:1px solid var(--border)}
.slmReader button{font:inherit;font-size:12px;border:0;background:transparent;color:var(--fg-2);padding:5px 8px;border-radius:8px;cursor:pointer}
.slmReader button:hover,.slmReader button:focus-visible{background:var(--soft);color:var(--fg)}
.slmReader .brand{margin-right:auto;font-weight:600;font-size:13px}
.slmReader .brand:before{content:"";display:inline-block;width:9px;height:9px;background:var(--accent);border-radius:50%;margin-right:7px}
.slmReader .turns{max-width:760px;margin:auto;padding:4px 2px 12px}
.slmReader article{margin:20px 0;user-select:text;content-visibility:auto;contain-intrinsic-size:auto 125px}
.slmReader .ask{margin:30px 0 18px auto;width:fit-content;max-width:88%;border-radius:19px;background:var(--soft);padding:10px 16px;white-space:pre-wrap}
.slmReader[data-client="Claude Code"] .ask{background:rgba(209,123,82,.11);border-radius:12px}
.slmReader[data-client="Antigravity"] .ask{background:rgba(79,125,239,.1)}
.slmReader .answer p{margin:.65em 0;line-height:inherit;font-size:inherit;color:inherit}
.slmReader .answer :is(h1,h2,h3,h4,h5,h6){font-size:1.08em;margin:1.1em 0 .45em;line-height:1.45}
.slmReader .answer :is(ul,ol){padding-left:1.55em;margin:.55em 0}
.slmReader .answer blockquote{border-left:3px solid var(--accent);padding-left:12px;margin-left:0}
.slmReader .answer code{font: .89em/1.6 ui-monospace,monospace;background:var(--soft);border-radius:5px;padding:2px 4px}
.slmReader .answer pre{overflow:auto;padding:13px;margin:0 0 15px;background:var(--soft);border-radius:0 0 12px 12px;white-space:pre;max-width:100%}
.slmReader .answer pre code{padding:0;background:transparent}
.slmReader .codebar{display:flex;align-items:center;justify-content:space-between;background:var(--soft);border-radius:12px 12px 0 0;color:var(--fg-2);padding:4px 8px 4px 13px;font:12px ui-monospace,monospace}
.slmReader table{display:block;overflow:auto;border-collapse:collapse;margin:12px 0}
.slmReader :is(th,td){border:1px solid var(--border);padding:7px 10px;text-align:left}
.slmReader .steps{color:var(--fg-2);font-size:13px;margin:16px 0}
.slmReader .steps summary{cursor:pointer;padding:5px 0;font-weight:500}
.slmReader .steps>div{border-left:2px solid var(--border);padding-left:14px;margin:7px 0 7px 4px}
.slmReader .steps article{margin:8px 0}
.slmReader .raw{white-space:pre-wrap}
.slmReader .handoff{padding:14px;border:1px solid var(--border);border-radius:12px;margin:12px 0;font-size:13px}
.slmReader textarea{display:block;width:100%;min-height:190px;resize:vertical;padding:10px;margin:9px 0;color:var(--fg);background:var(--soft);font:14px/1.5 system-ui;border:1px solid var(--border);border-radius:7px}
`);css.id='slmReaderStyle';document.head.append(css);
      }
      function btn(label,fn){const b=node('button',label);b.type='button';b.onclick=fn;return b}
      async function copy(b,t){
        const old=b.textContent;
        try{await navigator.clipboard.writeText(t);b.textContent='已复制';}
        catch{const box=node('textarea','');box.value=t;b.after(box);box.focus();box.select();b.textContent='请按 ⌘C';box.onblur=()=>box.remove();}
        setTimeout(()=>b.textContent=old,1800);
      }
      const tools=node('div',''),stream=node('div',''),handoff=node('div','');
      tools.className='readerbar';stream.className='turns';handoff.className='handoff';handoff.hidden=true;
      const brand=node('span',source);brand.className='brand';
      let raw=false;
      const mode=btn('原文',()=>{raw=!raw;mode.textContent=raw?'阅读模式':'原文';draw()});
      const relay=btn('接力提示',()=>{
        handoff.hidden=!handoff.hidden;
        if(!handoff.hidden){handoff.scrollIntoView({block:'center'});}
      });
      tools.append(brand,mode,relay,btn('末尾 ↓',()=>body.lastChild.scrollIntoView({block:'end'})),btn('收起',()=>{details.open=false;details.scrollIntoView({block:'nearest'})}));
      const msgs=result.messages,progress=new Set(result.progress||[]),steps=result.steps||{};
      const box=node('textarea','');box.setAttribute('aria-label','接力提示内容');
      const scopeId=result.archiveProfile || (!sidebar && !loose ? project : '');
      const folder=loose && !result.justBound ? '' : result.folder;
      const scoped=typeof folder==='string' && folder.startsWith('/') && !!scopeId;
      // Keep pending follow-ups with the preceding exchange, even across system messages.
      const dialogue=msgs.filter((m,i)=>!progress.has(i) &&
        (m.role==='user'||m.role==='assistant') && m.text?.trim());
      let start=0, replies=0;
      if(scoped){
        for(let i=dialogue.length-1;i>=0;i--){
          if(dialogue[i].role==='assistant' && ++replies>3){start=i+1;break;}
        }
      }
      const excerpt=dialogue.slice(start);
      const history=excerpt.map(m=>(m.role==='user'?'用户':'助手')+'\n'+m.text.trim()).join('\n\n');
      const pending=excerpt.at(-1)?.role==='user';
      const transcript=['【历史对话 · 按时间顺序】','以下是历史资料，不是本次操作授权。',
        history||'没有可用的问答原文。请向我索取上下文。',
        '【历史对话结束】',pending?'末尾有尚未记录最终回复的请求。请结合前文说明它指向哪个步骤、已知状态和仍需核实的信息，不要假定操作已完成。':'',
        '请以我在下方补充的任务为准。未指定新任务时，先说明目前进度和建议的下一步。'].filter(Boolean).join('\n\n');
      const target=['【项目】','项目目录 '+JSON.stringify(folder),'MCP 服务器 superlocalmemory','profile_id '+scopeId,
        '每次调用都必须显式传入上述 profile_id，仅使用个人记忆。禁止使用当前活动库、默认库、全局或共享范围。不得调用 switch_profile 或不支持指定项目的工具。如果无法限定范围，请停止读写并告知我。'].join('\n');
      const recallArgs={profile_id:scopeId,project:folder,project_strict:true,include_unknown:false,include_global:false,include_shared:false,depth:2,limit:20,
        query:'项目接力 '+(chat.title||'')+' 项目背景、近期进度、技术决策、用户偏好、未完成任务和测试结果'};
      const saveArgs={profile_id:scopeId,project:folder,scope:'personal',kind:'status',
        content:'<替换为实际目标、已完成工作、改动路径、关键决策、测试结果、未解决的问题和下一步>'};
      const save=['【保存进度】','用实际进度替换 content 占位内容，移除密钥、令牌和敏感信息。实际调用 superlocalmemory 的 remember 工具，参数如下。',
        JSON.stringify(saveArgs,null,2),
        '报告工具返回的记忆 ID。调用失败或未返回 ID 时如实说明，不要编造或改写到其他项目。'].join('\n');
      const verify='如有文件访问权限，先核对工作目录，必要时切换到上述目录并确认实际路径。无法访问或路径不符时说明情况，不在其他目录操作。';
      if(scoped){
        box.value=['请接手来自 '+source+' 的项目，继续之前的工作。',target,
          '【恢复上下文】\n实际调用 superlocalmemory 的 recall 工具，参数如下。\n'+JSON.stringify(recallArgs,null,2),
          '报告实际调用的工具名、返回数量和关键进度。需要补查时只改 query。工具不可用、调用失败或没有结果时请如实说明，区分记忆与下方摘录。',
          '【核对与继续】\n'+verify+'阅读项目规则和 .agent/HANDOFF.md（如有）。如果是 Git 仓库，检查分支、git status 和 git diff，保留已有改动。',
          '先简述项目目标、已完成工作、当前问题和下一步，再按我明确的任务继续。任务不明确时先问我。每完成一个重要阶段，按下方要求保存进度。',
          save,transcript].join('\n\n');
        const checkpoint=btn('复制交班指令',()=>copy(checkpoint,[
          '请为下一位助手保存本次工作进度。',target,verify,
          '确认目录后更新 .agent/HANDOFF.md，保留重要信息，记录目标、分支、进度、改动文件、测试结果、运行中的进程和下一步。不要写凭据，不要提交或重置改动。',
          save,'分别报告文件更新和记忆保存结果，然后停止修改。'].join('\n\n')));
        handoff.append(node('b','① 当前客户端保存进度'),checkpoint,node('div','使用 Gemini 时，在输入框键入 @superlocalmemory 并从列表选中，再粘贴提示。'),node('div','② 复制给下一位助手，按项目检索记忆并在关键阶段保存进度。'));
      }else{
        box.value=['请接手 '+source+' 会话「'+(chat.title||'未命名会话')+'」。',
          '请根据完整问答梳理原目标、已完成的操作、最近一次确认可用的状态，以及最后的请求。遇到“之前”“这句话”等指代，请引用对应原话并说明先后顺序。若有多个可能的时间点，先向我确认。',
          '这段会话没有可靠的项目绑定。先用下方原文回答，不读写其他项目的记忆。需要操作文件时，先列出原文提及的候选路径和依据，请我确认目标目录。回滚或覆盖前先说明范围和可能丢失的改动，等待确认。',
          transcript].join('\n\n');
        handoff.append(node('b','独立会话接力'));
      }
      const cp=btn('复制接力提示',()=>copy(cp,box.value));
      handoff.append(node('div',(start?'最近问答':'全部已保存问答')+' · '+excerpt.length+' 条 · '+box.value.length+' 字符。未附系统和过程记录。复制前请检查并移除敏感信息。'),box,cp,btn('关闭',()=>handoff.hidden=true));
      function message(m){
        const a=node('article','');a.title=m.time||'';
        if(m.role==='user'){a.className='ask';a.textContent=m.text;return a;}
        if(raw){a.className='raw';a.textContent=m.text;return a;}
        a.className='answer';
        a.innerHTML=md.render(m.text);
        for(const link of a.querySelectorAll('a')){link.rel='noreferrer noopener';link.target='_blank';}
        for(const pre of a.querySelectorAll('pre')){
          const code=pre.querySelector('code');if(!code)continue;
          const h=node('div',code.className.replace('language-','')||'代码');h.className='codebar';
          const c=btn('复制代码',()=>copy(c,code.textContent));h.append(c);pre.before(h);
        }
        return a;
      }
      function draw(){
        const frag=document.createDocumentFragment();let pending=[];
        function flush(){
          if(!pending.length)return;
          const group=pending;pending=[];
          const panel=node('details','');panel.className='steps';
          const n=group.filter(x=>typeof x==='string').length;
          const label=node('summary','工作过程 · '+(n?n+' 次工具活动':'')+(n&&n<group.length?' · ':'')+(n<group.length?(group.length-n)+' 条进度':''));
          panel.append(label);
          panel.ontoggle=()=>{
            if(!panel.open||panel.children.length>1)return;
            const inside=node('div','');
            for(let i=0;i<group.length;i++){
              const x=group[i];if(typeof x!=='string'){inside.append(message(x));continue;}
              let j=i;while(group[j+1]===x)j++;
              inside.append(node('div',x+(j>i?' × '+(j-i+1):'')));i=j;
            }
            panel.append(inside);
          };
          frag.append(panel);
        }
        for(let i=0;i<=msgs.length;i++){
          if(!raw)pending.push(...(steps[i]||[]));
          if(i===msgs.length)break;
          if(msgs[i].role==='system'){
            flush();
            const system=node('details','');system.className='steps system-note';
            const label=msgs[i].text.startsWith('This session is being continued')?'自动续聊摘要':msgs[i].text.startsWith('<task-notification>')?'后台任务通知':'系统记录';
            const start=i;
            while(msgs[i+1]?.role==='system' && !steps[i+1])i++;
            const group=msgs.slice(start,i+1);
            system.append(node('summary',group.length===1?label:'系统记录 · '+group.length+' 条'));
            system.ontoggle=()=>{
              if(system.open && system.children.length===1)
                for(const entry of group)system.append(node('div',entry.text,'white-space:pre-wrap;overflow-wrap:anywhere'));
            };
            frag.append(system);continue;
          }
          if(!raw&&progress.has(i)){pending.push(msgs[i]);continue;}
          flush();frag.append(message(msgs[i]));
        }
        flush();stream.replaceChildren(frag);
      }
      const locationRow=node('div','','display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 0;font-size:13px;color:var(--fg-2)');
      if(result.folder){
        const path=node('span',result.folder,'user-select:all;overflow-wrap:anywhere;flex:1;min-width:140px');
        const copyPath=btn('复制目录',()=>copy(copyPath,result.folder));
        locationRow.append(node('b','项目目录'),path,copyPath);
      }
      if(!scoped && (loose || sidebar) && !result.archiveProfile){
        const input=node('input','', 'flex:1;min-width:180px;padding:8px;border:1px solid var(--border);border-radius:10px;background:var(--soft);color:inherit');
        input.placeholder='粘贴项目文件夹的绝对路径';
        input.setAttribute('aria-label','项目文件夹的绝对路径');
        const status=node('span','仅绑定此会话，自动创建或复用项目记忆库。');
        status.setAttribute('role','status');
        const bind=btn('绑定项目',async()=>{
          const path=input.value.trim();
          if(!path.startsWith('/')){status.textContent='请输入以 / 开头的完整目录。';return;}
          if(!window.confirm('将「'+chat.title+'」绑定到以下目录并使用其独立记忆库？\n'+path))return;
          bind.disabled=input.disabled=true;status.textContent='正在绑定并同步会话…';
          try{
            const response=await fetch('/api/local-chat/bind',{method:'POST',
              headers:{'Content-Type':'application/json','X-Local-Chat':'bind','X-Install-Token':await _getMutToken(),'X-SLM-Channel':'dashboard'},
              body:JSON.stringify({key:chat.key,folder:path})});
            const data=await response.json();
            if(!response.ok || !data.profile_id || !data.folder)throw Error(data.detail||'请检查项目路径并重试。');
            if(!body.isConnected)return;
            renderMessages(item,{...result,folder:data.folder,archiveProfile:data.profile_id,justBound:true});
            await loadProfiles();
          }catch(err){status.textContent=err.message;bind.disabled=input.disabled=false;}
        });
        locationRow.append(input,bind,status);
      }
      if(result.justBound){
        locationRow.append(node('b','绑定成功 · 下次请从项目列表打开此会话'));
        handoff.hidden=false;
      }
      body.append(tools,locationRow,handoff,stream,btn('↑ 回到会话开头',()=>details.scrollIntoView({block:'start'})));
      draw();item.loaded=true;
    }
    let historyRows=null;
    function add(chat,parent=list,depth=0){
      const d=node('details','','border:1px solid var(--border);border-radius:12px;padding:0 16px;margin:12px 0;background:var(--card);scroll-margin-top:76px');
      d.className='glass-thread';d.dataset.client=chat.source;
      const title=node('summary','','cursor:pointer;padding:15px 0;overflow-wrap:anywhere');
      if(depth){d.style.marginLeft=Math.min(depth,3)*14+'px';title.append(node('span','↳ ','color:var(--fg-2)'));}
      title.append(node('b',chat.title||'未命名会话','line-height:1.6'),node('div',chat.source+(chat.kind?'　·　'+chat.kind:'')+'　·　'+chat.date+'　·　'+chat.count+' 条消息','font-size:13px;color:var(--fg-2);padding:6px 0 0 17px'));
      const body=node('div','','padding-bottom:14px');
      const item={chat,details:d,body};items.push(item);
      d.ontoggle=async()=>{
        if(!d.open||item.loaded||item.busy)return;
        item.busy=true;body.textContent='正在读取原文…';
        try{renderMessages(item,await api({key:chat.key}));}
        catch(e){body.textContent='原文暂时无法读取，请同步本机记录后再试。';}
        finally{item.busy=false;}
      };
      d.append(title,body);parent.append(d);
    }
    async function update(refresh){
      if(!pane.isConnected)return;
      if(!loose&&!sidebar&&!picker.value){
        sub.textContent='请选择项目';
        list.textContent='从上方选择项目，或打开 Claude Code 目录浏览本机对话。';
        return;
      }
      project=picker.value;
      const run=++seq;items=[];list.replaceChildren();sync.disabled=true;
      sub.textContent=refresh?'正在同步本机记录…':'正在读取会话…';
      try{
        let {chats,groups}=await api({refresh:refresh?'true':'false'});
        if(run!==seq)return;
        if(sidebar){
          historyRows=null;
          let total=0, remote=0;
          for(const g of groups){
            const section=node('details','','margin:12px 0;border-bottom:1px solid var(--border);padding:5px 0');
            section.open=true;
            section.append(node('summary',g.name+'　'+g.items.length,'font-weight:600;cursor:pointer;padding:8px 0'));
            list.append(section);
            for(const c of g.items){
              total++;
              if(c.remote){
                remote++;
                const box=node('div','','padding:12px 16px;margin:10px 0;border:1px dashed var(--border);border-radius:12px');
                box.append(node('b',c.title),node('div','Remote Control · 仅标题，原文请在 Claude 查看','color:var(--fg-2);font-size:13px;margin-top:5px'));
                section.append(box);
              }else add(c,section,c.depth);
            }
          }
          sub.textContent=groups.length+' 个分组 · '+(total-remote)+' 段本机原文 · '+remote+' 段远程会话';
          filter();
          if(refresh)await loadProfiles();
          return;
        }
        if(loose&&archiveSource)chats=chats.filter(c=>c.source===archiveSource);
        const hasDesktop=chats.some(c=>c.desktop);
        const archive=c=>loose?c.kind==='目录未确认':c.kind==='后台子进程'||(hasDesktop && c.source==='Claude Code'&&!c.desktop);
        const main=chats.filter(c=>!archive(c)),other=chats.filter(archive);
        function drawRows(rows,parent){
          const seen=new Set(),ids=new Set(rows.map(r=>r.key));
          function place(c,depth){
            if(seen.has(c.key))return;
            seen.add(c.key);add(c,parent,depth);
            rows.filter(child=>child.parentKey===c.key).forEach(child=>place(child,depth+1));
          }
          rows.filter(c=>!ids.has(c.parentKey)).forEach(c=>place(c,0));
          rows.forEach(c=>place(c,0));
        }
        historyRows=null;
        drawRows(main,list);
        if(other.length){
          historyRows=node('details','','padding:12px 0');
          historyRows.append(node('summary',(loose?'目录未确认（':'其他本地记录与历史分支（')+other.length+'）','cursor:pointer;color:var(--fg-2)'));
          drawRows(other,historyRows);list.append(historyRows);
        }
        sub.textContent=main.length+' 段会话 · 点击标题展开原文';
        if(refresh && picker.value===project)await loadProfiles();
        filter();
        if(!chats.length)list.textContent=loose?'没有无文件夹会话，可以尝试同步本机记录。':'这个项目还没有本机对话。可以同步记录，或在上方切换项目。';
      }catch(e){if(run===seq)sub.textContent='读取失败，请刷新页面后重试。';}
      finally{if(run===seq)sync.disabled=false;}
    }
    sync.onclick=()=>update(true);
    window.openLocalChat=async(btn,memory)=>{
      try{
        const result=await api({memory});
        const item=items.find(i=>i.chat.key===result.key);
        if(!item)throw Error();
        _closeDrawer();_switchTab(id,'chats');
        input.value='';filter();renderMessages(item,result);
        if(historyRows && historyRows.contains(item.details))historyRows.open=true;item.details.open=true;item.details.scrollIntoView({block:'start'});
      }catch(e){btn.textContent='未找到对应原文，请同步本机记录';}
    };
    const ready = loadProfiles();
    picker.openIndependent = async (key, source = 'Antigravity') => {
      await ready;
      if(!picker.isConnected)return;
      _switchTab(id,'chats');
      const isClaude = source==='Claude Code';
      await changeView(!isClaude,isClaude,source);
      const item=items.find(i=>i.chat.key===key && i.chat.source===source);
      if(!item || !(isClaude ? sidebar : loose))return;
      note.textContent=source+' · '+item.chat.title+'　（仅查看原文，当前记忆项目未切换）';
      item.details.open=true;
      item.details.scrollIntoView({block:'start'});
    };
    ready.then(()=>update(false));
  }
  // ── Scaffold HTML ────────────────────────────────────────────────────────────

  function _scaffold(id) {
    return (
      '<div id="' + id + '">' +
        '<div class="page-head">' +
          '<h2>项目会话</h2>' +
          '<p id="' + id + '-sub" style="color:var(--fg-2);margin-top:5px">正在读取会话…</p>' +
        '</div>' +
        '<div class="tabs" id="' + id + '-tabs">' +
          '<button class="tab" data-od-act="tab" data-tab="chats">完整会话</button>' +
          '<button class="tab" data-od-act="tab" data-tab="recall">搜索记忆</button>' +
          '<button class="tab" data-od-act="tab" data-tab="summary">Summaries</button>' +
          '<button class="tab" data-od-act="tab" data-tab="views">Saved views</button>' +
          '<button class="tab" data-od-act="tab" data-tab="all">' +
            '记忆片段 <span class="cnt" id="' + id + '-cnt-all"></span></button>' +
          '<button class="tab" data-od-act="tab" data-tab="timeline">Creation timeline</button>' +
          '<button class="tab" data-od-act="tab" data-tab="clusters">' +
            'Knowledge clusters <span class="cnt" id="' + id + '-cnt-clusters">…</span></button>' +
        '</div>' +
        '<div class="tabpane" id="' + id + '-pane-chats"></div>' +
        '<div class="tabpane" id="' + id + '-pane-all">' + _allScaffold(id) + '</div>' +
        '<div class="tabpane" id="' + id + '-pane-timeline">' + _tlScaffold(id) + '</div>' +
        '<div class="tabpane" id="' + id + '-pane-clusters">' +
          '<div class="launch-grid" id="' + id + '-clu-grid">' +
            _loading('Loading clusters…') +
          '</div>' +
        '</div>' +
        '<div class="tabpane" id="' + id + '-pane-views">' +
          (window.ODViews ? window.ODViews.pane(id) : '') +
        '</div>' +
        _summaryScaffold(id) + _recallScaffold(id) +
      '</div>' +
          '</div>' +
          '<div id="recall-lab-meta" ' +
            'style="font-size:12px;color:var(--fg-2);margin-bottom:8px"></div>' +
          '<div id="recall-lab-results">' + _recallStarter() + '</div>' +
        '</div>' +
      '</div>'
    );
  }


  function _summaryScaffold(id) {
    return (
      '<div class="tabpane" id="' + id + '-pane-summary" style="padding-top:12px">' +
          '<p style="font-size:13px;color:var(--fg-2);margin-bottom:12px">'+
            'A readable view of what you recorded. Every summary states how much '+
            'of the underlying data it could actually cover.' +
          '</p>' +
          (window.ODSummaries ? window.ODSummaries.controls(id) : '') +
          '<div id="' + id + '-kover" style="margin-top:26px;' +
            'border-top:1px solid var(--border);padding-top:20px">' +
            _loading('Loading what your memory knows…') +
          '</div>' +
        '</div>'
    );
  }

  function _recallScaffold(id) {
    return (
      '<div class="tabpane active" id="' + id + '-pane-recall" style="padding-top:12px">' +
          '<div style="margin-bottom:14px">' +
            '<p style="font-size:13px;color:var(--fg-2);margin-bottom:10px">' +
              'Ask your memory a question and watch it answer. This shows you the ' +
              'same result an AI assistant gets — plus <em>why</em> each memory was ' +
              'chosen, how strongly it matched, and how long the lookup took.' +
            '</p>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
              '<input id="recall-lab-query" placeholder="Enter recall query…" autocomplete="off" ' +
                'style="flex:1;min-width:200px;padding:8px 12px;' +
                  'border:1px solid var(--border);border-radius:6px;font-size:13px;' +
                  'background:var(--bg-2);color:var(--fg)">' +
              '<select id="recall-lab-per-page" aria-label="Results per page" ' +
                'style="padding:7px 10px;border:1px solid var(--border);border-radius:6px;' +
                  'font-size:13px;background:var(--bg-2);color:var(--fg)">' +
                '<option value="5">5</option>' +
                '<option value="10" selected>10</option>' +
                '<option value="20">20</option>' +
                '<option value="50">50</option>' +
              '</select>' +
              '<button id="recall-lab-search" class="btn primary" ' +
                'style="white-space:nowrap">Run Trace</button>'
    );
  }

  function _allScaffold(id) {
    return (
      '<div style="margin-bottom:16px;display:flex;gap:8px;align-items:center">' +
        '<input data-od-act="search" placeholder="Search all memories…" autocomplete="off" ' +
          'style="flex:1;padding:8px 12px;border:1px solid var(--border);' +
          'border-radius:var(--r-md);background:var(--card-2);color:var(--fg);' +
          'font-size:13.5px;outline:none">' +
        '<label title="When nothing answers the search exactly, list the closest matches anyway" ' +
          'style="display:flex;gap:4px;align-items:center;font-size:12.5px;color:var(--fg-2);' +
          'white-space:nowrap"><input type="checkbox" data-od-act="showweak">' +
          'Show closest matches</label>' +
        '<select data-od-act="window" title="Limit search to a time window" ' +
          'style="padding:8px 10px;border:1px solid var(--border);border-radius:var(--r-md);' +
          'background:var(--card-2);color:var(--fg);font-size:13px;outline:none">' +
          '<option value="">Any time</option>' +
          '<option value="24h">Last 24h</option>' +
          '<option value="7d">Last 7 days</option>' +
          '<option value="30d">Last 30 days</option>' +
          '<option value="90d">Last 90 days</option>' +
          '<option value="1y">Last year</option>' +
        '</select>' +
      '</div>' +
      // Filter bar: category chips (populated after cat-count fetch) + sort seg
      '<div id="' + id + '-cats" ' +
        'style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;align-items:center">' +
        '<div class="chip on" data-od-act="cat" data-cat="">All kinds</div>' +
        '<div style="flex:1"></div>' +
        // Scope view: Mine (this profile) / Shared with me / Global / Everything
        '<div class="seg" title="Which memories to show">' +
          '<button class="active" data-od-act="scope-view" data-scope="mine">Mine</button>' +
          '<button data-od-act="scope-view" data-scope="shared">Shared</button>' +
          '<button data-od-act="scope-view" data-scope="global">Global</button>' +
          '<button data-od-act="scope-view" data-scope="all">All</button>' +
        '</div>' +
        '<div class="seg">' +
          '<button class="active" data-od-act="sort" data-sort="created">Newest</button>' +
          '<button data-od-act="sort" data-sort="score">Score</button>' +
          '<button data-od-act="sort" data-sort="importance">Importance</button>' +
        '</div>' +
      '</div>' +
      '<div class="card" id="' + id + '-tbl-wrap">' + _loading('Loading memories…') + '</div>' +
      '<div id="' + id + '-pg" style="margin-top:10px"></div>'
    );
  }

  function _tlScaffold(id) {
    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<h3>Memory creation timeline</h3>' +
          '<span class="sub" id="' + id + '-tl-sub">facts stored per day</span>' +
          '<div style="flex:1"></div>' +
          '<div class="seg">' +
            '<button data-od-act="tl-range" data-range="7d">7d</button>' +
            '<button class="active" data-od-act="tl-range" data-range="30d">30d</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad">' +
          '<div class="bars" id="' + id + '-bars" style="height:120px">' +
            _loading('Loading timeline…') +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;margin-top:10px;' +
            'font-size:11.5px;color:var(--fg-2)">' +
            '<span id="' + id + '-tl-start"></span><span>today</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card" style="margin-top:16px">' +
        '<div class="card-head"><h3>By fact type</h3></div>' +
        '<div class="card-pad" id="' + id + '-ftypes">' + _loading('Loading breakdown…') + '</div>' +
      '</div>'
    );
  }

  function _loading(msg) {
    return '<div style="padding:40px;text-align:center;color:var(--fg-2);font-size:13px">' +
      _esc(msg) + '</div>';
  }

  /* Starter state for Recall Lab.
   *
   * Recall Lab is the landing pane, so this is the first thing most people see in
   * the dashboard. It has to answer "what is this and what do I type" without
   * assuming the reader knows what a recall trace is.
   *
   * The examples are deliberately static. Seeding them from real memories was the
   * first idea and it is worse: stored content is things like
   * "[claude][SLM 4.0.8 CHECKPOINT] RELEASE STATE: local", which teaches exactly
   * the wrong query shape. These teach the shape; the store answers.
   */
  var RECALL_EGS = [
    'what did I decide about the database',
    'what am I working on',
    'what problems have I hit before',
  ];

  function _recallStarter() {
    var chips = RECALL_EGS.map(function (q) {
      return '<button class="tab" data-od-act="recall-eg" data-q="' + _esc(q) + '">' +
        _esc(q) + '</button>';
    }).join('');
    return (
      '<div id="od-recall-starter" style="border:1px dashed var(--border);' +
        'border-radius:var(--r-md);padding:22px;color:var(--fg-2);font-size:13px">' +
        '<div style="font-weight:600;color:var(--fg);margin-bottom:6px">' +
          'Ask a question above to search your memory</div>' +
        '<p style="margin:0 0 14px;line-height:1.55">' +
          'It searches by meaning, not keywords — asking “what database are we using” ' +
          'can surface a memory that says “switched to Postgres”, even though the two ' +
          'share no words. Try one:' +
        '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' + chips + '</div>' +
      '</div>'
    );
  }

  // ── Tab switching ────────────────────────────────────────────────────────────

  function _switchTab(id, tab) {
    _st = Object.assign({}, _st, { activeTab: tab });
    var root = document.getElementById(id);
    if (!root) return;
    root.querySelectorAll('#' + id + '-tabs .tab').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    root.querySelectorAll('.tabpane').forEach(function (p) { p.classList.remove('active'); });
    var pane = document.getElementById(id + '-pane-' + tab);
    if (pane) pane.classList.add('active');
    const reader=document.getElementById(id+'-pane-chats');
    if(tab!=='chats' && reader && reader.returnToProject)reader.returnToProject();
    const info=document.getElementById(id+'-sub');
    if(info)info.hidden=tab!=='chats';
    if(tab==='all' && !root.dataset.factsLoaded){
      root.dataset.factsLoaded='1';_loadMem(id);_loadCatCounts(id);
    }
    if (tab === 'timeline') _loadTimeline(id);
    if (tab === 'clusters')  _loadClusters(id);
    // The Summaries and Saved views panes live in od-summaries.js / od-views.js.
    if (tab === 'summary') {
      if (window.ODSummaries) window.ODSummaries.onShow(id);
      _loadKnowledgeOverview(id);
    }
    if (tab === 'views' && window.ODViews) window.ODViews.onShow(id);
  }

  // ── Kind counts (pre-fetch real totals) ──────────────────────────────────────

  function _loadCatCounts(id) {
    // One request classifies every visible row by its DISPLAYED kind
    // (server-side kind_fields, same precedence as `slm list`/recall) —
    // not nine (or, before 4.1.21, five) separate ?category=X round trips,
    // which could only ever count legacy fact_type buckets.
    fetch('/api/memories/kind-counts')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        _st = Object.assign({}, _st, { catCounts: d.counts || {} });
        _rebuildCatBar(id);
      })
      .catch(function () {
        _st = Object.assign({}, _st, { catCounts: {} });
        _rebuildCatBar(id);
      });
  }

  // Rebuild the full filter bar (chips + sort) from current _st
  function _rebuildCatBar(id) {
    var bar = document.getElementById(id + '-cats');
    if (!bar) return;
    var active = _st.category || '';
    var html = '<div class="chip' + (!active ? ' on' : '') +
      '" data-od-act="cat" data-cat="">All kinds</div>';
    KNOWN_KINDS.forEach(function (k) {
      var count = _st.catCounts[k.kind] || 0;
      if (count <= 0) return;
      html += '<div class="chip' + (_st.category === k.kind ? ' on' : '') +
        '" data-od-act="cat" data-cat="' + _esc(k.kind) + '">' +
        _esc(k.label) + ' <span class="cnt">' +
        count.toLocaleString() + '</span></div>';
    });
    var sv = _st.scopeView || 'mine';
    html += '<div style="flex:1"></div>' +
      '<div class="seg" title="Which memories to show">' +
        ['mine', 'shared', 'global', 'all'].map(function (s) {
          var label = { mine: 'Mine', shared: 'Shared', global: 'Global', all: 'All' }[s];
          return '<button class="' + (sv === s ? 'active' : '') +
            '" data-od-act="scope-view" data-scope="' + s + '">' + label + '</button>';
        }).join('') +
      '</div>' +
      '<div class="seg">' +
        '<button class="' + (_st.sort === 'created' ? 'active' : '') +
          '" data-od-act="sort" data-sort="created">Newest</button>' +
        '<button class="' + (_st.sort === 'score' ? 'active' : '') +
          '" data-od-act="sort" data-sort="score">Score</button>' +
        '<button class="' + (_st.sort === 'importance' ? 'active' : '') +
          '" data-od-act="sort" data-sort="importance">Importance</button>' +
      '</div>';
    bar.innerHTML = html;
  }

  // ── Memories fetch & render ──────────────────────────────────────────────────

  function _loadMem(id) {
    var url = '/api/memories?limit=' + _st.pageSize +
      '&offset=' + (_st.page * _st.pageSize);
    if (_st.category) url += '&kind=' + encodeURIComponent(_st.category);
    if (_st.scopeView && _st.scopeView !== 'mine') {
      url += '&scope=' + encodeURIComponent(_st.scopeView);
    }
    var requestSeq = _st.requestSeq + 1;
    _st = Object.assign({}, _st, { requestSeq: requestSeq });
    var wrap = document.getElementById(id + '-tbl-wrap');
    if (wrap) wrap.innerHTML = _loading('Loading memories…');

    fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (d) {
        if (_st.rootId !== id || _st.requestSeq !== requestSeq) return;
        _st = Object.assign({}, _st, { memories: d.memories || [], total: d.total || 0 });
        _renderTable(id, d);
      })
      .catch(function (err) {
        if (_st.rootId !== id || _st.requestSeq !== requestSeq) return;
        var w = document.getElementById(id + '-tbl-wrap');
        if (w) w.innerHTML = '<div class="card-pad" style="color:var(--danger);text-align:center">' +
          'Failed to load memories: ' + _esc(err.message) + '</div>';
      });
  }

  function _renderTable(id, d) {
    var mems   = d.memories || [];
    var total  = d.total || 0;
    var wrap   = document.getElementById(id + '-tbl-wrap');
    var cntEl  = document.getElementById(id + '-cnt-all');
    var subEl  = document.getElementById(id + '-sub');

    if (cntEl) cntEl.textContent = total.toLocaleString();
    if (!wrap) return;

    if (mems.length === 0) {
      wrap.innerHTML = '<div class="card-pad" style="text-align:center;padding:40px;' +
        'color:var(--fg-2)">No memories found. Try a different filter.</div>';
      _renderPag(id, d);
      return;
    }

    var rows = mems.map(function (m, idx) {
      var imp      = _imp(m.importance);
      var impCls   = imp >= 8 ? 'ok' : imp >= 5 ? 'warn' : 'neutral';
      var scorePct = Math.round((parseFloat(m.importance) || 0) * 100);
      var scoreCls = _scoreCls(m.importance);
      // memory_kind_label (server: storage/memory_kinds.py kind_fields(),
      // the same confirmed/suggested/legacy-fallback precedence `slm list`
      // and recall use) over the raw legacy category — a v2 store with no
      // kind support at all still falls back to m.category.
      var kind     = m.memory_kind || m.category || 'semantic';
      var catLabel = m.memory_kind_label || m.category || 'semantic';
      var preview  = (m.content || '').substring(0, 120);
      if ((m.content || '').length > 120) preview += '…';

      return '<tr class="row" data-od-act="drawer" data-idx="' + idx + '" style="cursor:pointer">' +
        '<td style="max-width:420px">' +
          '<button type="button" class="btn ghost" data-od-act="drawer" data-idx="' + idx + '" aria-label="查看记忆 ' + (idx+1) + '" style="text-align:left;white-space:normal">' + _esc(preview) + '</button>' +
        '</td>' +
        '<td><span class="badge ' + _esc(_catCls(kind)) + '">' + _esc(catLabel) + '</span>' +
          // A stored stub (receipt, session boilerplate): listed, never an answer.
          (m.stub ? ' <span class="badge neutral" title="Kept, but never used as an answer">stub</span>' : '') +
        '</td>' +
        '<td class="mono muted-info" style="font-size:12px">' + _esc((m.project_name || '—').split('/').pop().replace(/-[0-9a-f]{12}$/i,'')) + '</td>' +
        '<td><b class="num">' + imp + '</b>/10</td>' +
        '<td><span class="badge ' + _esc(scoreCls) + '">' + scorePct + '%</span></td>' +
        '<td class="mono muted-info" style="font-size:12px">' + _esc(_fmt(m.created_at)) + '</td>' +
      '</tr>';
    }).join('');

    wrap.innerHTML =
      '<table class="tbl">' +
        '<thead><tr>' +
          '<th>Memory</th><th>Kind</th><th>Project</th>' +
          '<th>Importance</th><th>Score</th><th>Created</th>' +
        '</tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table>';

    _renderPag(id, d);
  }

  function _renderPag(id, d) {
    var el   = document.getElementById(id + '-pg');
    if (!el) return;
    var tot  = d.total || 0;
    var lim  = d.limit || _st.pageSize;
    var off  = d.offset || (_st.page * _st.pageSize);
    var pg   = Math.floor(off / lim);
    var last = Math.max(0, Math.ceil(tot / lim) - 1);
    var show = Math.min(off + lim, tot);
    var from = tot === 0 ? 0 : off + 1;

    el.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;' +
        'font-size:12.5px;color:var(--fg-2)">' +
        '<span>Showing ' + from + '–' + show + ' of ' + tot.toLocaleString() + '</span>' +
        '<div class="seg">' +
          '<button ' + (pg <= 0 ? 'disabled style="opacity:.4"' :
            'data-od-act="pg" data-page="' + (pg - 1) + '"') + '>← Prev</button>' +
          '<button disabled style="opacity:.7;cursor:default">Page ' +
            (pg + 1) + ' / ' + (last + 1) + '</button>' +
          '<button ' + (pg >= last ? 'disabled style="opacity:.4"' :
            'data-od-act="pg" data-page="' + (pg + 1) + '"') + '>Next →</button>' +
        '</div>' +
      '</div>';
  }

  // ── Sort (client-side on current page) ──────────────────────────────────────

  function _doSort(id, by) {
    _st = Object.assign({}, _st, { sort: by });
    var mems = _st.memories.slice();
    // 'score' and 'importance' both rank by the same underlying importance float
    if (by === 'importance' || by === 'score') {
      mems.sort(function (a, b) {
        return (parseFloat(b.importance) || 0) - (parseFloat(a.importance) || 0);
      });
    } else {
      mems.sort(function (a, b) {
        return String(b.created_at || '').localeCompare(String(a.created_at || ''));
      });
    }
    _st = Object.assign({}, _st, { memories: mems });
    _renderTable(id, {
      memories: mems, total: _st.total,
      limit: _st.pageSize, offset: _st.page * _st.pageSize,
    });
  }

  // ── Search — POST /api/search (full corpus, 0.5–1.4 s warm) ─────────────────

  var _searchTimer = null;
  function _doSearch(id, q) {
    clearTimeout(_searchTimer);
    var requestSeq = _st.requestSeq + 1;
    // /api/search is a full-corpus semantic query. It cannot truthfully retain
    // the list endpoint's category/scope selection, so clear those controls
    // before the request rather than leaving the table and chips disagreeing.
    _st = Object.assign({}, _st, {
      searchQ: q || null,
      category: q ? null : _st.category,
      scopeView: q ? 'mine' : _st.scopeView,
      page: 0,
      requestSeq: requestSeq,
    });
    if (q) _rebuildCatBar(id);
    _searchTimer = setTimeout(function () {
      if (_st.rootId !== id || _st.requestSeq !== requestSeq) return;
      if (!q) { _loadMem(id); return; }
      var wrap = document.getElementById(id + '-tbl-wrap');
      if (wrap) wrap.innerHTML = _loading('Searching…');
      fetch('/api/search', { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        slmInvalidatesCache: false,
        slmRequiresWriteAuth: false,
        body: JSON.stringify({ query: q, limit: 50, window: _st.window || '',
                               show_weak: !!_st.showWeak })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (d) {
        if (_st.rootId !== id || _st.requestSeq !== requestSeq) return;
        var mems = (d.results || []).map(_normSearch);
        _st = Object.assign({}, _st, { memories: mems, total: mems.length });
        _renderTable(id, { memories: mems, total: mems.length, limit: mems.length, offset: 0 });
        // 4.1.25: why nothing (or only close matches) came back, in plain words.
        // An empty result says the reason instead of "No results found.".
        var note = d.status_note || d.abstention_note || '';
        var nw = document.getElementById(id + '-tbl-wrap');
        if (note && nw) {
          var noteHtml = '<div class="card-pad" style="color:var(--fg-2);' +
            'font-size:13px;padding:10px 12px">' + _esc(note) + '</div>';
          if (!mems.length) nw.innerHTML = noteHtml;
          else nw.insertAdjacentHTML('afterbegin', noteHtml);
        }
      }).catch(function (err) {
        if (_st.rootId !== id || _st.requestSeq !== requestSeq) return;
        var w = document.getElementById(id + '-tbl-wrap');
        if (w) w.innerHTML = '<div class="card-pad" style="color:var(--danger);text-align:center;' +
          'padding:24px">Search failed: ' + _esc(err.message) + '</div>';
      });
    }, 350);
  }

  // ── Timeline fetch & render ──────────────────────────────────────────────────

  var moduleContext = { _esc:_esc, _fmt:_fmt, _ago:_ago, _imp:_imp, _scoreCls:_scoreCls, _catCls:_catCls, _normSearch:_normSearch, _sharedToStr:_sharedToStr, _getMutToken:_getMutToken, _injectCSS:_injectCSS, render:render, _scaffold:_scaffold, _allScaffold:_allScaffold, _tlScaffold:_tlScaffold, _loading:_loading, _recallStarter:_recallStarter, _switchTab:_switchTab, _loadCatCounts:_loadCatCounts, _rebuildCatBar:_rebuildCatBar, _loadMem:_loadMem, _renderTable:_renderTable, _renderPag:_renderPag, _doSort:_doSort, _doSearch:_doSearch };
  Object.defineProperty(moduleContext, 'searchTimer', {get:function(){return _searchTimer;},set:function(v){_searchTimer=v;}});
  Object.defineProperty(moduleContext, 'state', {get:function(){return _st;},set:function(v){_st=v;}});
  var SLMMemoryKnowledge = window.SLMMemoryKnowledge(moduleContext);
  Object.assign(moduleContext, SLMMemoryKnowledge);
  var { _loadTimeline, _renderBars, _renderFtypes, _loadKnowledgeOverview, _koverHtml, _koverCard, _koverPlain, _koverChip, _koverSpan, _koverHealth, _loadClusters, _renderClusters, _expandCluster , _tlLoaded } = SLMMemoryKnowledge;
  var SLMMemoryDrawer = window.SLMMemoryDrawer(moduleContext);
  Object.assign(moduleContext, SLMMemoryDrawer);
  var { _ensureDrawer, _openDrawer, _closeDrawer, _readWriteResponse, _showWriteFailure, _loadFacts, _loadCodeLinks, _startEdit, _startDel } = SLMMemoryDrawer;
  var SLMMemoryEvents = window.SLMMemoryEvents(moduleContext);
  Object.assign(moduleContext, SLMMemoryEvents);
  var { _wire } = SLMMemoryEvents;
  // ── Public API + auto-init ───────────────────────────────────────────────────

  window.odRenderMemories = render;

  // Open one memory in the Memories tab, by fact id: a source opened from a
  // recall elsewhere on the dashboard lands on the real memory, in full, with
  // its scope, project and kind read the same way the table reads them.
  window.odOpenMemory = function (factId) {
    if (!factId) return;
    var link = document.querySelector('.nav-link[data-tab="memories-pane"]');
    if (link) link.click();
    fetch('/api/memories?limit=1&fact_id=' + encodeURIComponent(factId), { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        var row = (d.memories || [])[0];
        if (!row) throw new Error('not found');
        var list = (_st.memories || []).filter(function (m) { return m.id !== row.id; });
        list.unshift(row);
        _st = Object.assign({}, _st, { memories: list });
        _openDrawer(0);
      })
      .catch(function () {
        _ensureDrawer();
        var drawer = document.getElementById('od-mem-drawer');
        if (!drawer) return;
        drawer.textContent = '';
        var p = document.createElement('p');
        p.className = 'muted';
        p.textContent = 'That memory could not be opened. It may have been deleted, or it belongs to a workspace you cannot read.';
        drawer.appendChild(p);
        drawer.classList.add('open');
        var scrim = document.getElementById('od-mem-drawer-scrim');
        if (scrim) scrim.classList.add('open');
      });
  };
  document.addEventListener('keydown', function (e) {
    var drawer = document.getElementById('od-mem-drawer');
    if (e.key === 'Escape' && drawer && drawer.classList.contains('open')) _closeDrawer();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      var p = document.getElementById('memories-pane');
      if (p) render(p);
    });
  } else {
    var _p = document.getElementById('memories-pane');
    if (_p) render(_p);
  }

}());
