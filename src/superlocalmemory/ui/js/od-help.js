// od-help.js: plain-language help for every pane.
//
//   1. a one-line "what is this" under each pane title, ending in a
//      "查看指南" link to the matching page in docs/ on GitHub;
//   2. info buttons (i) next to the numbers, badges and controls that are not
//      obvious. They work on hover, keyboard focus and tap;
//   3. a "帮助与文档" panel opened from the sidebar footer.
//
// Every sentence here comes from the README or docs/*.md. Display only: it
// reads and writes nothing about your memory.
(function () {
  'use strict';

  var DOCS = 'https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/';
  var REPO = 'https://github.com/prprinu/superlocalmemory';

  var PANES = {
    'dashboard-pane': ['查看记忆用量、已连接应用，或直接向记忆库提问。', 'dashboard.md'],
    'graph-pane': ['查看记忆中的人物、地点、事物和它们之间的联系。', 'graph.md'],
    'entities-pane': ['按时间查看人物、组织、概念和事件的变化。', 'entities.md'],
    'agents-pane': ['查看不同 AI 助手写入的记忆及其来源。', 'agents.md'],
    'memories-pane': ['按项目浏览原文、检索记忆，或生成接力提示。', 'memories.md'],
    'brain-pane': ['查看记忆库从使用中学到的内容。这里的统计不会修改回答。', 'brain.md'],
    'health-pane': ['检查记忆完整性，查看后台补全进度和修复建议。', 'health.md'],
    'operations-pane': ['管理访问权限、审计记录和数据清除。', 'operations.md'],
    'skills-pane': ['查看技能表现，审核改进建议。', 'skills.md'],
    'loops-pane': ['查看受限循环的运行记录。', 'loops.md'],
    'answercheck-pane': ['验证回答是否有记忆依据，依据不足时会明确提示。', 'answercheck.md'],
    'mesh-pane': ['查看当前连接到记忆库的会话。', 'mesh.md'],
    'settings-pane': ['配置记忆服务的运行模式和权限。', 'settings.md'],
    'optimize-pane': ['调整上下文用量，减少重复读取。', 'optimize.md'],
    'mcp-pane': ['管理 AI 助手访问记忆库所用的工具。', 'mcp.md'],
    'apps-pane': ['连接、检查或断开使用记忆库的应用和机器人。', 'apps.md'],
    'media-pane': ['管理图片和 PDF，启用后可以按内容搜索。', 'media.md'],
    'botmsg-pane': ['查看来自机器人和网络聊天的消息。外部消息可能不可信。', 'botmsg.md'],
    'backup-pane': ['管理更新前的还原点和可选的云备份。', 'backup.md']
  };

  var TIPS = [
    { sel: '#kpi-mem .label', find: 'memories', zh: '记忆', tip: '记忆可拆分为多条便于检索的事实，计数限当前项目。' },
    { sel: '#kpi-docs .label', find: 'documents', zh: '文档', tip: '已导入的图片和 PDF 页面。处理状态见文档与图片。' },
    { sel: '#kpi-graph .label', find: 'graph', zh: '图谱', tip: '记忆中提取的人物、组织、事物以及它们之间的联系。' },
    { sel: '#kpi-apps .label', find: 'connected', zh: '已连接', tip: '已经确认连接的本机应用和机器人。' },
    { sel: '#kpi-ac .label', find: 'answer check', zh: '回答核验', tip: '检查候选记忆是否足以支持回答。证据不足时会明确提示。' },
    { sel: '#kpi-health .label', find: 'memory health', zh: '记忆健康度', tip: '空闲时补全旧记录，需确认的修复会另行列出。' },
    { sel: '#dash-chip-mode', find: 'mode', zh: '模式', tip: '模式 A 的核心流程无需调用模型提供方。其他联网功能单独控制。', after: true },
    { sel: '#dash-chip-profile', find: 'profile', zh: '项目', tip: '项目用于隔离不同工作区的记忆。', after: true },
    { sel: '#dashboard-pane .dash-kv .list-row:last-child > .muted', find: 'switch mode', zh: '切换模式', tip: '切换前先确认模型地址和数据去向。' },
    { sel: '#memories-pane .tab', find: 'saved views', zh: '收藏视图', tip: '保存常用问题，方便下次一键查询。', after: true },
    { sel: '#memories-pane .tab', find: 'recall lab', zh: '记忆检索', tip: '查看助手检索时会得到的结果及入选依据。', after: true },
    { sel: '#memories-pane th', find: 'kind', zh: '类型', tip: '区分决定、规则等记忆类型，便于按用途查找。' },
    { sel: '#memories-pane .seg', find: 'mine', zh: '个人', tip: '个人范围只查看本项目。共享检索默认关闭。', after: true },
    { sel: '#memories-pane label', find: 'show closest', zh: '显示最接近', tip: '找不到确切答案时也列出最相近的记忆。' },
    { sel: '#backup-pane h2', find: 'backup', zh: '备份', tip: '可备份到 Google Drive 或 GitHub，使用前请确认目标权限。' },
    { sel: '#apps-pane h2', find: 'connected apps', zh: '已连接应用', tip: '将本机记忆服务写入所选应用的配置，打开应用后再检查握手。' }
  ];

  var guideBase = DOCS;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = String(text);
    return n;
  }
  function link(href, text) {
    var a = el('a', 'help-link', text);
    a.href = href; a.target = '_blank'; a.rel = 'noopener';
    return a;
  }

  // ----- pane subtitle -----
  function ensureStrip(paneId) {
    var pane = document.getElementById(paneId);
    var spec = PANES[paneId];
    if (!pane || !spec) return;
    if (pane.querySelector('[data-pane-help]')) return;
    var strip = el('p', 'pane-help');
    strip.setAttribute('data-pane-help', paneId);
    strip.appendChild(el('span', null, spec[0] + ' '));
    strip.appendChild(link(guideBase + spec[1], '查看指南'));
    if (paneId === 'dashboard-pane') {
      var heroText = pane.querySelector('.dash-hero-text');
      if (heroText) { heroText.insertBefore(strip, heroText.querySelector('.dash-chips')); }
      return;
    }
    var head = pane.querySelector('.page-head');
    if (!head) {
      var h = pane.querySelector('h1, h2, h3');
      if (h) {
        head = h;
        var par = h.parentNode;
        // a heading inside a flex row (title + badge): place the line under the row
        if (par && par !== pane && par.children.length > 1) {
          var d = window.getComputedStyle(par).display;
          if (d.indexOf('flex') >= 0 || d.indexOf('grid') >= 0) head = par;
        }
        if (head.nextElementSibling && head.nextElementSibling.tagName === 'P') head = head.nextElementSibling;
      }
    }
    if (head && head.parentNode) head.parentNode.insertBefore(strip, head.nextSibling);
    else pane.insertBefore(strip, pane.firstChild);
  }

  // ----- info tips -----
  var tipBox = null, openFor = null, uid = 0;
  function box() {
    if (tipBox) return tipBox;
    tipBox = el('div', 'info-pop');
    tipBox.id = 'slm-info-pop'; tipBox.setAttribute('role', 'tooltip'); tipBox.hidden = true;
    document.body.appendChild(tipBox);
    return tipBox;
  }
  function show(btn) {
    var b = box();
    b.textContent = btn.getAttribute('data-tip');
    b.hidden = false;
    var r = btn.getBoundingClientRect();
    var w = Math.min(280, window.innerWidth - 24);
    b.style.maxWidth = w + 'px';
    var left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12));
    b.style.left = left + 'px';
    var below = r.bottom + 8;
    b.style.top = below + 'px';
    var bh = b.offsetHeight;
    if (below + bh > window.innerHeight - 8) b.style.top = Math.max(8, r.top - bh - 8) + 'px';
    btn.setAttribute('aria-describedby', 'slm-info-pop');
    openFor = btn;
  }
  function hide() {
    if (!tipBox || tipBox.hidden) return;
    tipBox.hidden = true;
    if (openFor) openFor.removeAttribute('aria-describedby');
    openFor = null;
  }
  function makeTip(text, label) {
    var b = el('button', 'info-tip');
    b.type = 'button';
    b.setAttribute('data-tip', text);
    b.setAttribute('aria-label', label + '。' + text);
    b.id = 'slm-tip-' + (++uid);
    b.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="4.9" r="0.95" fill="currentColor"/><path d="M8 7.3v4.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
    return b;
  }
  document.addEventListener('mouseover', function (e) { var t = e.target.closest && e.target.closest('.info-tip'); if (t) show(t); });
  document.addEventListener('mouseout', function (e) { var t = e.target.closest && e.target.closest('.info-tip'); if (t && openFor === t && document.activeElement !== t) hide(); });
  document.addEventListener('focusin', function (e) { var t = e.target.closest && e.target.closest('.info-tip'); if (t) show(t); });
  document.addEventListener('focusout', function (e) { if (e.target.closest && e.target.closest('.info-tip')) hide(); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.info-tip');
    if (t) { e.preventDefault(); e.stopPropagation(); if (openFor === t && !tipBox.hidden && t.getAttribute('data-pinned') === '1') { t.removeAttribute('data-pinned'); hide(); } else { show(t); t.setAttribute('data-pinned', '1'); } return; }
    document.querySelectorAll('.info-tip[data-pinned]').forEach(function (n) { n.removeAttribute('data-pinned'); });
    hide();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { hide(); closePanel(); } });
  window.addEventListener('scroll', hide, true);

  function applyTips() {
    TIPS.forEach(function (d) {
      document.querySelectorAll(d.sel).forEach(function (n) {
        var txt = (n.textContent || '').trim().toLowerCase();
        if (txt.indexOf(d.find) !== 0 && !txt.startsWith(d.zh)) return;
        if (n.getAttribute('data-has-tip')) return;
        n.setAttribute('data-has-tip', '1');
        var label = (n.textContent || '').trim().split('\n')[0].slice(0, 40);
        var b = makeTip(d.tip, label);
        if (d.after && n.parentNode) n.parentNode.insertBefore(b, n.nextSibling);
        else n.appendChild(b);
      });
    });
  }

  // ----- 帮助与文档 panel -----
  var panel = null, scrim = null, lastFocus = null;
  function jump(paneId, focusSel) {
    closePanel();
    var navLink = document.querySelector('.nav-link[data-tab="' + paneId + '"]');
    if (navLink) navLink.click();
    if (focusSel) setTimeout(function () { var t = document.querySelector(focusSel); if (t) { t.scrollIntoView({ block: 'center' }); t.focus(); } }, 250);
  }
  function build() {
    if (panel) return panel;
    scrim = el('div', 'help-scrim'); scrim.hidden = true;
    scrim.addEventListener('click', closePanel);
    panel = el('aside', 'help-panel'); panel.id = 'slm-help-panel';
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'slm-help-title'); panel.hidden = true;

    var head = el('div', 'help-head');
    head.appendChild(el('h3', null, '帮助与文档')).id = 'slm-help-title';
    var close = el('button', 'btn icon ghost help-close', '×'); close.type = 'button'; close.setAttribute('aria-label', '关闭帮助');
    close.addEventListener('click', closePanel);
    head.appendChild(close);
    panel.appendChild(head);

    var body = el('div', 'help-body');
    var intro = el('div', 'help-intro');
    var img = el('img', 'help-mascot'); img.src = '/static/assets/mascot/pointing-320.webp'; img.alt = ''; img.width = 88; img.height = 88; img.loading = 'lazy';
    intro.appendChild(img);
    intro.appendChild(el('p', null, '在本机查找对话、决定、图片和文档。切换助手时，可从原会话生成接力提示。请先核对当前项目。'));
    body.appendChild(intro);

    body.appendChild(el('h4', null, '延伸阅读'));
    var links = el('ul', 'help-links');
    [['中文定制版仓库', REPO],
     ['中文使用手册', DOCS + 'README.md'],
     ['项目介绍与安装', REPO + '/blob/ui/zh-glass/README.md'],
     ['编程助手安装指南', REPO + '/blob/ui/zh-glass/SETUP_FOR_AGENTS.md'],
     ['中文 Wiki', REPO + '/wiki'],
     ['参与贡献', REPO + '/blob/ui/zh-glass/CONTRIBUTING.md']].forEach(function (l) {
      var li = el('li'); li.appendChild(link(l[1], l[0])); links.appendChild(li);
    });
    body.appendChild(links);

    body.appendChild(el('h4', null, '常用操作'));
    var ul = el('ul', 'help-where');
    [['保存记忆', 'dashboard-pane', '#quick-store-input', '仪表盘 · 快速记录'],
     ['提出问题', 'dashboard-pane', '#daily-question', '仪表盘 · 向记忆库提问'],
     ['添加图片或 PDF', 'media-pane', null, '文档与图片'],
     ['连接应用', 'apps-pane', null, '已连接应用'],
     ['修复记忆问题', 'health-pane', null, '健康状态'],
     ['清除数据', 'operations-pane', null, '治理']].forEach(function (w) {
      var li = el('li');
      var b = el('button', 'help-jump'); b.type = 'button';
      b.appendChild(el('b', null, w[0]));
      b.appendChild(el('span', 'muted', w[3]));
      b.addEventListener('click', function () { jump(w[1], w[2]); });
      li.appendChild(b); ul.appendChild(li);
    });
    body.appendChild(ul);
    panel.appendChild(body);
    document.body.appendChild(scrim); document.body.appendChild(panel);
    return panel;
  }
  function openPanel() {
    build();
    lastFocus = document.activeElement;
    panel.hidden = false; scrim.hidden = false;
    requestAnimationFrame(function () { panel.classList.add('open'); scrim.classList.add('on'); });
    var btn = document.getElementById('od-help-btn'); if (btn) btn.setAttribute('aria-expanded', 'true');
    var c = panel.querySelector('.help-close'); if (c) c.focus();
  }
  function closePanel() {
    if (!panel || panel.hidden) return;
    panel.classList.remove('open'); scrim.classList.remove('on');
    panel.hidden = true; scrim.hidden = true;
    var btn = document.getElementById('od-help-btn'); if (btn) btn.setAttribute('aria-expanded', 'false');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function mountButton() {
    var foot = document.getElementById('od-sidebar-foot');
    if (!foot) return false;
    if (document.getElementById('od-help-btn')) return true;
    var b = el('button', 'help-open');
    b.type = 'button'; b.id = 'od-help-btn';
    b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6.1 6.2a2 2 0 1 1 3 1.7c-.7.4-1.1.8-1.1 1.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><circle cx="8" cy="11.6" r=".9" fill="currentColor"/></svg>';
    b.appendChild(document.createTextNode(' 帮助与文档'));
    b.addEventListener('click', function () { if (panel && !panel.hidden) closePanel(); else openPanel(); });
    foot.appendChild(b);
    return true;
  }

  var pending = false;
  function refresh() {
    pending = false;
    Object.keys(PANES).forEach(ensureStrip);
    applyTips();
    mountButton();
  }
  function schedule() { if (pending) return; pending = true; setTimeout(refresh, 120); }

  function start() {
    refresh();
    var root = document.querySelector('.content') || document.body;
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    void root;
  }
  window.SLMHelp = { open: openPanel, close: closePanel, refresh: refresh };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 50); });
  else setTimeout(start, 50);
}());
