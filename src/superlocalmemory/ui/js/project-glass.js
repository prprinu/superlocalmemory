// A searchable presentation layer. The native select still owns project changes.
(function () {
  'use strict';
  let dismiss;
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };

  async function openThread(key) {
    if (!document.querySelector('#memories-pane.active'))
      document.querySelector('.nav-link[data-tab="memories-pane"]')?.click();
    const picker = document.getElementById('project-picker');
    if (!picker?.openIndependent) return;
    await picker.openIndependent(key);
  }

  function show(select, button) {
    if (select.disabled) return;
    if (button.getAttribute('aria-expanded') === 'true') return dismiss();
    dismiss?.();
    const panel = make('div','pg-pop');
    const input = make('input','pg-search');
    input.placeholder = '搜索项目或会话';
    input.setAttribute('aria-label', input.placeholder);
    input.setAttribute('role','combobox');
    input.setAttribute('aria-expanded','true');
    input.autocomplete = 'off';
    const list = make('div','pg-list');
    list.id = 'pg-options';
    list.setAttribute('role','listbox');
    list.setAttribute('aria-label','项目与独立会话');
    input.setAttribute('aria-controls',list.id);
    panel.append(input,list);
    document.body.append(panel);
    button.setAttribute('aria-expanded','true');
    const controller = new AbortController();
    const signal = controller.signal;
    const close = dismiss = (focus=true) => {
      controller.abort();
      panel.remove();
      button.setAttribute('aria-expanded','false');
      dismiss = null;
      if (focus) button.focus({preventScroll:true});
    };
    const rect = button.getBoundingClientRect();
    const above = rect.top > innerHeight - rect.bottom;
    panel.style.width = Math.min(innerWidth-20, Math.max(318,rect.width))+'px';
    panel.style.left = Math.max(10,Math.min(rect.left,innerWidth-panel.offsetWidth-10))+'px';
    panel.style[above?'bottom':'top'] = (above?innerHeight-rect.top:rect.bottom)+7+'px';
    panel.style.maxHeight = Math.min(510,(above?rect.top:innerHeight-rect.bottom)-18)+'px';
    let threads = [], rows = [], current = -1;
    function highlight(index) {
      rows[current]?.classList.remove('pg-active');
      current = index;
      const row = rows[current];
      if (!row) return input.removeAttribute('aria-activedescendant');
      row.classList.add('pg-active');
      input.setAttribute('aria-activedescendant',row.id);
      row.scrollIntoView({block:'nearest'});
    }
    function draw() {
      const last = rows[current]?.identity;
      const query = input.value.trim().toLowerCase();
      rows = [];
      list.replaceChildren();
      const groups = new Map([...select.querySelectorAll('optgroup')].map(g =>
        [g.label, [...g.children].filter(o=>!o.disabled).map(o=>({title:o.text,option:o}))]));
      if (threads.length) groups.set('Antigravity', [
        ...(groups.get('Antigravity') || []).filter(r=>r.option.dataset.view!=='loose'),...threads
      ]);
      const names = ['Codex','Claude Code','Antigravity','多个客户端','其他项目','系统'];
      for (const name of names) {
        const entries = (groups.get(name)||[]).filter(r=>(name+' '+r.title).toLowerCase().includes(query));
        if (!entries.length) continue;
        const group = make('div','pg-group');
        group.setAttribute('role','group');
        group.setAttribute('aria-label',name);
        const head = make('div','pg-label',name);
        head.append(make('small','',entries.length));
        group.append(head);
        for (const {title,option,key} of entries) {
          const row = make('div','pg-row');
          row.id = 'pg-row-'+rows.length;
          row.identity = key || option;
          row.setAttribute('role','option');
          row.setAttribute('aria-selected',String(!!option?.selected));
          row.append(make('span','',title));
          if (key) row.append(make('small','','无文件夹'));
          row.onclick = () => {
            close();
            if (key) return openThread(key);
            if (!option.selected && !select.disabled) {
              select.selectedIndex = option.index;
              select.dispatchEvent(new Event('change',{bubbles:true}));
            }
          };
          rows.push(row);
          group.append(row);
        }
        list.append(group);
      }
      if (!rows.length) list.append(make('div','pg-empty','没有匹配的项目或会话'));
      const i = rows.findIndex(r=>r.identity===last);
      current = -1;
      highlight(i>=0 ? i : Math.max(0,rows.findIndex(r=>r.identity?.selected)));
    }
    input.oninput = draw;
    input.onkeydown = e => {
      if (e.isComposing) return;
      if (e.key==='Tab') return close();
      if (!['ArrowDown','ArrowUp','Enter','Escape'].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key==='Escape') close();
      else if (e.key==='Enter') rows[current]?.click();
      else if (rows.length) highlight((current+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length);
    };
    document.addEventListener('pointerdown',e=>{
      if (!panel.contains(e.target) && !button.contains(e.target)) close(false);
    },{capture:true,signal});
    window.addEventListener('resize',()=>close(false),{signal});
    document.addEventListener('scroll',e=>{
      if (!panel.contains(e.target) && button.getBoundingClientRect().top!==rect.top) close(false);
    },{capture:true,signal});
    input.focus({preventScroll:true});
    draw();
    fetch('/api/local-chat/read?profile=&loose=true', {
      method:'POST',headers:{'X-Local-Chat':'open'},cache:'no-store',signal
    }).then(r=>r.ok?r.json():null).then(data=>{
      if (!data?.chats || signal.aborted) return;
      threads = data.chats.filter(c=>c.source==='Antigravity' && c.key);
      if (threads.length) draw();
    }).catch(()=>{}); // Original shortcuts remain available offline.
  }

  window.mountProjectGlass = select => {
    if (!select.isConnected || !select.parentElement) return;
    let btn = select.glassButton;
    if (!btn) {
      btn = select.glassButton = make('button','pg-trigger');
      btn.type='button';
      btn.setAttribute('aria-haspopup','listbox');
      btn.setAttribute('aria-expanded','false');
      btn.onclick = ()=>show(select,btn);
      btn.onkeydown = e=>{
        if (['ArrowDown','ArrowUp'].includes(e.key)) { e.preventDefault(); show(select,btn); }
      };
      select.classList.add('pg-native');
      select.addEventListener('change',()=>queueMicrotask(()=>window.mountProjectGlass(select)));
      new MutationObserver(()=>{btn.disabled=select.disabled;}).observe(select,{attributes:true,attributeFilter:['disabled']});
    }
    if (select.nextElementSibling!==btn) select.after(btn);
    btn.disabled=select.disabled;
    const title=select.selectedOptions[0]?.text || '选择项目';
    btn.setAttribute('aria-label','切换项目，当前为'+title);
    btn.replaceChildren(make('span','',title));
  };
})();
