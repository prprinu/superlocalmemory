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
  w.confirm=()=>true;
  w.fetch=async (url,opts)=>{
    if(url==='/api/local-chat/bind'){
      assert.deepEqual(JSON.parse(opts.body),{key:'demo',folder:'/new project'});
      return {ok:true,json:async()=>({folder:'/new project',profile_id:'bound-id'})};
    }
    const p=new URL(url,'http://localhost').searchParams;
    const tree=p.get('sidebar')==='true';
    const data=url==='/api/profiles'?{active_profile:'alpha',profiles:[{name:'alpha'}]}:
      p.has('key')?{archiveProfile:tree?'beta':p.get('profile'),folder:tree?'/B 项目':'/A',progress:[1],
        messages:[{role:'user',text:'original goal'},{role:'assistant',text:'transient'},
          {role:'assistant',text:'first reply'},{role:'system',text:'hidden note'},
          {role:'user',text:'second'},{role:'assistant',text:'second reply'},
          {role:'user',text:'third'},{role:'assistant',text:'third reply'},
          {role:'user',text:'fourth'},{role:'assistant',text:'final answer'},
          {role:'user',text:'可以换配色吗？'},{role:'user',text:'请先回到换配色之前'}]}:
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
    assert.doesNotMatch(copied,/transient|hidden note|此轮尚无最终回复/);
    assert.match(copied,/second reply[^]*final answer[^]*可以换配色吗？[^]*请先回到换配色之前/);
    assert.match(copied,/尚未记录最终回复/);
    assert.equal(copied.includes('original goal'), !id);
    if(!id){
      assert.doesNotMatch(copied,/profile_id|remember|recall|alpha|beta/);
      assert.equal(button('复制交班指令'),undefined);
      d.querySelector('[aria-label="项目文件夹的绝对路径"]').value='/new project';
      button('绑定项目').click();await wait();
      button('复制接力提示').click();
      assert.equal(copied.match(/"profile_id": "bound-id"/g).length,2);
      assert.equal(copied.match(/"project": "\/new project"/g).length,2);
      assert.doesNotMatch(copied,/alpha|beta/);
      assert.match(copied,/"include_unknown": false/);
      assert.equal(button('绑定项目'),undefined);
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
