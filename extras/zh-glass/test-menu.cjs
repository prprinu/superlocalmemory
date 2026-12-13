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
  w.fetch = async url => ({ok:true,json:async()=>url.includes('sidebar=true') ? {groups:[
    {name:'Folder',items:[
      {title:'Parent',depth:0,key:'p'},
      {title:'Child',depth:1,key:'c',projectLabel:'workdir'},
      {title:'Remote',depth:0,remote:true}
    ]}
  ]} : {chats:[]}});
  select.openIndependent = (key,client) => { thread=[key,client]; };
  find('.pg-trigger').click();
  await new Promise(resolve=>setTimeout(resolve,0));
  const titles = () => [...w.document.querySelectorAll('.pg-chat')].map(row=>row.title);
  assert.equal(titles().length,3);
  find('.pg-chat .pg-caret').click();
  assert.equal(titles().length,2);
  find('.pg-search').value='workdir';
  find('.pg-search').dispatchEvent(new w.Event('input'));
  assert.deepEqual(titles(),['Parent','Child · workdir']);
  w.document.querySelectorAll('.pg-chat')[1].click();
  assert.deepEqual(thread,['c','Claude Code']);
  assert.equal(changes,1);
  w.fillProjectGroups(select, [{name:'work',sources:['Gemini','Antigravity'],memoryOnlySources:['Gemini']}], 'work', false);
  find('.pg-trigger').click();
  await new Promise(resolve=>setTimeout(resolve,0));
  const combo = [...w.document.querySelectorAll('.pg-group')].find(el=>el.getAttribute('aria-label')==='Antigravity + Gemini');
  assert(combo.textContent.includes('work'));
  assert(combo.textContent.includes('Gemini 仅有记忆片段'));
  w.close();
})().catch(err=>{console.error(err); process.exitCode=1;});
