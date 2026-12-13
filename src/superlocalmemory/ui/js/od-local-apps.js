// Live stdio connections and local-host setup. Config writes never count as connected.
(function () {
  'use strict';
  var API = '/api/v3/local-apps';

  function call(path, init) {
    return fetch(path, init).then(function (response) {
      if (!response.ok) throw new Error('Request could not be confirmed');
      return response.json();
    });
  }

  function fillSelect(select, rows, label) {
    var old = select.value;
    select.textContent = '';
    rows.forEach(function (row) {
      var option = document.createElement('option');
      option.value = row.id;
      option.textContent = row.name + (row.description ? ' — ' + row.description : '')
        + (row.configured ? ' · 已配置' : '');
      select.appendChild(option);
    });
    if (rows.some(function (row) { return row.id === old; })) select.value = old;
    else {
      // Nothing chosen yet: suggest an app that still needs setting up.
      var fresh = rows.filter(function (row) { return !row.configured; })[0];
      if (fresh) select.value = fresh.id;
    }
    select.setAttribute('aria-label', label);
  }

  function profileName(data, id) {
    var match = (data.profiles || []).filter(function (p) { return p.id === id; })[0];
    return match ? match.name : '';
  }

  function appRow(state, app, data) {
    var h = state.h;
    var row = h('li', { className: 'apps-row apps-local-row' });
    row.appendChild(h('strong', { text: 'PID ' + app.pid }));
    const known = app.connection_evidence === 'initialized-session';
    row.appendChild(h('span', { className: 'badge ' + (known ? 'neutral' : 'warn'),
      text: known ? '已连接' : '仅检测到进程' }));
    if (known && app.version_reported !== false) {
      row.appendChild(h('span', { text: 'MCP ' + app.code_version + ' · ' + (app.tools || []).length + ' 个工具' }));
      if (app.stale_version) row.appendChild(h('span', { className: 'badge warn', text: '版本较旧' }));
      if (app.tools_profile) row.appendChild(h('span', { text: profileName(data, app.tools_profile) }));
    }
    var button = h('button', { type: 'button', className: 'btn secondary sm', text: '重新连接', 'data-reconnect': app.session_id });
    button.addEventListener('click', function () { reconnect(state, app, button); });
    row.appendChild(button);
    return row;
  }

  function reconnect(state, app, button) {
    if (state.busy) return;
    state.busy = true; button.disabled = true;
    state.message.textContent = '正在请求重新连接 ' + app.name + '…';
    call(API + '/' + encodeURIComponent(app.session_id) + '/reconnect', { method: 'POST' })
      .then(function (data) {
        if (!data || data.requested !== true) throw new Error('Unconfirmed');
        state.message.textContent = '已请求重连，请重新开启 MCP 连接或重启 ' + app.name + '.';
      }).catch(function () { state.message.textContent = '未能确认重连，请刷新状态后重试。'; })
      .finally(function () { state.busy = false; button.disabled = false; });
  }

  function render(state, data) {
    if (!data || !Array.isArray(data.apps) || !Number.isSafeInteger(data.count)) throw new Error('Unavailable');
    const h = state.h;
    const groups = new Map();
    for (const app of data.apps) {
      const id = app.host || app.name;
      if (!groups.has(id)) groups.set(id, { name: app.name, rows: [] });
      groups.get(id).rows.push(app);
    }
    for (const host of data.configured_hosts || []) {
      if (!host.live && !groups.has(host.id)) groups.set(host.id, { name: host.name, rows: [] });
    }
    if (typeof data.gemini_mac_command === 'string') {
      state.gemini.hidden = false;
      state.geminiCommand.textContent = data.gemini_mac_command || '请先安装中文定制版的 slm-gemini 启动器';
      state.copyGemini.disabled = !data.gemini_mac_command;
    }
    const confirmed = app => app.connection_evidence === 'initialized-session';
    const total = data.apps.filter(confirmed).length;
    const shown = groups.size;
    state.count.textContent = shown + ' 个客户端 · ' + data.count + ' 个实例 · ' + total + ' 已连接';
    const expanded = new Set(Array.from(state.list.querySelectorAll('details[open]'), el => el.dataset.host));
    const focused = state.list.contains(document.activeElement) ? document.activeElement.dataset : null;
    const stamp = t => Number.isFinite(t) ? new Date(t).toLocaleString('zh-CN', {
      year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false
    }) : '暂无记录';
    state.list.replaceChildren();
    for (const [id, group] of [...groups].sort((a,b) => a[1].name.localeCompare(b[1].name))) {
      const n = group.rows.length, k = group.rows.filter(confirmed).length;
      const stats = (data.activity || {})[id];
      const status = !n ? (id === 'gemini-mac' ? '已配置 · 当前无进程' : '已配置 · 未运行') : !k ? '待确认' : k === n ? '已连接' : k + ' 已连接 · ' + (n-k) + ' 待确认';
      const head = h('div', { className: 'slm-client-head' }, [
        h('strong', { text: group.name }),
        h('span', { className: 'badge ' + (n && k < n ? 'warn' : 'neutral'), text: status }),
        h('span', { text: n + ' 个实例' })
      ]);
      const card = h('li', { className:'slm-client' }, [head]);
      if (!n && id === 'gemini-mac') card.appendChild(h('p', {
        text:'Gemini 已保存连接配置。使用记忆工具时刷新此页，查看连接和读写记录。'
      }));
      if (stats) card.appendChild(h('div', { className:'slm-activity' }, [
        h('span', { text:'最近读取　' + stamp(stats.read) }),
        h('span', { text:'最近写入　' + stamp(stats.write) })
      ]));
      if (n) {
        const rows = group.rows.map(app => appRow(state, app, data));
        card.appendChild(h('details', { 'data-host':id, open:expanded.has(id) }, [
          h('summary', { text:'进程详情', 'data-client':id }), h('ul', { className:'apps-list' }, rows)
        ]));
      }
      state.list.appendChild(card);
    }
    if (focused) {
      const el = Array.from(state.list.querySelectorAll('summary,button')).find(x =>
        (focused.client && x.dataset.client === focused.client) ||
        (focused.reconnect && x.dataset.reconnect === focused.reconnect));
      if (el) el.focus({ preventScroll:true });
    }
    state.empty.hidden = shown > 0;
    state.list.hidden = !shown;
    if (state.failed) { state.message.textContent = ''; state.failed = false; }
    fillSelect(state.host, (data.available_hosts || []).filter(function (host) { return !host.connected; }), 'Local app');
    fillSelect(state.profile, data.profiles || [], 'MCP tools');
    state.submit.disabled = !(state.host.options.length && state.profile.options.length);
  }

  function refresh(state) {
    if (state.loading) return Promise.resolve();
    state.loading = true; state.refresh.disabled = true;
    // One quiet retry: a daemon that is busy for a moment is not a failed check.
    var attempt = call(API).catch(function () {
      return new Promise(function (resolve) { window.setTimeout(resolve, 1500); }).then(function () { return call(API); });
    });
    return attempt.then(function (data) { render(state, data); })
      .catch(function () {
        state.failed = true;
        state.count.textContent = '状态不可用';

        state.list.textContent = ''; state.empty.hidden = true; state.submit.disabled = true;
        state.message.textContent = '暂时无法检查本机应用，请刷新重试。';
      }).finally(function () { state.loading = false; state.refresh.disabled = false; });
  }

  function connect(state, event) {
    event.preventDefault();
    if (state.busy || state.submit.disabled) return;
    state.busy = true; state.submit.disabled = true;
    state.message.textContent = '正在保存 MCP 配置…';
    call(API + '/connect', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host: state.host.value, tools_profile: state.profile.value }) })
      .then(function (data) {
        if (!data || data.success !== true) throw new Error('Unconfirmed');
        state.message.textContent = data.message || '配置已保存，请打开或重启应用。';
      }).catch(function () { state.message.textContent = '未能确认配置，请检查应用是否已安装。'; })
      .finally(function () { state.busy = false; state.submit.disabled = false; });
  }

  function geminiSetup(state) {
    const h = state.h;
    state.geminiCommand = h('code', {className:'gemini-command'});
    state.copyGemini = h('button', {type:'button', className:'btn secondary sm', text:'复制启动命令'});
    state.copyGemini.onclick = async () => {
      try {
        await navigator.clipboard.writeText(state.geminiCommand.textContent);
        state.message.textContent = '已复制。请粘贴到 Gemini 的 Command 栏。';
      } catch {
        state.message.textContent = '请手动复制上面的完整路径。';
      }
    };
    state.gemini = h('details', {className:'card-pad gemini-setup', hidden:true}, [
      h('summary', {text:'连接 Gemini 桌面版（Mac）'}),
      h('p',{text:'在 Gemini 选择 More → Customize → Connectors → Custom → Local MCP。名称填写 superlocalmemory，Command 填下方路径。'}),
      state.geminiCommand, state.copyGemini,
      h('p',{text:'使用 core 记忆工具。授权前请核对工具和数据范围，返回结果可能交给 Google 模型处理。连接后在上方刷新状态。'}),
      h('a',{text:'查看 Gemini 接入指南 ↗',href:'https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/gemini-mac.md',target:'_blank',rel:'noopener noreferrer'})
    ]);
    return state.gemini;
  }

  function buildForm(state) {
    var h = state.h;
    state.host = h('select', { className: 'tin', 'data-local-host': '' });
    state.profile = h('select', { className: 'tin', 'data-tools-profile': '' });
    state.submit = h('button', { type: 'submit', className: 'btn primary', text: '保存配置' });
    state.submit.disabled = true;
    var form = h('form', { className: 'card-pad apps-local-setup' }, [
      h('h4', { text: '连接本地应用' }),
      h('p', { text: '选择客户端和允许使用的工具，保存后打开客户端以建立连接。' }),
      h('label', { text: '应用 ' }, [state.host]),
      h('label', { text: 'MCP 工具 ' }, [state.profile]), state.submit
    ]);
    form.addEventListener('submit', function (event) { connect(state, event); });
    return form;
  }

  window.odCreateLocalAppsCard = function () {
    var ui = window.odAppsUi;
    if (!ui) return null;
    var state = { h: ui.h, busy: false, loading: false };
    var h = state.h;
    state.count = h('span', { className: 'badge neutral', text: '检查中…', 'data-live-count': '' });
    state.refresh = h('button', { type: 'button', className: 'btn secondary sm', text: '刷新状态' });
    state.list = h('ul', { className: 'apps-list slm-clients' });
    state.empty = h('p', { className: 'muted-info', text: '暂未发现应用，可在下方配置。' });
    state.empty.hidden = true;
    state.message = h('p', { role: 'status', 'aria-live': 'polite' });
    var card = h('section', { className: 'card', 'data-local-apps': '' }, [
      h('div', { className: 'card-head' }, [h('h3', { text: '本机应用' }), state.count, state.refresh]),
      h('p', { className: 'card-pad muted-info', text: '待确认表示进程正在运行，但尚未核实 MCP 握手。时间为本机各项目最近的读写请求，不代表操作成功。' }),
      h('div', { className: 'card-pad' }, [state.list, state.empty, state.message]), geminiSetup(state), buildForm(state)
    ]);
    state.refresh.addEventListener('click', function () { refresh(state); });
    card.odRefreshLocalApps = function () { return refresh(state); };
    var timer = window.setInterval(function () {
      if (!card.isConnected) { window.clearInterval(timer); return; }
      if (!state.busy && document.visibilityState !== 'hidden') refresh(state);
    }, 5000);
    refresh(state);
    return card;
  };
}());
