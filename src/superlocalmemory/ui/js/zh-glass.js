// SPDX-License-Identifier: AGPL-3.0-or-later
// Translate only application chrome. Stored content and project labels stay intact.
(() => {
  'use strict';
  document.documentElement.lang='zh-CN';
  const terms = {
    'Overview':'概览','Answer Check':'回答核验','Dashboard':'仪表盘','Brain':'记忆大脑',
    'Memory':'记忆','Knowledge Graph':'知识图谱','Memories':'记忆库','Entity Explorer':'实体浏览',
    'Multi-Agent Memory':'多助手记忆','Documents & Images':'文档与图片','Intelligence':'智能',
    'Skill Evolution':'技能演进','System':'系统','Health':'健康状态','Governance':'治理',
    'Optimize':'优化','Integrations':'集成','MCP & Tools':'MCP 与工具','Connected apps':'已连接应用',
    'Mesh Peers':'协作节点','Bot messages':'机器人消息','Bounded Loops':'受限循环',
    'Config':'配置','Settings':'设置','Cloud Backup':'云备份','Help & docs':'帮助与文档',
    'Optional':'可选','live':'实时','new':'新','LOCAL-FIRST':'本地优先','Star on GitHub':'在 GitHub 上加星',
    'Read the guide':'查看指南','Toggle theme':'切换外观','Open menu':'打开菜单','Create new profile':'新建项目',
    'Switch profile':'切换项目','Local-first AI memory':'本地优先的 AI 记忆库','Built with':'由',
    'Summaries':'摘要','Saved views':'收藏视图','Creation timeline':'时间轴','Knowledge clusters':'知识聚类',
    'Add memory':'添加记忆','All':'全部','Search':'搜索','Save':'保存','Cancel':'取消','Close':'关闭',
    'Save changes':'保存更改','Delete':'删除','Edit':'编辑','Create':'创建','Details':'详情','Copy':'复制',
    'Apply':'应用','Refresh':'刷新','Refresh status':'刷新状态','Reconnect':'重新连接','Disconnect':'断开连接',
    'Connect app':'连接应用','Connect a local app':'连接本地应用','This computer':'本机','App':'应用',
    'Apps on this computer':'本机应用','Tools unreported':'未上报工具','Version unreported':'未上报版本',
    'Connection unconfirmed':'连接待确认','Set up':'已配置','Open the app to connect.':'打开应用后即可连接。',
    'MCP tools':'MCP 工具','Connection confirmed':'已确认连接','Connected':'已连接','Status':'状态',
    'Version':'版本','Tools':'工具','Total memories':'记忆总数','Memory health':'记忆健康度',
    'Connected apps & bots':'已连接应用与机器人','Profile':'项目','Profiles':'项目管理','Active':'当前',
    'Name':'名称','Actions':'操作','Switch':'切换','Switch Profile':'切换项目','New profile':'新建项目',
    'Memory settings':'记忆设置','Mode':'模式','Provider':'服务提供方','Model':'模型','Local':'本机',
    'Enabled':'已启用','Disabled':'已停用','Enable':'启用','Disable':'停用','Manage':'管理',
    'Overview & status':'概览与状态','Loading…':'加载中…','Ask':'提问','Ask your memory':'向记忆库提问',
    'Results per page':'每页结果数','Recall Lab':'记忆检索','Enter recall query…':'输入要检索的问题…',
    'Search memories…':'搜索记忆…','Ask a question above to search your memory':'在上方输入问题以检索记忆',
    'Any time':'不限时间','Last 7 days':'最近 7 天','Last 30 days':'最近 30 天','Last 90 days':'最近 90 天',
    'Mine':'个人','Shared':'共享','Global':'全局','Sort':'排序','Importance':'重要性','Score':'评分',
    'Created':'创建时间','Kind':'类型','Project':'项目','Fact':'事实','Event':'事件','Decision':'决策',
    'Rule':'规则','Preference':'偏好','Next':'下一页','Previous':'上一页','Clear':'清除','Reset':'重置',
    'Scope & sharing':'范围与共享','Why this was remembered':'记忆来源','Atomic facts':'提取的事实',
    'No memories found. Try a different filter.':'没有匹配的记忆，请更换筛选条件。'
  };
  const help={
    dashboard:'查看记忆用量、已连接应用，或直接向记忆库提问。',
    graph:'查看记忆中的人物、地点、事物和它们之间的联系。',
    entities:'按时间查看人物、组织、概念和事件的变化。',
    agents:'查看不同 AI 助手写入的记忆及其来源。',
    memories:'按项目浏览原文、检索记忆，或生成接力提示。',
    brain:'查看记忆库从使用中学到的内容。这里的统计不会修改回答。',
    health:'检查记忆完整性，查看后台补全进度和修复建议。',
    operations:'管理访问权限、审计记录和数据清除。',
    skills:'查看技能表现，审核改进建议。',loops:'查看受限循环的运行记录。',
    answercheck:'验证回答是否有记忆依据，依据不足时会明确提示。',
    mesh:'查看当前连接到记忆库的会话。',settings:'配置记忆服务的运行模式和权限。',
    optimize:'调整上下文用量，减少重复读取。',mcp:'管理 AI 助手访问记忆库所用的工具。',
    apps:'连接、检查或断开使用记忆库的应用和机器人。',
    media:'管理图片和 PDF，启用后可以按内容搜索。',botmsg:'查看来自机器人和网络聊天的消息。外部消息可能不可信。',
    backup:'管理更新前的还原点和可选的云备份。'
  };
  const chrome='#sidebar,#topbar-heading,#topbar-crumb,.topbar,.pane-help,.nav-group-label,.tabs,.page-head,button,th,.kpi .label,.card-title,.badge,.empty-state,.modal-title,footer,h1,h2,h3,h4';
  function localize(root){
    if(!root || root.nodeType!==1 || root.closest('article,summary,pre,code,textarea,option,.slmReader,[contenteditable=true]'))return;
    if(root.matches('.pane-help span')){
      const id=root.closest('.tab-pane')?.id.replace(/-pane$/,'');
      if(help[id]&&root.textContent!==help[id]+' ')root.textContent=help[id]+' ';
      return;
    }
    if(root.closest(chrome)){
      for(const n of root.childNodes){
        if(n.nodeType!==3)continue;
        const raw=n.data.trim();
        if(Object.hasOwn(terms,raw))n.data=n.data.replace(raw,terms[raw]);
      }
    }
    for(const key of ['placeholder','title','aria-label']){
      const value=root.getAttribute(key);
      if(value&&Object.hasOwn(terms,value))root.setAttribute(key,terms[value]);
    }
  }
  function scan(el){
    if(!el?.matches || el.closest('.slmReader,pre,article,summary'))return;
    localize(el);
    el.querySelectorAll(chrome+',#sidebar span,.topbar span,.pane-help span,.pane-help a,button span,[aria-label],[placeholder],[title]').forEach(localize);
  }
  scan(document.body);
  new MutationObserver(changes=>{
    for(const c of changes){
      if(c.target.parentElement?.closest('.slmReader,article,pre,summary'))continue;
      if(c.type==='characterData')localize(c.target.parentElement);
      else {
        localize(c.target);
        for(const n of c.addedNodes)if(n.isConnected&&n.nodeType===1)scan(n);
      }
    }
  }).observe(document.body,{subtree:true,childList:true,characterData:true});
})();
