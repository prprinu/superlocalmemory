const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

(async () => {
  const {window:w} = new JSDOM('<select id="project-picker"></select>', {runScripts:'outside-only'});
  w.HTMLElement.prototype.scrollIntoView = () => {};
  const select = w.document.querySelector('select');
  for (const name of ['project-glass','profiles']) {
    w.eval(fs.readFileSync(__dirname+'/../../src/superlocalmemory/ui/js/'+name+'.js','utf8'));
  }
  w.fetch = async () => ({ok:true,json:async()=>({chats:[
    {key:'one',title:'Independent thread',source:'Antigravity'},
    {key:'two',title:'Separate client',source:'Claude Code'}
  ]})});
  const profiles = [{name:'alpha',sources:['Codex']},{name:'beta',sources:['Claude Code']}];
  let changes = 0, thread;
  select.onchange = () => { changes++; };
  select.openIndependent = key => { thread = key; };
  const find = s=>w.document.querySelector(s);
  for (let i=0;i<2;i++) w.fillProjectGroups(select,profiles,'alpha',true);
  assert.equal(w.document.querySelectorAll('.pg-trigger').length,1);
  find('.pg-trigger').click();
  await new Promise(resolve=>setTimeout(resolve,0));
  assert(!find('.pg-pop').textContent.includes('Separate client'));
  find('.pg-group[aria-label="Antigravity"] .pg-row').click();
  assert.equal(thread,'one');
  assert.equal(changes,0);
  assert.equal(select.value,'alpha');
  find('.pg-trigger').click();
  const input=find('.pg-search');
  input.value='beta';
  input.dispatchEvent(new w.Event('input'));
  input.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter'}));
  assert.equal(select.value,'beta');
  assert.equal(changes,1);
  assert(!find('.pg-pop'));
  w.close();
})().catch(err=>{console.error(err); process.exitCode=1;});
