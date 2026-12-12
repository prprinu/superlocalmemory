// Copyright (c) 2026 Varun Pratap Bhardwaj / Qualixar
// Licensed under AGPL-3.0-or-later - see LICENSE file
//
// 4.2.30 (D-41, §8.10.3 l): the "记忆库新功能" card on the Dashboard home, next to the
// What's new tiles. One plain line for each new thing, each with a link to its card or its
// guide. Every feature is on by default (Varun, 19 Nov 2026), so each line says "On by default";
// a feature a person (or the kill switch) turned off says so and shows the switch to turn it on.
// Which ones are on comes from GET /api/whatsnew/state (the feature flags, read-only). A person
// can dismiss the card (remembered in this browser). Nothing from the server is parsed as HTML.
(function () {
  'use strict';

  var API = '/api/whatsnew/state';
  var KEY = 'slm.whatsnew.4.2.30';
  var DOCS = 'https://github.com/prprinu/superlocalmemory/blob/ui/zh-glass/docs/zh-CN/';

  // One line each, in the order a person meets them. `pane`: a page of this dashboard;
  // `doc`: a guide. `how`: the plain switch (only for features with a flag).
  var ENTRIES = [
    { id: 'need_gate', title: '按需提取记忆',
      line: '提交提示时，助手可以根据需要获取相关记录。',
      doc: 'configuration.md' },
    { id: 'cues', title: '按线索提醒',
      line: '打开文件、运行命令或遇到错误时，可显示对应记忆。',
      doc: 'configuration.md' },
    { id: 'measurement', title: '本机效果评估',
      line: '偶尔随机留出一条记忆，评估它是否有用。只在本机保留标识和数值，可关闭。',
      pane: 'settings-pane', paneLabel: '打开设置' },
    { id: 'origin', title: '追溯记忆来源',
      line: '区分用户原话、工具输出和网页内容。',
      doc: 'configuration.md' },
    { id: 'firewall', title: '外部内容审核',
      line: '工具和网页内容需要经过明确且可撤销的操作才能成为规则。',
      doc: 'configuration.md' },
    { id: 'secrets', title: '凭据占位保护',
      line: '识别出的密码和密钥用占位符替代。',
      doc: 'configuration.md' },
    { id: 'signing', title: '验证记忆签名',
      line: '检查内容在保存后是否发生异常变化。',
      doc: 'signed-memories.md' },
    { id: 'why', title: '为什么显示这条记忆？',
      line: '打开记忆即可查看来源和使用记录。',
      pane: 'memories-pane', paneLabel: '打开记忆库' },
    { id: 'proposals', title: '整理变更建议',
      line: '可以审核合并重复项等建议，应用后可撤销。',
      doc: 'cli-reference.md' },
    { id: 'wiki', title: '动态知识库',
      line: '根据已有记忆生成页面，每句话都可回到来源。',
      doc: 'living-wiki.md' },
    { id: 'import', title: '导入其他应用的记忆',
      line: '可预览并导入 ChatGPT、Claude、Mem0、Letta 和 Markdown 资料，支持整批撤销。',
      doc: 'importing.md' },
    { id: 'media_packs', title: '改进图片和文档识别',
      line: '内存达到 16 GB 时可在空闲时自动下载模型。较小设备可先查看大小再一键下载。',
      pane: 'media-pane', paneLabel: '打开文档与图片' },
    { id: 'decisions', title: '助手决策可撤销',
      line: '在仪表盘查看助手处理的冲突和变更，必要时撤销。',
      pane: 'dashboard-pane', paneLabel: '打开仪表盘' }
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = String(text);
    return n;
  }

  function dismissed() {
    try { return window.localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function remember() {
    try { window.localStorage.setItem(KEY, '1'); } catch (e) { /* hidden for this visit anyway */ }
  }

  function go(pane) {
    if (typeof window.slmNavigate === 'function') { window.slmNavigate(pane); return; }
    var link = document.querySelector('.nav-link[data-tab="' + pane + '"]');
    if (link) link.click();
  }

  function link(entry) {
    if (entry.pane) {
      var b = el('button', 'btn sm ghost', entry.paneLabel || 'Open');
      b.type = 'button';
      b.addEventListener('click', function (e) { e.preventDefault(); go(entry.pane); });
      return b;
    }
    var a = el('a', 'od-whatsnew-link', '查看指南');
    a.href = DOCS + entry.doc;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  function item(entry, flag, on) {
    var li = el('li', 'od-whatsnew-item');
    li.setAttribute('data-entry', entry.id);
    var text = el('span', 'od-whatsnew-item-text');
    text.appendChild(el('strong', null, entry.title + '　'));
    text.appendChild(document.createTextNode(entry.line));
    if (flag && on) text.appendChild(el('em', 'od-whatsnew-state', ' 已启用。'));
    else if (flag) text.appendChild(el('code', 'od-whatsnew-how', '已关闭。启用命令为 slm flags set ' + flag + ' on'));
    li.appendChild(text);
    li.appendChild(link(entry));
    return li;
  }

  function draw(host, state) {
    host.textContent = '';
    var features = (state && state.features) || {};
    var shown = ENTRIES;
    if (!Object.keys(features).length || dismissed()) return;
    var card = el('div', 'card card-pad od-whatsnew od-whatsnew-4230');
    var close = el('button', 'btn sm ghost od-whatsnew-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', '关闭');
    close.addEventListener('click', function (e) { e.preventDefault(); remember(); host.textContent = ''; });
    card.appendChild(close);
    card.appendChild(el('h3', null, '记忆库新功能'));
    if (state.kill_switch) {
      card.appendChild(el('p', 'dash-card-meta', '总开关已停用全部新功能。运行 slm flags kill off 可解除停用。'));
    }
    var list = el('ul', 'od-whatsnew-list');
    shown.forEach(function (e) { list.appendChild(item(e, features[e.id] && features[e.id].flag, !!(features[e.id] && features[e.id].on))); });
    card.appendChild(list);
    host.appendChild(card);
  }

  // Resolves when drawn. Nothing is asked of the server for a card the person dismissed, and a
  // state that cannot be read draws nothing (never a list that might state what is on without knowing).
  function mount(host) {
    if (!host) return Promise.resolve();
    host.textContent = '';
    if (dismissed()) return Promise.resolve();
    return fetch(API, { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (s) { draw(host, s); }, function () { host.textContent = ''; });
  }

  window.odWhatsNew4230 = { mount: mount, ENTRIES: ENTRIES };
  document.addEventListener('DOMContentLoaded', function () {
    mount(document.getElementById('od-whatsnew-4230'));
  });
}());
