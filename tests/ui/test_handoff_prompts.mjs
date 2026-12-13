// SPDX-License-Identifier: AGPL-3.0-or-later
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

test('handoff buttons use the displayed project, archive binding or no memory for loose chats', async t => {
  const {window:w} = new JSDOM('<div id="memories-pane"></div>', {runScripts:'outside-only'});
  t.after(()=>w.close());
  const d=w.document;
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  let copied;
  w.navigator.clipboard={writeText:async value=>{copied=value}};
  const chat={key:'demo',source:'Claude Code',title:'Testing',count:3,depth:0};
  w.fetch=async url=>{
    const p=new URL(url,'http://localhost').searchParams;
    const tree=p.get('sidebar')==='true';
    const data=url==='/api/profiles'?{active_profile:'alpha',profiles:[{name:'alpha'}]}:
      p.has('key')?{archiveProfile:'beta',folder:tree?'/B 项目':'/A',progress:[1],
        messages:[{role:'user',text:'question'},{role:'assistant',text:'transient'},{role:'assistant',text:'final answer'}]}:
      tree?{groups:[{name:'folder',items:[chat]}]}:{chats:[chat]};
    return {ok:true,json:async()=>data};
  };
  for(const f of ['vendor/markdown-it.min','js/profiles','js/od-memory-knowledge','js/od-memory-drawer','js/od-memory-events','js/od-memories']){
    w.eval(readFileSync(new URL('../../src/superlocalmemory/ui/'+f+'.js',import.meta.url),'utf8'));
  }
  const wait=()=>new Promise(r=>w.setTimeout(r,25));
  const button=name=>[...d.querySelectorAll('button')].find(b=>b.textContent===name);
  await wait();
  for(const [view,id,path] of [['','alpha','/A'],['Claude Code 目录','beta','/B 项目'],['无文件夹',null,null]]){
    if(view){button(view).click();await wait();}
    d.querySelector('.glass-thread summary').click();await wait();
    button('接力提示').click();
    button('复制接力提示').click();
    assert.match(copied,/final answer/);
    assert.doesNotMatch(copied,/transient/);
    if(!id){
      assert.doesNotMatch(copied,/profile_id|remember|recall|alpha|beta/);
      assert.equal(button('复制交班指令'),undefined);
      continue;
    }
    const [read,save]=[...copied.matchAll(/^\{\n[^]*?^\}/gm)].map(m=>JSON.parse(m[0]));
    for(const args of [read,save]){
      assert.equal(args.profile_id,id);
      assert.equal(args.project,path);
    }
    assert.equal(read.depth,2);
    assert.equal(read.limit,20);
    assert.equal(read.include_shared,false);
    assert.equal(read.include_global,false);
    assert.equal(read.project_strict,true);
    assert.equal(save.scope,'personal');
    assert.equal(save.kind,'status');
    button('复制交班指令').click();
    assert.ok(copied.includes(JSON.stringify(save,null,2)));
    assert.match(copied,/remember/);
    assert.match(copied,/HANDOFF.md/);
  }
});
