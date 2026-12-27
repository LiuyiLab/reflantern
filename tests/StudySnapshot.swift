import Cocoa
import WebKit
@main struct UI {
 @MainActor static func main() async throws {
  _=NSApplication.shared;NSApp.setActivationPolicy(.prohibited)
  let root=URL(fileURLWithPath:CommandLine.arguments[1])
  let cfg=WKWebViewConfiguration()
  cfg.websiteDataStore = .nonPersistent()
  cfg.userContentController.addUserScript(WKUserScript(source:"window.err=[];window.addEventListener('error',e=>window.err.push(e.message+' '+e.lineno));",injectionTime:.atDocumentStart,forMainFrameOnly:true))
  let w=NSWindow(contentRect:NSRect(x:0,y:0,width:1050,height:745),styleMask:[.borderless],backing:.buffered,defer:false)
  let view=WKWebView(frame:w.contentView!.bounds,configuration:cfg)
  w.contentView=view;w.isReleasedWhenClosed=false;view.layoutSubtreeIfNeeded()
  let html=try String(contentsOf:root.appendingPathComponent("Study.html"),encoding:.utf8).replacingOccurrences(of:"__INITIAL_TAB__",with:"desk").replacingOccurrences(of:"function nativeRequest(op,data={}){",with:"""
  const errors=[],mockSettings={},calls44=[];let online44=false,connected47=false,folded48=0,trashed48=0;
  window.addEventListener('error',e=>errors.push(e.message));
  window.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
  Object.defineProperty(window,"webkit",{value:{messageHandlers:{study:{}}}});
  const synthetic=Array.from({length:24},(_,i)=>({title:['步态训练与平衡','运动治疗的结局指标','康复过程中的疼痛测量','运动评估与分析'][i%4]+' · 研究 '+(i+1),id:'x'+i,paperType:'pdf',sample:'摘要 目的：比较不同康复方案。方法：纳入 26 例。结果：无差异。结论：仍需研究。关键词：训练'}));
  synthetic.push({title:'研究例会会议纪要.pdf',id:'bad',paperType:'pdf',doi:'10.12345/agenda',sample:'Abstract: Methods: test. Results: draft. Keywords: walking'},{title:'未知文件.pdf',id:'unknown',paperType:'pdf'});
  async function nativeRequest(op,data={}){
    if(window.audit84)audit84.push([op,data.action||'',Object.keys(data.patch||{}).join(',')]);
    if(op==='apiGuide56'&&data.apply59){
      (window.applied59??=[]).push([data.provider,Object.keys(data).sort().join(',')]);return true
    }
    if(op==='saveProfile57'&&data.preset58){
      const {saveKey57,profileId,preset58,...opts}=data;
      if(!saveKey57)throw Error('Blank input was submitted');
      if(saveKey57==='deny')throw Error('模拟钥匙串拒绝');
      const rows=[...(config.profiles57||[])];
      const i=rows.findIndex(p=>p.id===profileId);
      const next={...opts,id:profileId||'test'+rows.length,savedKey:true,keyState58:'saved',autoApprove:false};
      if(i<0)rows.push(next);else rows[i]=next;
      return {...config,profiles57:rows}
    }
    if(op==='verifyProfile57'){
      (window.probed58??=[]).push(data.profileId);
      if(data.testKey56||data.policy!=='cloud')throw Error('Wrong probe');
      if(data.profileId==='test1')throw Error('401 认证失败');
      return true
    }
    if(op==='verify56'){
      window.attempt56=data;
      if(data.testKey56==='deny')throw Error('401 认证失败');
      return data.testKey56==='synthetic'
    }
    if(op==='citation52'){
      const paper=i=>({id:String(i),pmid:String(i),title:['运动训练对步行能力的影响','步态分析与康复训练','运动康复研究的结局指标'][i%3],year:String(2008+i%18),authors:'示例作者甲, 示例作者乙',types:i%3?'Cohort Study':'Randomized Controlled Trial',cited:i%7===1?undefined:i*3,journal:'模拟研究期刊'});
      if(data.kind==='search')return {rows:[{...paper(8),title:'运动训练与步行能力的系统综述',types:'Systematic Review'}],grant:'fixture',single:true,total:1};
      if(data.kind==='local')return [];
      const n=data.kind==='references'?7:36;
      return {total:n,rows:Array.from({length:n},(_,i)=>paper((n===7?1:9)+i))}
    }
    if(op==='translate')return data.text.startsWith('A synthetic')?'任务练习后运动恢复的模拟评估':'结果：训练六周后步行能力改善。';
    if(op==='center49'){
      if(data.action==='preview55')return [{id:'demo0',name:'source.pdf',protected:false}];
      if(data.action==='progress')return 'checking';
      if(data.action==='fold')return nativeRequest('fold48',{pairs:data.ids.map((copy,i)=>({copy,keep:data.keep[i]}))});
      if(data.action==='smart'){window.lastSmart50=data;return false}
      if(data.action==='trash')return nativeRequest('trash48');
      if(data.action==='history')return [];
      if(['hash','list','scan'].includes(data.action))return nativeRequest('files48',{hash:data.action!=='list'});
      throw Error('unexpected file action')
    }
    if(op==='files48')return {merged:folded48,rows:['A','B','C'].map((name,i)=>({name:['运动与步态训练.pdf','运动与步态训练（副本）.pdf','步态训练预印本.pdf'][i],id:name,doi:'10.1234/synthetic',kind:['Zotero','同步','本机'][i],parent:i===0?'Zotero/storage':'模拟文件夹',bytes:123456,valid:true,checked:data.hash,protected:i===0,digest:data.hash?(i===2?'e':'c').repeat(64):''}))};
    if(op==='fold48'){if(data.pairs.length!==1||data.pairs[0].keep!=='A'||data.pairs[0].copy!=='B')throw Error('unsafe');return folded48=1}
    if(op==='undo48'){folded48=0;return true}
    if(op==='trash48'){trashed48++;throw Error('must not trash on merge')}
    if(op==='discovery'){if(data.key==='network')online44=!online44;return {connected:connected47,hasStorage:true,storageEnabled:true,automatic:true,online:online44,status:'已扫描 26 个文件',revision:1,folders:['示例论文'],excluded:['示例排除']}}
    if(op==='research47'&&connected47)return [{title:'Synthetic research',journal:'Journal Test',date:'2026-01-01',cited:'4',doi:'10.1234/test',pdf47:'PMC247',abstract:'Synthetic abstract',zhAbs:'模拟译文'}];
    if(op==='reference'){calls44.push(data);return true}
    if(op==='analyze')return '模拟本机回答 [1]';
    if(op==='zPage'){errors.push('unexpected Zotero connection');throw Error('offline')}
    if(op==='deskPatch'){Object.assign(mockSettings,data.patch);return true}
    if(op==='preferences')return {...config,...data};
    const fixture={modes:{choice:'off',policy:'local',links:[],q9:true,idle:5,strategy:'local',name:'演示库',state:'仅本机'},deskLoad:mockSettings,deskFiles:synthetic,read:[{kind:'body',label:'第 1 页',text:'作者单位：某某大学\\n【摘要】目的：探讨康复方案。方法：纳入 26 例。结果：无差异。结论：仍需研究。参考文献：示例尾注'}],discovery:{automatic:true,online:false,status:'已扫描 26 个文件',revision:1,folders:[],excluded:[]}};
    if(op in fixture)return fixture[op];throw Error(op)
  }
  function originalRequest(op,data={}){
  """)
  view.loadHTMLString(html,baseURL:nil)
  func wait(_ n:UInt64=350) async throws{try await Task.sleep(nanoseconds:n*1000000)}
  var frames=[String:Any]()
  func js(_ code:String) async throws ->Any {
    try await view.evaluateJavaScript(code) ?? NSNull()
  }
  func until(_ condition:String) async throws {
    for _ in 0..<100 {
      if try await js("Boolean("+condition+")") as? Bool == true {return}
      try await wait(100)
    }
    print("Timeout",condition,try await js("JSON.stringify([$('reply44')?.textContent,$('ideaNote')?.textContent,errors,config.choice,typeof question44,oneDesk.sending])"));exit(2)
  }
  func capture(_ name:String,_ extra:String="",picture:Bool=true) async throws {
    try await wait(120)
    frames[name]=try await js("({errors:err.concat(errors),width:innerWidth,scroll:document.body.scrollWidth,accepted:desk.all.length,hidden:oneDesk.hiddenRows.length,checked:checked.size,"+extra+"})")
    if !picture {return}
    precondition(!w.isVisible)
    let pic=try await view.takeSnapshot(configuration:nil)
    guard let tiff=pic.tiffRepresentation,let bitmap=NSBitmapImageRep(data:tiff),
      bitmap.pixelsWide>=1050,bitmap.pixelsHigh>=745,
      let png=bitmap.representation(using:.png,properties:[:]) else {exit(3)}
    var dark=0,light=0
    for x in stride(from:0,to:bitmap.pixelsWide,by:7) {
      for y in stride(from:0,to:bitmap.pixelsHigh,by:7) {
        guard let c=bitmap.colorAt(x:x,y:y)?.usingColorSpace(.sRGB), c.alphaComponent>0.9 else {continue}
        if c.brightnessComponent<0.75 {dark+=1}
        if c.brightnessComponent>0.9 {light+=1}
      }
    }
    print(name,bitmap.pixelsWide,bitmap.pixelsHigh,dark,light)
    guard min(dark,light)>75 else {print("Blank snapshot");exit(4)}
    try png.write(to:root.appendingPathComponent(name+".png"))
  }
  try await until("document.readyState==='complete' && typeof desk==='object' && desk.all.length===24 && !working")
  try await until("graphLayout==='library' && !$('zotLib60').hidden && $('netArea').hidden && document.querySelectorAll('.zotTable60 tbody tr').length===24 && $('zotInfo60').offsetWidth>180 && !!$('zotInfo60').innerText.trim() && !$('zotOpenRead60') && document.body.scrollWidth<=innerWidth")
  _=try await js("""
    window.audit84=[];
    window.rows84=list.slice(0,2);
    window.priorChoice84=config.choice;config.choice='q9';
    window.orig84=rows84.map(d=>({...d}));
    Object.assign(rows84[0],{title:'2021-17-2747.pdf',aliasKey:'SAMPLE01',aliasTitle:'训练后步行能力的变化',year:'2021'});
    Object.assign(rows84[1],{title:'2021-33-5294.pdf',frontTitle84:'平衡练习与运动表现',year:''});
    window.priorAbstract84=list.map(d=>d.abstract);
    list.forEach(d=>d.abstract='A synthetic article on training and outcomes of walking interventions in clinical research.');
    rows84.forEach(d=>checked.add(d.id));$('zotAutoRename63').click();true
  """)
  try await until("$('applyNames84') && !$('applyNames84').disabled && $('count49').innerText.includes('可改 2 篇') && $('deskButtons').children.length===1")
  try await capture("names84");frames.removeValue(forKey:"names84")
  _=try await js("$('applyNames84').click();true")
  try await until("!$('deskDialog').open && mockSettings.displayNames84?.[rows84[0].id]==='2021 － 训练后步行能力的变化' && $('zotLib60').innerText.includes('平衡练习与运动表现') && rows84[1].title==='2021-33-5294.pdf'")
  _=try await js("$('zotAutoRename63').click();true")
  try await until("$('resetNames84') && $('applyNames84').disabled")
  _=try await js("$('resetNames84').click();true")
  try await until("!$('deskDialog').open && !Object.keys(mockSettings.displayNames84).length && !rows84[0].displayName84 && rows84[0].aliasTitle==='训练后步行能力的变化' && audit84.filter(([op,action,keys])=>op==='deskPatch'&&keys==='displayNames84').length===2 && audit84.every(([op,action])=>op==='deskPatch'||op==='center49'&&action==='preview55')")
  _=try await js("delete window.audit84;config.choice=priorChoice84;list.forEach((d,i)=>d.abstract=priorAbstract84[i]);checked.clear();rows84.forEach((d,i)=>{delete d.aliasKey;delete d.aliasTitle;delete d.frontTitle84;Object.assign(d,orig84[i])});results();overviewSession.refresh();true")
  print("PASS protected PDF batch names, no file changes or API, repeat and restore")
  _=try await js("document.querySelectorAll('.zotTable60 tbody tr')[1].click();true")
  try await until("document.querySelectorAll('.zotTable60 tbody tr')[1].classList.contains('zotSel60') && !!$('zotPrevTitle61')")
  _=try await js("document.querySelector('[data-zthumb=\"3\"]').click();true")
  try await until("document.querySelectorAll('.zotTable60 tbody tr')[0].querySelectorAll('.zotThumb61.on').length===3")
  _=try await js("document.querySelector('[data-zthumb=\"3\"]').click();true")
  try await until("document.querySelectorAll('.zotTable60 tbody tr')[0].querySelectorAll('.zotThumb61.on').length===0")
  _=try await js("document.querySelector('.zotTable60 thead').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:200,clientY:150}));true")
  try await until("!!$('zotColMenu61') && !$('zotColMenu61').hidden && $('zotColMenu61').innerText.includes('添加日期')")
  _=try await js("$('zotColMenu61').hidden=true;document.querySelector('[data-mode=groups]').click();true")
  try await until("graphLayout==='groups' && $('zotLib60').hidden && !$('netArea').hidden")
  try await until("!!$('lens43') && !!$('netStats') && $('netStats').textContent.startsWith('24 ') && !$('work').innerText.includes('会议纪要')")
  _=try await js("visible[0].graphSkip50=true;overview();true")
  try await until("$('netStats').textContent.startsWith('23 ') && $('netStats').textContent.includes('1 篇未入图')")
  _=try await js("oneDesk.reviewHidden('仅全文库');true")
  try await until("$('rows41').children.length===1 && $('rows41').innerText.includes('加入图谱')")
  _=try await js("$('deskDialog').close();visible[0].graphSkip50=false;overview();true")
  try await until("$('netStats').textContent.startsWith('24 ')")
  try await until("graphLayout==='groups' && document.querySelector('[data-mode=groups]').classList.contains('on')")
  _=try await js("""
    list=list.map((r,i)=>({...r,category:['运动康复','神经调控','疼痛管理','肌肉骨骼'][i%4]}));
    rebuildGroups();results();
    window.probe54=()=>{
      const ctx=$('netCanvas').getContext('2d'),text=ctx.fillText,layout=arrangeNetwork;
      window.labels54=[];
      ctx.fillText=function(t,x,y,...rest){labels54.push([x+2,y-4,t]);return text.call(this,t,x,y,...rest)};
      arrangeNetwork=(nodes,...args)=>{window.nodes54=nodes;return layout(nodes,...args)};
      try{$('fitNet').click()}finally{ctx.fillText=text;arrangeNetwork=layout}
    };
    window.tap54=(x,y,drag=false)=>{
      const c=$('netCanvas'),r=c.getBoundingClientRect();
      for(const type of drag?['pointerdown','pointermove','pointerup']:['pointerdown','pointerup']){
        c.dispatchEvent(new PointerEvent(type,{bubbles:true,button:0,clientX:r.left+x+(drag&&type!=='pointerdown'?15:0),clientY:r.top+y}))
      }
    };
    probe54();true
  """)
  try await until("labels54.length===4 && nodes54.length===24")
  try await capture("topics54");frames.removeValue(forKey:"topics54")
  _=try await js("tap54(labels54[0][0],labels54[0][1]);true")
  try await until("graphLayout==='network' && visible.length===6 && visible.every(d=>groups.members.get(d.id).includes(lastCollection)) && $('legend').children.length===1")
  try await capture("category54");frames.removeValue(forKey:"category54")
  _=try await js("probe54();window.target54=nodes54[0];tap54(target54.x,target54.y);tap54(target54.x,target54.y,true);true")
  try await wait(520)
  try await until("!trail.length && tab==='overview'")
  _=try await js("probe54();tap54(target54.x,target54.y);true")
  try await until("trail.at(-1)===target54.d.id && !$('netDetail').hidden && tab==='overview'")
  _=try await js("$('netAll').click();document.querySelector('[data-mode=groups]').click();true")
  try await until("graphLayout==='groups' && visible.length===24 && lastCollection==='all'")
  _=try await js("$('legend').lastElementChild.click();true")
  try await until("graphLayout==='network' && visible.length===6")
  _=try await js("probe54();window.target54=nodes54[0];tap54(target54.x,target54.y);tap54(target54.x,target54.y);true")
  try await until("tab==='read' && active?.id===target54.d.id && !working && docs.size===1 && !!$('quotes') && !trail.length")
  try await capture("read54");frames.removeValue(forKey:"read54")
  _=try await js("docs.clear();delete mockSettings[active.id];active=null;route47('home');document.querySelector('[data-mode=groups]').click();true")
  try await until("graphLayout==='groups' && visible.length===24 && lastCollection==='all' && !err.length && !errors.length")
  _=try await js("probe54();window.target54=nodes54[0];tap54(target54.x,target54.y);tap54(target54.x,target54.y);true")
  try await until("tab==='read' && active?.id===target54.d.id && !working && docs.size===1")
  _=try await js("docs.clear();delete mockSettings[active.id];active=null;route47('home');document.querySelector('[data-mode=groups]').click();$('legend').firstElementChild.click();true")
  try await until("graphLayout==='network' && $('netCanvas').offsetHeight>100")
  _=try await js("probe54();window.caption54=labels54[0];tap54(caption54[0],caption54[1]);tap54(caption54[0],caption54[1]);true")
  try await until("tab==='read' && active?.title===caption54[2] && !working && docs.size===1 && !err.length && !errors.length")
  _=try await js("docs.clear();delete mockSettings[active.id];active=null;route47('home');document.querySelector('[data-mode=groups]').click();true")
  try await until("graphLayout==='groups' && visible.length===24 && lastCollection==='all'")
  print("PASS topic label and legend, isolated scope, drag, single click, double click, reading and home")
  _=try await js("""
    route47('read');
    window.orig55=list;
    list=list.slice(0,3).map((d,i)=>({...d,id:'demo'+i,title:['Task practice and recovery','Exercise study','Walking training'][i],
      zh:['任务练习与恢复','运动研究','步行训练'][i],year:['2025-03-12','2020',''][i],journal:['A','B','C'][i],rate:[2,5,0][i],star:i===1}));
    desk.state.metrics47={[lab47.norm('A')]:{value:2,year:'2024'},[lab47.norm('B')]:{value:12,year:'2024'}};
    rebuildGroups();render();
    window.pick55=(k)=>{$('order55').value=k;$('order55').dispatchEvent(new Event('change'))};
    pick55('impact');true
  """)
  try await until("visible[0].id==='demo1' && $('list').firstElementChild.innerText.includes('Exercise study') && $('work').querySelector('h3').innerText==='★ 运动研究'")
  _=try await js("$('direction55').value='asc';$('direction55').onchange();true")
  try await until("visible[0].id==='demo0' && visible[2].id==='demo2'")
  _=try await js("pick55('date');$('list').querySelector('input').click();true")
  try await until("visible[0].id==='demo0' && $('rename55').offsetWidth>20 && $('library55').offsetHeight>0")
  try await capture("library55");frames.removeValue(forKey:"library55")
  _=try await js("$('rename55').click();true")
  try await until("$('deskDialog').open && $('preview49').querySelector('input')?.value==='2025-03-12 － Task practice and recovery'")
  try await capture("rename55");frames.removeValue(forKey:"rename55")
  _=try await js("window.audit84=[];$('applyNames84').click();true")
  try await until("!$('deskDialog').open && $('list').innerText.includes('2025-03-12 － Task practice and recovery') && audit84.every(([op])=>op==='deskPatch')")
  _=try await js("delete window.audit84;$('rename55').click();true")
  try await until("!!$('resetNames84')")
  _=try await js("$('resetNames84').click();true")
  try await until("!$('deskDialog').open && !mockSettings.displayNames84.demo0")
  _=try await js("$('deskDialog').close();$('other55').click();true")
  try await until("$('kind41').value==='非文献' && $('rows41').innerText.includes('会议纪要')")
  _=try await js("$('deskDialog').close();checked.clear();delete desk.state.metrics47;list=orig55;rebuildGroups();pick55('');route47('home');true")
  try await until("visible.length===24 && !err.length && !errors.length && !$('library55').offsetHeight")
  _=try await js("oneDesk.other55([visible[0]]);$('deskButtons').firstChild.click();true")
  try await until("visible.length===23 && $('netStats').innerText.startsWith('23 ') && oneDesk.hiddenRows.filter(x=>x.kind==='非文献').length===2")
  _=try await js("oneDesk.reviewHidden('非文献');$('rows41').querySelector('button').click();true")
  try await until("visible.length===24 && $('netStats').innerText.startsWith('24 ') && !working")
  _=try await js("$('deskDialog').close();true")
  print("PASS sorting, original titles, rename preview, documents outside graph")
  _=try await js("$('open56').click();$('new56').click();$('name56').value='步态';$('terms56').value='步态训练';$('actions56').firstChild.click();true")
  try await until("$('mine56').children.length===1 && visible.length===6")
  _=try await js("$('new56').click();$('name56').value='疼痛';$('terms56').value='康复过程中的疼痛';$('actions56').firstChild.click();true")
  try await until("$('mine56').children.length===2 && visible.length===6")
  _=try await js("$('mine56').firstChild.firstChild.click();true")
  try await until("$('total56').innerText.includes('12 / 24')")
  _=try await js("$('join56').click();true")
  try await until("$('total56').innerText.includes('0 / 24') && $('deskButtons').children[1].disabled")
  _=try await js("$('mine56').lastChild.firstChild.click();$('deskDialog').querySelector('.tip56').click();true")
  try await until("$('help56').open && $('pages56').firstChild.innerText.includes('研究方向')")
  _=try await js("$('end56').click();true")
  try await capture("directions56");frames.removeValue(forKey:"directions56")
  _=try await js("$('deskButtons').children[1].click();$('pico0').value='模拟人群，示例';$('pico1').value='步态训练';true")
  try await capture("research56");frames.removeValue(forKey:"research56")
  _=try await js("$('deskButtons').lastChild.click();true")
  try await until("$('srScope').selectedOptions[0].text.includes('6 篇') && $('expr56').value.includes(' OR ') && $('expr56').value.includes(' AND ')")
  _=try await js("$('srStart').firstChild.click();true")
  try await until("!!$('next56') && mockSettings.reviews[0].rows.length===6 && !srDesk.busy")
  try await capture("project56");frames.removeValue(forKey:"project56")
  _=try await js("$('next56').lastChild.click();true")
  try await until("$('srStage')?.value==='todo'&&!srDesk.busy")
  for stage in ["seek","full","include"] {
   _=try await js("$('srTable').querySelector('input').click();$('srActions').querySelector('.primary').click();true")
   try await until("mockSettings.reviews[0].rows[0].stage==='"+stage+"'&&!srDesk.busy")
   _=try await js("$('srStage').value='"+stage+"';$('srStage').onchange();true")
  }
  _=try await js("srDesk.show('quality');$('bias56').value='示例，需核对';$('bias56').oninput();$('srBody').querySelector('button').click();true")
  try await until("mockSettings.reviews[0].rows[0].bias56 && !srDesk.busy")
  _=try await js("srDesk.show('report');$('srBody').querySelector('button').click();true")
  try await until("$('outline56').value.includes('步态训练') && !$('outline56').value.includes('研究 5')")
  _=try await js("$('srBody').querySelector('.primary').click();true")
  try await until("mockSettings.reviews[0].outline56 && !srDesk.busy")
  _=try await js("""
  window.stateA=JSON.stringify([[...checked],visible.map(x=>x.id)]);
  window.clickA=t=>Array.from($('srBody').querySelectorAll('button')).find(x=>x.textContent===t).click();
  window.fieldA=(k,v)=>document.querySelector('#srBody [data-field="'+k+'"]').value=v;
  srDesk.show('matrix');clickA('作为证据');true
  """)
  try await until("!!document.querySelector('[data-field=quote]')&&!srDesk.busy")
  _=try await js("fieldA('quote','观察到相关');fieldA('n','96');clickA('保存结果');true")
  try await until("mockSettings.reviews[0].trace?.results.length===1&&!srDesk.busy")
  _=try await js("fieldA('text','相关性假设');clickA('保存假设');true")
  try await until("mockSettings.reviews[0].trace.hypotheses.length===1&&!srDesk.busy")
  _=try await js("srDesk.show('report');$('outline56').setSelectionRange(0,4);document.querySelector('.checkA input').click();clickA('绑定依据');true")
  try await until("mockSettings.reviews[0].trace.claims.length===1&&!srDesk.busy")
  _=try await js("srDesk.show('graph');$('srBox').style.width='550px';document.querySelector('.traceGrid button').focus();true")
  try await until("document.activeElement.tagName==='BUTTON' && $('srBody').scrollWidth<=$('srBody').clientWidth+2 && stateA===JSON.stringify([[...checked],visible.map(x=>x.id)])")
  try await capture("traceA");frames.removeValue(forKey:"traceA")
  _=try await js("$('srBox').style.width='';uiA.locate(srDesk,srDesk.project.trace.claims[0]);true")
  try await until("document.activeElement===$('outline56') && $('outline56').selectionEnd===4")
  _=try await js("""
  srDesk.show('project');clickA('按研究分组');true
  """)
  try await until("!!document.querySelector('[data-field=study]')&&!srDesk.busy")
  _=try await js("document.querySelector('.checkA input').click();fieldA('study','cohort');fieldA('reason','注册号一致');clickA('确认研究归属');true")
  try await until("mockSettings.reviews[0].rows[0].study==='cohort'&&!srDesk.busy")
  _=try await js("srDesk.show('quality');document.querySelector('[data-field=scope]').closest('details').open=true;fieldA('text','偏倚已核');clickA('预览保存分层评价');true")
  try await until("$('srBody').innerText.includes('影响预览')&&!srDesk.busy")
  _=try await js("clickA('确认提交');true")
  try await until("mockSettings.reviews[0].trace.quality.length===1&&!srDesk.busy")
  _=try await js("srDesk.show('graph');fieldA('layout','列表');clickA('应用筛选');true")
  try await until("$('srBody').innerText.includes('显示 1')&&!srDesk.busy")
  try await capture("traceB");frames.removeValue(forKey:"traceB")
  _=try await js("srDesk.show('project');clickA('启用研究过程');true")
  try await until("mockSettings.reviews[0].trace.process?.design==='观察性'&&!srDesk.busy")
  _=try await js("clickA('登记研究方案');true")
  try await until("!!document.querySelector('[data-field=frozen]')&&!srDesk.busy")
  _=try await js("fieldA('label','合成项目');fieldA('frozen','冻结版本');clickA('检查并预览');true")
  try await until("$('srBody').innerText.includes('确认记录')&&!srDesk.busy")
  _=try await js("clickA('确认记录');true")
  try await until("mockSettings.reviews[0].trace.process.nodes[0]?.frozen && !srDesk.busy")
  _=try await js("""
    (()=>{let p=srDesk.project;const put=x=>p=originalC.add(p,x),plan=originalC.read(p).nodes[0].id;
    put({id:'data',kind:'data',label:'合成数据',total:120,excluded:[6,4],unit:'人',missing:6});
    put({id:'syntax',kind:'script',label:'调整',language:'R',environment:'模拟'});
    put({id:'analysis',kind:'run',state:'成功',model:'调整',outcome:'步速',n:104,refs:[plan,'data','syntax']});
    put({id:'output',kind:'result',unit:'标准化',value:'0.19',measure:'β',refs:['analysis']});
    put({id:'row',kind:'table',label:'表 2 第 2 行',refs:['output']});
    put({id:'chart',kind:'figure',label:'图 3',refs:['row']});
    const caption='图 3，调整年龄，104 人。';p={...p,outline56:p.outline56+caption};
    p=originalC.bind(p,{id:'caption',start:p.outline56.indexOf(caption),text:caption,role:'图注',refs:['chart']});
    uiA.commit(srDesk,p,'report');})();true
  """)
  try await until("!!$('outline56') && $('srBody').innerText.includes('图注 · 图 3') && !srDesk.busy")
  _=try await js("Array.from($('srBody').querySelectorAll('button')).find(x=>x.textContent.startsWith('图注 · 图 3')).click();true")
  try await until("$('srBody').innerText.includes('120 → 110 → 104') && !srDesk.busy")
  try await capture("traceC");frames.removeValue(forKey:"traceC")
  _=try await js("clickA('返回图注或原句');true")
  try await until("document.activeElement===$('outline56') && $('outline56').value.slice($('outline56').selectionStart,$('outline56').selectionEnd).includes('104 人')")
  _=try await js("$('srExit').click();$('open56').click();$('mine56').firstChild.lastChild.click();$('name56').value='运动';$('actions56').firstChild.click();true")
  try await until("$('mine56').innerText.includes('运动')")
  _=try await js("$('mine56').firstChild.lastChild.click();Array.from($('actions56').children).find(b=>b.innerText.includes('合并')).click();$('confirm56').lastChild.click();true")
  try await until("$('mine56').children.length===1 && visible.length===12")
  _=try await js("$('mine56').firstChild.lastChild.click();Array.from($('actions56').children).find(b=>b.innerText.includes('删除')).click();$('confirm56').lastChild.click();true")
  try await until("!$('mine56').querySelector('button') && visible.length===24 && mockSettings.reviews[0].rows.length===6")
  _=try await js("$('deskDialog').close();route47('home');true")
  _=try await js("route47('review');$('continue56').firstChild.click();$('jump56').firstChild.click();true")
  try await until("!$('srBox').open && checked.size===6 && onlyChecked && $('netStats').innerText.includes('6 ')")
  _=try await js("checked.clear();route47('home');document.querySelector('[data-mode=groups]').click();route47('guide');true")
  try await until("$('help56').open && $('pages56').children.length>=14")
  _=try await js("$('end56').click();true")
  print("PASS direction intersections, merge, deletion, fixed project cohort, staged review and draft")
  try await capture("home")
  print("Canvas large",try await js("JSON.stringify([innerWidth,innerHeight,$('netCanvas').clientWidth,$('netCanvas').clientHeight])"))
  try await until("$('netCanvas').clientHeight>innerHeight*.72 && $('netCanvas').clientWidth>innerWidth*.94 && !$('inspire').offsetHeight")
  _=try await js("$('expand53').click();true")
  try await until("$('netCanvas').clientHeight>innerHeight*.88 && !$('deskTop').offsetHeight")
  print("Canvas focus",try await js("JSON.stringify([innerWidth,innerHeight,$('netCanvas').clientWidth,$('netCanvas').clientHeight])"))
  try await capture("focus53");frames.removeValue(forKey:"focus53")
  _=try await js("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));$('ask53').click();true")
  try await until("$('idea').offsetWidth>120 && $('ask53').getAttribute('aria-expanded')==='true'")
  try await capture("ask53");frames.removeValue(forKey:"ask53")
  _=try await js("$('ask53').click();$('tools53').click();true")
  try await until("$('menu53').offsetWidth>140 && $('deskTools').offsetWidth>130")
  try await capture("menu53");frames.removeValue(forKey:"menu53")
  _=try await js("$('tools53').click();$('layers53').click();true")
  try await until("$('lens43').offsetWidth>120 && $('size51').offsetWidth>60")
  try await capture("layers53");frames.removeValue(forKey:"layers53")
  _=try await js("$('layers53').click();true")
  w.setContentSize(NSSize(width:735,height:515))
  try await wait(330)
  try await until("innerWidth===735 && $('netCanvas').clientHeight>innerHeight*.68 && $('deskTop').scrollWidth<=innerWidth && $('work').scrollHeight<=$('work').clientHeight+2")
  print("Canvas small",try await js("JSON.stringify([innerWidth,innerHeight,$('netCanvas').clientWidth,$('netCanvas').clientHeight])"))
  try await capture("compact53");frames.removeValue(forKey:"compact53")
  w.setContentSize(NSSize(width:1050,height:745))
  try await wait(300)
  _=try await js("$('filter').focus();$('filter').value='步态训练';$('filter').dispatchEvent(new Event('input'));true")
  try await until("visible.length===6 && $('shelf').offsetHeight>40 && $('netStats').innerText.startsWith('6 ')")
  _=try await js("$('filter').value='';$('filter').dispatchEvent(new Event('input'));document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));true")
  try await until("visible.length===24 && !$('shelf').offsetHeight && $('netStats').innerText.startsWith('24 ')")
  _=try await js("$('refs53').click();$('query52').value='运动康复';$('lookup52').click();true")
  try await until("$('totals52')?.innerText.includes('44 / 44') && $('dots52').children.length===44 && $('lines52').children.length===43 && $('detail52').offsetWidth>230 && $('detail52').innerText.includes('系统综述')")
  try await capture("citations52");frames.removeValue(forKey:"citations52")
  _=try await js("$('top52').value='.1';$('top52').dispatchEvent(new Event('change'));true")
  try await until("$('dots52').children.length===8")
  _=try await js("$('add52').click();$('compare52').click();$('outcome52').value='模拟结局';$('grade52').value='低';$('why52').value='模拟依据';$('apply52').click();true")
  try await until("$('detail52').innerText.includes('模拟结局')")
  _=try await js("$('matrix52').click();true")
  try await until("$('table52').querySelectorAll('tbody tr').length===8")
  _=try await js("$('writers52').click();true")
  try await until("$('table52').querySelectorAll('tbody tr').length===2")
  _=try await js("$('deskDialog').close();true")
  _=try await js("document.querySelector('[data-mode=network]').click();true")
  try await until("graphLayout==='network' && $('size51').value==='links' && $('strong51').getAttribute('aria-pressed')==='false'")
  _=try await js("visible[0].rate=5;visible[0].star=true;overviewSession.focus(visible[0].id);$('size51').value='rating';$('size51').dispatchEvent(new Event('change'));true")
  try await until("$('key51').innerText.includes('评分') && $('netDetail').innerText.includes('5/5') && $('netDetail').innerText.includes('已收藏')")
  try await capture("rating51");frames.removeValue(forKey:"rating51")
  _=try await js("$('netAll').click();visible[0].rate=0;visible[0].star=false;$('size51').value='links';$('size51').dispatchEvent(new Event('change'));$('strong51').click();true")
  try await until("$('strong51').getAttribute('aria-pressed')==='true' && $('netHint').innerText.includes('强关联')")
  _=try await js("document.querySelector('[data-lens=doi]').click();true")
  try await until("!$('netEmpty').hidden && $('netStats').textContent.startsWith('0 ')")
  _=try await js("$('strong51').click();document.querySelector('[data-lens=all]').click();true")
  try await until("$('netStats').textContent.startsWith('24 ') && !$('netArea').hidden")

  _=try await js("route47('files');true")
  try await until("$('deskDialog').open && $('files48')?.children.length===3")
  _=try await js("$('commands48').firstChild.click();true")
  try await until("$('merge48') && $('trash48') && $('files48').children.length===2 && $('summary48').textContent.includes('可移走 1 份')")
  try await until("$('smart50') && $('merge48').textContent.includes('合并重复记录') && $('trash48').textContent.includes('清理重复文件')")
  _=try await js("$('smart50').click();true")
  try await until("!local48.busy && lastSmart50.ids.join()==='B' && lastSmart50.move.join()==='B' && lastSmart50.keep.join()==='A' && !trashed48 && !folded48")
  _=try await js("document.querySelector('.pin50').click();true")
  try await until("!$('trash48') && !$('smart50') && $('files48').innerText.includes('手选')")
  _=try await js("$('strategy50').value='Zotero';$('strategy50').onchange();$('files48').querySelector('input').click();true")
  try await until("$('smart50').disabled && $('trash48').disabled && $('merge48').disabled")
  _=try await js("$('all49').click();$('find48').value='副本';$('find48').oninput();true")
  try await until("$('trash48').disabled && $('scope50').textContent.includes('请先勾选')")
  _=try await js("$('all49').click();true")
  try await until("!$('trash48').disabled && !$('merge48').disabled")
  _=try await js("$('find48').value='';$('find48').oninput();true")
  try await capture("files");frames.removeValue(forKey:"files")
  _=try await js("$('tabs49').children[2].click();true")
  try await until("$('files48').children.length===3 && !$('trash48') && !$('merge48')")
  _=try await js("$('all49').click();$('sort49').click();true")
  try await until("$('preview49')?.children.length===2 && $('count49').textContent.includes('跳过受保护 1 份')")
  _=try await js("$('deskButtons').firstChild.click();$('disk49').click();true")
  try await until("!!$('merge48') && !local48.busy")
  _=try await js("$('merge48').click();true")
  try await until("folded48===1 && !trashed48 && !working && !$('deskDialog').open && !local48.busy")
  _=try await js("route47('files');true")
  try await until("$('commands48')?.lastChild.textContent.includes('撤销合并')")
  _=try await js("$('commands48').lastChild.click();true")
  try await until("!folded48 && !trashed48 && !working && !local48.busy")
  _=try await js("config.choice='q9';lab47.single({title:'A synthetic evaluation of motor recovery after task practice',abstract:'Results: Training improved walking ability after six weeks.'});true")
  try await until("$('ideaList').querySelector('h3').textContent.includes('运动恢复') && $('ideaList').querySelector('.translation47').textContent.includes('步行能力')")
  try await capture("bilingual");frames.removeValue(forKey:"bilingual")
  _=try await js("$('ideaBack').click();config.choice='off';true")

  try await until("window.route47('settings') && $('prefs47').open && $('prefs47').contains($('models45')) && $('prefs47').contains($('rememberDesk'))")
  try await capture("settings");frames.removeValue(forKey:"settings")
  _=try await js("$('metrics47').click();$('metricData').value='Journal Test,2024,4.2,Q1';$('metricSave').click();true")
  try await until("!$('deskDialog').open && lab47.metric({journal:'Journal Test'})==='IF 4.2 (2024) · Q1'")
  _=try await js("route47('review');$('pico0').value='模拟人群';$('deskButtons').lastChild.click();true")
  try await until("$('srBox').open && $('srProtocol').value.includes('模拟人群') && $('srScope').options.length>0")
  _=try await js("$('srExit').click();route47('stars');true")
  try await until("desk.starred && !list.length")
  _=try await js("route47('home');document.querySelector('[data-mode=groups]').click();$('idea').value='步态';$('front47').click();true")
  try await until("document.querySelector('.download47:disabled') && $('ideaNote').innerText.includes('当前无法使用公开检索') && !calls44.length")
  _=try await js("connected47=true;connection47(true);$('front47').click();true")
  try await until("!lab47.loading && document.querySelector('.download47:enabled') && $('ideaList').innerText.includes('Journal Test') && $('ideaList').innerText.includes('IF 4.2') && $('ideaList').innerText.includes('模拟译文')")
  try await capture("front");frames.removeValue(forKey:"front")
  _=try await js("document.querySelector('.download47').click();true")
  try await until("calls44.length===1 && calls44[0].key==='PMC247' && calls44[0].kind==='oa'")
  _=try await js("calls44.length=0;connected47=false;connection47(false);true")
  try await until("!!document.querySelector('.download47:disabled')")
  _=try await js("$('ideaBack').click();$('idea').value='';true")

  try await until("!$('online44').disabled && $('online44').getAttribute('aria-checked')==='false' && $('inspire').contains($('deskChat'))")
  _=try await js("$('online44').click()")
  try await until("$('online44').getAttribute('aria-checked')==='true'")
  _=try await js("$('online44').click()")
  try await until("$('online44').getAttribute('aria-checked')==='false'")
  _=try await js("window.origTab59=tab;window.prior59=()=>['deskName','brand53','filter','list'].map(id=>!!$(id).offsetWidth).join();window.homeLayout59=prior59();$('models45').click();true")
  try await until("tab==='modes' && $('back59').offsetWidth>0 && ['list','deskName','deskFind','deskTools','paperTabs','deskSummary','split41','shelf','scanLine'].every(id=>!$(id).getClientRects().length)")
  try await until("document.querySelectorAll('[data-apply59]').length===4 && $('presets58').innerText.includes('北京') && $('presets58').innerText.includes('模型标准 API') && document.querySelectorAll('.when59').length===4")
  _=try await js("document.querySelectorAll('[data-apply59]').forEach(b=>b.click());true")
  try await until("applied59.length===4 && applied59.map(x=>x[0]).join()==='ali,deep,deep,glm' && applied59.every(x=>x[1]==='apply59,provider')")
  _=try await js("$('back59').click();true")
  try await until("tab===origTab59 && !document.body.classList.contains('modeScreen59') && prior59()===homeLayout59 && $('netCanvas').offsetWidth>0 && !$('settingsNav59')")
  _=try await js("$('models45').click();$('choice').value='auto';$('choice').oninput();true")
  try await until("$('localAdvice59').innerText.includes('9B 已安装')")
  _=try await js("document.querySelector('[data-section59=localModelsBox57]').click();true")
  try await until("$('localModelsBox57').open && $('localModels57').innerText.includes('离线') && !$('list').offsetWidth")
  try await capture("models59");frames.removeValue(forKey:"models59")
  _=try await js("$('localModelsBox57').open=false;document.querySelector('[data-section59=cloud59]').click();true")
  print("PASS 59 dedicated settings, return navigation, application links without secrets, installed 9B advice")
  try await until("$('route45').textContent.includes('9B') && !$('apply').disabled")
  _=try await js("""
    window.before58=config;
    window.fill58=(i,v)=>{const el=document.querySelectorAll('[data-key58]')[i];el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
    fill58(0,'synthetic-a');fill58(1,'synthetic-b');fill58(2,'deny');$('saveAll58').click();true
  """)
  try await until("!working && config.profiles57?.length===2 && config.policy==='local' && !window.probed58 && $('batchStatus58').innerText.includes('2 项') && $('presets58').innerText.includes('模拟钥匙串拒绝')")
  try await until("!JSON.stringify(config).includes('synthetic-') && [...document.querySelectorAll('[data-key58]')].every(e=>e.type==='password'&&!e.value)")
  _=try await js("fill58(2,'synthetic-c');fill58(3,'synthetic-d');$('saveAll58').click();true")
  try await until("!working && config.profiles57?.length===4 && new Set(config.profiles57.map(p=>p.id)).size===4 && !config.profiles57.some(p=>p.autoApprove) && config.profiles57[1].address===config.profiles57[2].address")
  _=try await js("document.querySelectorAll('[data-probe58]')[0].click();true")
  try await until("!working && document.querySelectorAll('[data-status58]')[0].innerText.includes('通过')")
  _=try await js("document.querySelectorAll('[data-probe58]')[1].click();true")
  try await until("!working && probed58.join()==='test0,test1' && document.querySelectorAll('[data-status58]')[1].innerText.includes('401') && document.querySelectorAll('[data-outcome58]')[0].innerText.includes('通过')")
  _=try await js("$('presetBox58').scrollIntoView({block:'center'});true")
  try await capture("presets58");frames.removeValue(forKey:"presets58")
  _=try await js("fill58(0,'synthetic-change');true")
  try await until("!document.querySelector('[data-probe58]').disabled && !document.querySelector('[data-status58]').innerText.includes('通过')")
  _=try await js("$('saveAll58').click();true")
  try await until("!working && config.profiles57.length===4 && config.profiles57[0].id==='test0' && config.strategy==='local'")
  _=try await js("$('usePresets58').click();true")
  try await until("!$('apply').disabled && $('policy').value==='cloud' && $('strategy45').value==='smart' && config.policy==='local' && !$('mcp').checked")
  _=try await js("""
    window.saved59=config;
    config={...config,strategy:'smart',policy:'cloud',autoAuthorize57:true,authorizedTasks57:['analysis','vision'],
      profiles57:config.profiles57.map(p=>({...p,autoApprove:true})),
      routeSummary59:{chat:{kind:'local',ids:[]},translation:{kind:'local',ids:[]},analysis:{kind:'auto',ids:['test0','test2']},vision:{kind:'auto',ids:['test0','test3']}}};
    modePanel();document.querySelector('[data-section59=routingCard57]').click();true
  """)
  try await until("$('routeList59').innerText.includes('备用 1 · DeepSeek Pro') && $('routeList59').innerText.includes('备用 1 · 智谱') && $('routeList59').innerText.includes('本机模型') && !$('list').offsetWidth")
  try await capture("routes59");frames.removeValue(forKey:"routes59")
  _=try await js("config=saved59;modePanel();true")
  _=try await js("config=before58;modePanel();$('choice').value='auto';$('choice').oninput();true")
  print("PASS 58 simultaneous presets, partial errors, no implicit sends, inline verification, isolated replacements, no leaked input")
  _=try await js("$('choice').value='q9';$('choice').oninput();true")
  try await until("!$('removeCompact').hidden && $('download').hidden")
  _=try await js("$('fill46').click();true")
  try await until("$('policy').value==='cloud' && $('remoteModel').value==='qwen3.7-plus' && !$('apply').disabled && config.policy==='local' && !$('mcp').checked")
  try await until("!$('vault55').hidden && $('saveKey55').type==='password'")
  _=try await js("$('saveKey55').scrollIntoView({block:'center'});true")
  _=try await js("$('guideAPI56').click();$('apply56').scrollIntoView({block:'center'});true")
  try await until("!$('apply56').hidden && $('guideStep56').innerText.includes('北京')")
  try await until("document.querySelector('#deskTop > .row:first-child .tip56').offsetWidth>0")
  try await capture("guide56");frames.removeValue(forKey:"guide56")
  _=try await js("$('guideAPI56').click();$('probe56').click();true")
  try await until("!window.attempt56 && $('verified56').innerText.includes('密钥')")
  _=try await js("$('saveKey55').value='deny';$('probe56').click();true")
  try await until("$('verified56').innerText.includes('401')")
  _=try await js("$('saveKey55').value='synthetic';$('probe56').click();true")
  try await until("$('verified56').innerText.includes('通过') && config.policy==='local' && Object.keys(attempt56).sort().join()==='address,policy,remoteModel,testKey56'")
  _=try await js("$('saveKey55').value='';$('saveKey55').oninput();$('saveKey55').scrollIntoView({block:'center'});true")
  try await until("!$('verified56').innerText.includes('通过')")
  print("PASS API instructions, missing key, denied, successful mock probe, result invalidation, no implicit save")
  try await capture("key55");frames.removeValue(forKey:"key55")
  _=try await js("$('saveKey55').value='synthetic';$('address').value='http://127.0.0.1:8888/v1/chat/completions';$('address').oninput();true")
  try await until("$('vault55').hidden && !$('saveKey55').value")
  _=try await js("$('fill46').click();true")
  try await capture("api");frames.removeValue(forKey:"api")
  _=try await js("for(const [i,v] of providers46.entries()){$('provider46').value=String(i);$('provider46').onchange();$('fill46').click();if($('address').value!==v[1]||$('remoteModel').value!==v[2])errors.push('provider mismatch')} $('policy').value='local';$('strategy45').value='local';$('policy').oninput();true")
  try await capture("models");frames.removeValue(forKey:"models")
  _=try await js("$('strategy45').value='smart';$('strategy45').oninput();true")
  try await until("$('apply').disabled && !$('choice').disabled")
  _=try await js("$('policy').value='lan';$('address').value='http://127.0.0.1:12345/v1/chat/completions';$('remoteModel').value='demo';$('policy').oninput();true")
  try await until("!$('apply').disabled && $('route45').textContent.includes('逐次确认')")
  _=try await js("$('choice').value='off';$('strategy45').value='api';$('strategy45').oninput();$('apply').click();true")
  try await until("!working && config.strategy==='api' && $('choice').disabled && readingLocal.enabled()")
  _=try await js("$('localOnly').click();true")
  try await until("!working && config.strategy==='local' && config.policy==='local' && !readingLocal.enabled()")
  _=try await js("$('homeGraph').click();document.querySelector('[data-mode=groups]').click();true")
  _=try await js("config.choice='q4';$('idea').value='训练';$('idea').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));true")
  try await until("!oneDesk.sending && $('reply44').innerText.includes('缺少可核对')")
  _=try await js("$('reply44').querySelector('.question47 button').click();$('idea').value='康复方案';$('idea').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));true")
  try await until("!oneDesk.sending && $('reply44').innerText.includes('模拟本机回答') && $('reply44').querySelector('button')")
  _=try await js("$('idea').value='如何设计？';$('answer44').click();true")
  try await until("!oneDesk.sending && lab47.turns.length===2 && $('reply44').innerText.includes('之前的讨论')")
  try await capture("answer");frames.removeValue(forKey:"answer")
  _=try await js("config.choice='off';$('ideaBack').click();$('idea').value='';$('download44').click()")
  try await until("$('deskDialog').open && !!$('identifier44')")
  _=try await js("$('identifier44').value='https://doi.org/10.1234/abc';$('formats44').firstChild.click()")
  try await until("calls44.length===1 && calls44[0].key==='10.1234/abc' && calls44[0].kind==='oa' && !online44 && !$('identifier44').disabled")
  _=try await js("$('deskClose').click()")
  _=try await js("$('download44').click();$('identifier44').value='10.1234/Ab:C';$('site46hub').value='https://user'+'@demo.example/';$('saveSites46').click();true")
  try await until("$('deskErr').textContent.includes('无效') && !mockSettings.sources46 && calls44.length===1")
  _=try await js("$('site46hub').value='https://articles.example';$('site46institution').value='https://lib.example/resolve?id={doi}';$('site46institution').oninput();$('saveSites46').click();true")
  try await until("mockSettings.sources46?.hub==='https://articles.example/{doi}' && $('preview46').textContent.endsWith('10.1234%2FAb%3AC') && calls44.length===1")
  try await capture("sources");frames.removeValue(forKey:"sources")
  _=try await js("$('deskClose').click();$('download44').click();$('identifier44').value='10.1234/abc';$('site46institution').parentElement.lastChild.click();true")
  try await until("calls44.length===2 && calls44[1].kind==='direct' && calls44[1].site==='https://lib.example/resolve?id={doi}' && !online44")
  _=try await js("$('deskClose').click();document.querySelector('[data-lens=doi]').click()")
  try await until("$('netStats').textContent.endsWith(' 0 条关联') && $('netStats').textContent.startsWith('24 ')")
  _=try await js("document.querySelector('[data-lens=topic]').click()")
  try await until("!$('netStats').textContent.endsWith(' 0 条关联')")
  _=try await js("document.querySelector('[data-lens=all]').click();$('hidden41').click()")
  try await until("$('deskDialog').open && Array.from($('kind41').options,o=>o.value).join()==='待确认,非文献,已排除,仅全文库'")
  _=try await js("$('kind41').value='非文献';$('kind41').onchange();true")
  try await until("$('rows41').innerText.includes('会议纪要')")
  _=try await js("$('deskClose').click()")
  _=try await js("$('rememberDesk').click()")
  try await until("$('deskDialog').open")
  try await until("$('deskBody').innerText.includes('附件目录 · 已纳入') && $('deskBody').innerText.includes('示例论文') && $('deskBody').innerText.includes('示例排除') && document.querySelector('[data-key=restore]') && document.querySelector('[data-key=remove]') && $('deskBody').innerText.includes('手动添加的目录 · 1')")
  try await capture("folders","open:$('deskDialog').open,add:!!document.querySelector('[data-key=add]'),exclude:!!document.querySelector('[data-key=exclude]')")
  _=try await js("$('deskClose').click();$('homeRead').click()")
  try await until("$('list').offsetWidth>0 && $('deskName').offsetWidth>0")
  _=try await js("window.readLayout59=prior59();$('models45').click();true")
  try await until("!$('list').offsetWidth && !$('deskName').offsetWidth && !$('filter').offsetWidth && !$('scanLine').offsetWidth && $('back59').offsetWidth>0")
  _=try await js("$('back59').click();true")
  try await until("prior59()===readLayout59 && $('list').offsetWidth>0 && $('deskName').offsetWidth>0")
  try await until("$('split41').offsetWidth>0 && !!document.querySelector('.entry button')")
  _=try await js("window.beforeWidth=$('split41').offsetLeft;$('split41').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));document.querySelector('.entry button').click()")
  try await until("tab==='read' && document.querySelectorAll('.evidenceRow').length && $('parts')?.innerText.includes('26') && !!mockSettings.layout41")
  try await until("$('points39').firstElementChild.dataset.label==='主要结果' && !$('points39').innerText.includes('示例尾注')")
  _=try await js("$('order43').value='source';$('order43').onchange();true")
  try await until("$('points39').firstElementChild.dataset.label==='研究目的'")
  _=try await js("$('order43').value='findings';$('order43').onchange();true")
  try await until("Object.values(mockSettings).some(r=>r?.read47)")
  _=try await js("route47('history');true")
  try await until("$('archive47').querySelector('button')")
  _=try await js("$('deskClose').click();document.querySelector('#parts .line button.tiny').click();true")
  try await until("Object.values(mockSettings).some(r=>r?.corpus47?.length===1)")
  _=try await js("route47('corpus');true")
  try await until("$('archive47').innerText.includes('26')")
  _=try await js("$('archive47')?.querySelector('section button:last-child').click();true")
  try await until("!$('archive47').querySelector('section')")
  _=try await js("$('deskClose').click();true")
  try await capture("read","evidence:document.querySelectorAll('.evidenceRow').length,affiliation:$('parts').innerText.includes('某某大学'),resized:mockSettings.layout41.width===beforeWidth+16 && $('split41').offsetLeft>beforeWidth")
  _=try await js("$('checkAll').click();document.querySelector('.entry input').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:120,clientY:270}));true")
  try await until("$('deskMenu').innerText.includes('下载全文')")
  try await capture("menu","batchExclude:$('deskMenu').innerText.includes('排除勾选的 24 篇')")
  _=try await js("Array.from($('deskMenu').children).find(b=>b.textContent.startsWith('排除勾选')).click()")
  try await until("$('deskDialog').open && $('deskButtons').firstChild")
  _=try await js("$('deskButtons').firstChild.click()")
  try await until("desk.all.length===0")
  try await capture("excluded",picture:false)
  _=try await js("oneDesk.reviewHidden('已排除');$('rows41').querySelector('button').click()")
  try await until("desk.all.length===1")
  try await capture("restored",picture:false)
  try JSONSerialization.data(withJSONObject:frames,options:[.sortedKeys,.prettyPrinted]).write(to:root.appendingPathComponent("frames.json"))
  withExtendedLifetime(w){}
 }
}
