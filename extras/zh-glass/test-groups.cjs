const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const { window } = new JSDOM('<select></select>', { runScripts: 'outside-only' });
window.eval(fs.readFileSync(__dirname + '/../../src/superlocalmemory/ui/js/profiles.js', 'utf8'));
const select = window.document.querySelector('select');
const profiles = [
    {name:'default'}, {name:'smoke', sources:['Codex']}, {name:'test', testOnly:true},
    {name:'shared', sources:['Codex','Claude Code']}, {name:'unknown'}
];
window.fillProjectGroups(select, profiles, 'smoke', false);
assert.equal(select.value, 'smoke');
assert.equal(select.selectedOptions[0].parentElement.label, 'Codex');
assert.deepEqual([...select.children].map(g=>g.label), ['Codex','多个客户端','其他项目','系统']);
window.fillProjectGroups(select, profiles, 'test', true);
assert.equal(select.selectedOptions[0].disabled, true);
assert.equal(select.querySelector('[value="test"]'), null);
assert.deepEqual([...select.querySelectorAll('[data-view]')].map(o=>o.dataset.view), ['claude','loose']);
