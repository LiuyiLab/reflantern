// No fetch, API credentials or text in the settings store. Every send is confirmed by native UI.
let config={policy:'local',links:[],idle:5,choice:'auto',name:'当前库'},directory=null,centerId='',pageNo=0,graphFilter='all';
let initial='__INITIAL_TAB__';
const related=(a,b)=>a&&b&&config.links?.some(pair=>pair.includes(a.id)&&pair.includes(b.id));
async function persistPair(a,b){
 const add=!related(a,b);
 const links=await nativeRequest('pair',{a:a.id,b:b.id,add});
 if(!Array.isArray(links))throw Error('未保存，请重试');
 config.links=links;
 msg(add?'双链已保存在本机，两个方向均可浏览。':'已解除手工双链，主题关联可能仍存在。');
}
function scopeTagLabel(){
 const label=config.policy==='local'?'仅本机':config.autoAuthorize57?(config.policy==='lan'?'局域网已授权':'云端已授权'):({cloud:'云端需确认',lan:'局域网需确认'})[config.policy]||'仅本机';
 $('scopeTag').textContent=label;
}
function remoteTask57(c,t){
 const r=c.taskRoutes57?.[t];
 return c.policy!=='local'&&c.strategy!=='local'&&r!=='local'&&(r&&r!=='auto'||c.strategy==='api'||['analysis','vision'].includes(t))
}
function plan45(c){
 const invalid=summary=>({valid:false,remote:false,local:'无',summary});
 if(!['local','smart','api'].includes(c.strategy)||!['local','lan','cloud'].includes(c.policy)||!['auto','q4','q9','off'].includes(c.choice))return invalid('请选择有效配置');
 const remote=c.strategy!=='local';
 const hasMulti=Array.isArray(c.profiles57)&&c.profiles57.some(p=>p.enabled);
 if(remote&&c.policy==='local'&&!hasMulti)return invalid('请在下方选择局域网或云端 API，再填写地址和模型名。');
 if(c.policy!=='local'&&(!c.address?.trim()||!c.remoteModel?.trim())&&!hasMulti)return invalid('请填写接口地址和模型名。');
 if(c.strategy==='smart'&&c.choice==='off')return invalid('智能模式需要本机模型。');
 const local=c.strategy==='api'||c.choice==='off'?'无':c.choice==='auto'?(c.q9?'9B':c.big?'大模型':c.q4?'4B':'待安装'):c[c.choice]?(c.choice==='q9'?'9B':'4B'):'待安装';
 const confirmText=c.autoAuthorize57?'授权范围内自动发送':'逐次确认';
 const summary=c.strategy==='api'?'全部 AI 任务使用 API，'+confirmText+'。本机模型不加载。':
   c.strategy==='smart'?'对话和翻译使用本机（'+local+'），文献分析和图片使用 API，'+confirmText+'。':
   local==='无'?'AI 已关闭，仍可检索、阅读和管理资料。':'AI 任务使用本机模型（'+local+'）。';
 if(remote&&Object.keys(c.taskRoutes57||{}).length)return {valid:true,remote,local,summary:Object.entries(taskLabels57).map(([t,name])=>name+' · '+(remoteTask57(c,t)?(c.autoAuthorize57&&c.authorizedTasks57?.includes(t)?'按授权调用':'API 逐次确认'):'本机')).join('　')};
 return {valid:true,remote,local,summary}
}
const providers46=[
 ['通义千问 · 文献与图表（推荐）','https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions','qwen3.7-plus','阿里云百炼北京地域。适合中英文文献、截图与图表解读。'],
 ['DeepSeek Flash · 日常文字','https://api.deepseek.com/chat/completions','deepseek-flash','日常文字问答、摘要和翻译。公开资料可先用少量文字核对效果。'],
 ['DeepSeek Pro · 多篇对读','https://api.deepseek.com/chat/completions','deepseek-v4-pro','适合文字推理和多篇比较。分析图片请换通义或智谱。'],
 ['智谱 GLM · 图片与扫描件','https://open.bigmodel.cn/api/paas/v4/chat/completions','glm-4.6v','用于论文插图、扫描页和表格识别。数字和单位需核对原件。']
];
const providerDetails57=[
 {name:'通义千问（阿里云百炼）',model:'qwen3.7-plus',vision:true,tasks:['chat','translation','analysis','vision'],
  pros:'原生多模态（支持文字与图表/截图），中文学术表达自然，需按地域选择接入点。',
  cons:'需匹配地域地址（华北 2 北京）；复杂多篇推理建议核对原文。',
  privacy:'数据发往阿里云百炼，请勿发送未脱敏患者隐私；按官方 Token 计费（以百炼控制台最新说明为准），建议设置消费限额。'},
 {name:'DeepSeek Flash',model:'deepseek-flash',vision:false,tasks:['chat','translation','analysis'],
  pros:'响应快、适合日常问答、翻译与单段摘要等高频文字任务。',
  cons:'本应用暂仅启用文字，服务本身支持图片；深度多篇综合弱于 Pro。',
  privacy:'数据发往 DeepSeek 开放平台，请勿发送敏感信息；按官方 Token 计费（以平台最新公告为准），需核对 API 余额。'},
 {name:'DeepSeek Pro',model:'deepseek-v4-pro',vision:false,tasks:['analysis','chat'],
  pros:'长文推理、研究方法拆解与多篇文献对比能力较强。',
  cons:'仅支持文字，不支持图片（图像任务需另配视觉模型）；响应耗时偏长。',
  privacy:'数据发往 DeepSeek 开放平台；按官方 Token 计费（以官网最新标准为准），长文多轮消耗较高，建议设月度限额。'},
 {name:'智谱 GLM 视觉',model:'glm-4.6v',vision:true,tasks:['vision','analysis'],
  pros:'擅长论文插图、扫描页、表格识别与多模态解读。',
  cons:'细小数字、小数点与单位需人工核对原件；纯长文推理非首选。',
  privacy:'数据发往智谱开放平台，须使用「模型标准 API」密钥（编程套餐密钥不通用）；按官方标准计费（以智谱控制台为准）。'},
 {name:'局域网 / 自定义接口',model:'custom',vision:false,tasks:['chat','translation','analysis'],
  pros:'无外部转发的自建服务可在内网处理，可控性高；支持标准 OpenAI 兼容 HTTPS 接口。',
  cons:'明文 HTTP 禁止携带密钥；能力与稳定性取决于所部署模型。',
  privacy:'确认内网服务无外部转发；云端自定义接口仅限 HTTPS，隐私与计费以对应服务商条款为准。'}
];
const taskLabels57={chat:'对话',translation:'翻译',analysis:'文献分析',vision:'图像任务'};
let modelPoll57=null;
function stopModelPoll57(){if(modelPoll57){clearInterval(modelPoll57);modelPoll57=null}}
function normalizeEndpoint60(input,fallback=''){
 const s=String(input||'').trim().replace(/\/+$/,'');
 if(!s)return fallback;
 if(/\/v1$/i.test(s))return s+'/chat/completions';
 return s
}
function presets58(profiles){
 return providers46.map(([label,address,model],i)=>{
   const details=providerDetails57[i];
   const matches=profiles.filter(p=>p.policy==='cloud'&&p.model===model&&(p.address===address||(i===0&&/\.maas\.aliyuncs\.com\/compatible-mode\/v1\/chat\/completions$/i.test(p.address))));
   const current=matches.length===1?matches[0]:null;
   return {name:label.split(' · ')[0],address,model,policy:'cloud',enabled:true,
     priority:(i+1)*10,tasks:details.tasks,vision:details.vision,current,multiple:matches.length>1,allowBase60:i===0}
 })
}
function profileValues58(row,i=-1){
 const p=row.current||row;
 const baseInput=i>=0&&typeof document!=='undefined'?document.querySelector('[data-base58="'+i+'"]')?.value:'';
 const address=row.allowBase60&&baseInput&&baseInput.trim()?normalizeEndpoint60(baseInput,row.address):p.address;
 return {profileId:p.id||'',name:p.name,policy:p.policy,address,model:p.model,
   enabled:p.enabled,priority:p.priority,tasks:p.tasks,vision:p.vision}
}
function keyLabel58(p){
 return p?.keyState58==='locked'?'待授权读取或迁移':p?.savedKey?'密钥已保存':'未保存密钥'
}
function checkLabel58(p){
 if(!p||!p.probeTime58||!['passed','failed'].includes(p.probe58))return '尚未验证';
 return (p.probe58==='passed'?'✓ 上次文字验证通过':'上次验证失败')+' · '+new Date(p.probeTime58*1000).toLocaleString('zh-CN',{hour12:false})
}
const channels59={
 ali:['阿里云百炼','选择华北 2（北京）创建 API Key。旧 sk- 密钥留空 Base URL 即可；新建 sk-ws- 密钥请粘贴控制台「按量付费 Base URL」（自动补全 /chat/completions）。'],
 deep:['DeepSeek 开放平台','在 API keys 页面创建密钥。Flash 和 Pro 由同一平台申请，按需分别填写。'],
 glm:['智谱开放平台','在个人中心的 API Keys 中创建「模型标准 API」密钥。编程套餐密钥不通用。']
};
function channel59(row){
 const host=new URL(row.address).hostname;
 const key=({'dashscope.aliyuncs.com':'ali','api.deepseek.com':'deep','open.bigmodel.cn':'glm'})[host];
 if(!channels59[key])return '';
 const [name,steps]=channels59[key];
 return '<div class="apply59"><div class="row split"><strong>'+esc(name)+'</strong><button type="button" data-apply59="'+key+'" aria-label="'+esc(row.name)+' 申请密钥">申请密钥 ↗</button></div><small>'+esc(steps)+'</small></div>'
}
const advice59={
 q4:'只需要轻量离线问答、短文翻译，或希望少占内存时选 4B。已有 9B 通常可以跳过。',
 q9:'常在本机翻译、整理摘要或处理不便外发的文字，优先选 9B。只用在线 API 可跳过。',
 qwen:'需要离线看论文图表、截图或扫描页时选 27B。已有 30B 或可用视觉 API，通常可以跳过。',
 muse:'需要在本机精读复杂图文、对比多篇论文时考虑 30B。日常文字任务用 9B 即可，不必同时下载两款大模型。'
};
function downloadAdvice59(models,choice,strategy){
 const ready=models.filter(m=>m.installed&&m.canRun!==false);
 const nine=ready.some(m=>m.id==='q9');
 if(strategy==='api')return '全部任务都走 API 时无需下载。若把某项任务单独设为仅本机，仍需安装对应模型。';
 if(choice==='off')return '已关闭本地模型。整理文献、检索、阅读和查看图谱均不需要下载。';
 if(choice==='q4'||choice==='q9'){
   const label=choice==='q9'?'9B':'4B';
   if(ready.some(m=>m.id===choice))return label+' 已安装，本机文字任务无需再下载。固定选择文字模型时不能在本机读图。';
   if(nine)return '9B 已安装。切回自动即可处理本机文字，无需另装 4B。';
   return '固定选择了 '+label+'。要在本机使用它，请先检查内存和可用空间，再安装或修复该模型。'
 }
 if(nine)return '9B 已安装。日常离线问答和翻译无需再下载。需要本机识图时，再考虑 27B 或 30B。';
 if(ready.length)return '已安装可用的本机模型，无需重复下载。若要离线读图，请确认有一款支持图像的模型。';
 return '只管理文献无需下载。要在本机问答、翻译，先按内存选 9B 或 4B；离线识图再选一款图文模型。'
}
function routeRows59(c,profiles){
 return Object.entries(taskLabels57).map(([task,label])=>{
   const r=c.routeSummary59?.[task];
   if(!r)return '';
   const picks=r.ids.map(id=>profiles.find(p=>p.id===id)).filter(Boolean);
   const canUse=p=>p.keyState58!=='locked'&&(p.policy!=='cloud'||p.savedKey);
   const ready=picks.filter(canUse);
   const reason={local:'使用本机模型',off:'模型已关闭',private:'私密保护已拦截外发',privateLocal:'私密保护 · 仅本机',missing:'没有能力匹配的接口',invalid:'请检查使用方式和连接设置'};
   let body=esc(reason[r.kind]||'');
   if(r.kind==='auto'){
     body=ready.length?ready.map((p,i)=>'<span>'+(i?'备用 '+i+' · ':'首选 · ')+esc(p.name)+'</span>').join('<span aria-hidden="true"> → </span>'):'暂无可自动调用的接口';
     if(ready.length===1)body+=' · 无备用';
     if(ready.length<picks.length)body+='<small>请检查密钥或授权 · '+picks.filter(p=>!canUse(p)).map(p=>esc(p.name)).join('、')+'</small>'
   }else if(r.kind==='confirm'&&picks.length)body=esc(picks[0].name)+' · 每次确认，不自动切换';
   return '<div><strong>'+esc(label)+'</strong><span>'+body+'</span></div>'
 }).join('')
}
let previous59=null;
function openSettings59(){
 if(tab==='modes'||working)return;
 previous59={tab,scroll:$('work').scrollTop,list:$('list').scrollTop};
 tab='modes';render()
}
function settingsNav59(){
 if($('settingsNav59'))return;
 document.body.classList.add('modeScreen59');
 const nav=document.createElement('nav');nav.id='settingsNav59';nav.setAttribute('aria-label','模型与 API 导航');
 nav.innerHTML='<button id="back59">‹ 返回</button><strong>模型与 API</strong><button data-section59="modeStart59">使用方式</button><button data-section59="cloud59">API 配置</button><button data-section59="routingCard57">自动切换</button><button data-section59="localModelsBox57">本地模型</button>';
 if($('deskTop'))$('deskTop').firstElementChild.prepend(nav);
 else $('work').before(nav);
 nav.onclick=e=>{
   if(working)return;
   const dest=e.target.dataset.section59;
   if(dest){
     if(dest==='localModelsBox57')$(dest).open=true;
     $(dest).scrollIntoView({block:'start'});
     for(const b of nav.querySelectorAll('[data-section59]'))b.classList.toggle('on',b===e.target)
   }
   if(e.target.id==='back59'){
     const prior=previous59;previous59=null;
     tab=prior?.tab||'overview';render();$('work').scrollTop=prior?.scroll||0;$('list').scrollTop=prior?.list||0
   }
 };
 msg('')
}
function renderPresets58(rows){
 return rows.map((row,i)=>{
   const p=row.current,values=profileValues58(row);
   const hostLabel=(()=>{try{return new URL(values.address).hostname}catch{return row.address}})();
   const customBase=row.allowBase60&&p&&p.address!==row.address?p.address.replace(/\/chat\/completions$/,''):'';
   return '<section class="preset58" data-preset58="'+i+'">'+
    '<div class="row split"><strong>'+esc(row.name)+'</strong><span class="badge57">'+esc(row.model)+'</span></div>'+
    '<small>'+esc(hostLabel)+' · 优先级 '+values.priority+'</small><small>'+esc(values.tasks.map(t=>taskLabels57[t]).join(' / '))+'</small>'+
    (row.multiple?'<small>同模型有多个账号，请在下方配置列表中分别编辑。</small>':
    (row.allowBase60?'<label style="font-size:12px;margin:4px 0 0">按量付费 Base URL<input type="url" data-base58="'+i+'" value="'+esc(customBase)+'" autocomplete="off" spellcheck="false" maxlength="400" aria-label="阿里云百炼按量付费 Base URL" placeholder="粘贴控制台按量付费 Base URL（sk-ws- 新密钥必填，留空用默认地址）"></label>':'')+
    '<div class="row"><input type="password" class="grow" data-key58="'+i+'" autocomplete="off" spellcheck="false" autocapitalize="off" maxlength="1024" aria-label="'+esc(row.name)+' API 密钥" placeholder="'+(p?.savedKey?'留空保留，输入可更换':'粘贴 API 密钥')+'">'+
    '<button type="button" data-probe58="'+i+'" class="'+(p?.probe58==='passed'?'btnPass60':p?.probe58==='failed'?'btnFail60':'')+'" '+(p?.savedKey?'':'disabled')+'>'+(p?.probe58==='passed'?'✓ 已通过':'验证')+'</button></div>'+
    '<small class="keyInfo58">'+esc(p?p.name+' · '+keyLabel58(p):'未配置')+(p&&!p.enabled?' · 已停用':'')+'</small>'+
    '<small role="status" data-status58="'+i+'" class="result58 '+(p?.probe58==='passed'?'good58':p?.probe58==='failed'?'bad58':'')+'">'+esc(checkLabel58(p))+'</small>')+channel59(row)+'</section>'
 }).join('')
}
function paint58(el,text,type=''){
 if(!el)return;
 el.textContent=text;el.className='result58 '+type
}
function modePanel(){
 if(typeof windowsModes84==='function')return windowsModes84();
 settingsNav59();
 const localOpen59=$('localModelsBox57')?.open||false;
 stopModelPoll57();
 scopeTagLabel();
 const c=config;
 const defaultModels57=[
   {id:'q4',label:'Qwen3.5-4B',sizeText:'2.7 GB',minRamGB:8,vision:false,tasks:['chat','translation'],purpose:'轻量纯文本模型（2.74 GB）。适合快速翻译、日常问答与低内存设备，不支持图片。',status:c.q4?'installed':'missing',installed:!!c.q4,corrupted:false,partial:false,active:false,downloading:false,issue:'',enoughSpace:true,canRun:true,managedFiles:c.q4?['Qwen3.5-4B-Q4_K_M.gguf']:[]},
   {id:'q9',label:'Qwen3.5-9B',sizeText:'5.7 GB',minRamGB:12,vision:false,tasks:['chat','translation','analysis'],purpose:'均衡纯文本模型（5.68 GB）。适合常规文献摘要、翻译与日常对话，不支持图片。',status:c.q9?'installed':'missing',installed:!!c.q9,corrupted:false,partial:false,active:false,downloading:false,issue:'',enoughSpace:true,canRun:true,managedFiles:c.q9?['Qwen3.5-9B-Q4_K_M.gguf']:[]},
   {id:'qwen',label:'Qwen3.5-27B',sizeText:'17.7 GB',minRamGB:20,vision:true,tasks:['chat','translation','analysis','vision'],purpose:'大参数图文模型（17.7 GB，需 20 GB+ 内存）。适合通用文本分析与图表解读。',status:c.qwen?'installed':'missing',installed:!!c.qwen,corrupted:false,partial:false,active:false,downloading:false,issue:'',enoughSpace:true,canRun:true,managedFiles:[]},
   {id:'muse',label:'Muse Glimmer 30B',sizeText:'17.4 GB',minRamGB:20,vision:true,tasks:['chat','translation','analysis','vision'],purpose:'精读图文旗舰模型（17.4–19.2 GB，需 20 GB+ 内存）。适合深度文献精读、多篇对读与扫描件图表分析。',status:c.muse?'installed':'missing',installed:!!c.muse,corrupted:false,partial:false,active:false,downloading:false,issue:'',enoughSpace:true,canRun:true,managedFiles:[]}
 ];
 const modelsList=Array.isArray(c.models57)&&c.models57.length?c.models57:defaultModels57;
 let dl=c.download57||{active:false,modelId:'',percent:0,rate:'',status:'',error:'',canRetry:false};
 const profiles=Array.isArray(c.profiles57)?c.profiles57:[];
 const rows58=presets58(profiles);
 const taskRoutes=c.taskRoutes57||{};
 const authTasks=[]; // A bulk replacement always starts with a fresh selection.
 const statusBadge=m=>{
   if(m.downloading)return '<span class="badge57">下载中 '+(dl.percent||0)+'%</span>';
   if(m.active)return '<span class="badge57 ok57">运行中</span>';
   if(m.status==='installed')return '<span class="badge57 ok57">已安装 · 启动时核验摘要</span>';
   if(m.status==='corrupted')return '<span class="badge57 err57">文件异常</span>';
   if(m.status==='partial')return '<span class="badge57 warn57">未完成</span>';
   return '<span class="badge57">待安装</span>';
 };
 const renderModelsHTML=list=>list.map(m=>`<div class="mCard57" data-model-card="${esc(m.id)}">
   <div class="row split"><strong>${esc(m.label)}</strong>${statusBadge(m)}</div>
   <div class="row"><small>${esc(m.sizeText)} · 需 ${m.minRamGB} GB+ 内存 · ${m.vision?'支持图文':'仅文字'}</small></div>
   <div class="when59">${esc(advice59[m.id]||m.purpose)}</div>
   ${m.installed?'<small>已安装，无需重复下载。</small>':m.canRun===false?'<small class="warn">此机内存低于建议要求，建议先选更小的模型。</small>':''}
   <small>${esc(m.purpose)}</small>
   <small>适合任务：${(m.tasks||[]).map(t=>taskLabels57[t]||t).join('、')}</small>
   ${m.issue?'<small class="warn">'+esc(m.issue)+'</small>':''}
   ${m.downloading?'<div class="prog57"><i style="width:'+(dl.percent||0)+'%"></i></div><small>'+esc(dl.status)+' '+esc(dl.rate||'')+'</small>':''}
   <div class="row">
     ${m.downloading?'<button class="tiny" data-m-act="cancel" data-m-id="'+esc(m.id)+'">取消下载</button>':
       m.installed?'<button class="tiny" data-m-act="verify" data-m-id="'+esc(m.id)+'">校验完整性</button><button class="tiny" data-m-act="remove" data-m-id="'+esc(m.id)+'">移除权重…</button>':
       '<button class="tiny primary" data-m-act="download" data-m-id="'+esc(m.id)+'"'+(dl.active||!m.enoughSpace?' disabled':'')+'>联网下载</button><button class="tiny" data-m-act="offline" data-m-id="'+esc(m.id)+'"'+(dl.active?' disabled':'')+'>文件夹安装</button>'+(m.partial||m.corrupted?'<button class="tiny" data-m-act="remove" data-m-id="'+esc(m.id)+'">清理残留…</button>':'')}
   </div>
 </div>`).join('');
 const renderProfilesHTML=list=>list.length?list.map(p=>{
   const u=p.usage77||{};
   const balBadge=u.balanceText?'<span class="badge57 ok57">余额 '+esc(u.balanceText)+'</span>':'';
   const tokSummary=u.totalTokens?('本机累计 '+fmtTokens77(u.totalTokens)+' tokens（'+u.calls+' 次）'):'本机尚无调用统计';
   return `<div class="pCard57${p.enabled?'':' off57'}" data-profile-id="${esc(p.id)}">
   <div class="row split"><strong>${esc(p.name)}</strong><div class="row">${balBadge}<span class="badge57">优先级 ${p.priority}</span><span class="badge57 ${p.enabled?'ok57':'warn57'}">${p.enabled?'已启用':'已停用'}</span>${p.autoApprove&&c.autoAuthorize57?'<span class="badge57 ok57">已授权 '+esc((p.granted83||[]).map(t=>taskLabels57[t]).join('、'))+'</span>':'<span class="badge57">逐次确认</span>'}</div></div>
   <small>${p.policy==='lan'?'局域网':'HTTPS 云端'} · 模型：${esc(p.model)} · ${p.vision?'支持图文':'仅文字'} · 密钥：${p.policy==='lan'&&!p.address.startsWith('https://')?'HTTP 禁用':(keyLabel58(p))}</small>
   <small>${esc(p.address)}</small>
   <small class="result58 ${p.probe58==='passed'?'good58':p.probe58==='failed'?'bad58':''}" data-outcome58 role="status">${esc(checkLabel58(p))}</small>
   <small>适用任务：${(p.tasks||[]).map(t=>taskLabels57[t]||t).join('、')||'未勾选'} · ${esc(tokSummary)}</small>
   <div class="row">
     <button class="tiny" data-p-act="edit" data-p-id="${esc(p.id)}">编辑</button>
     <button class="tiny" data-p-act="verify" data-p-id="${esc(p.id)}">验证</button>
     ${u.balanceSupported&&p.savedKey&&p.enabled&&c.policy==='cloud'&&c.strategy!=='local'&&c.modelShare48&&c.public48?'<button class="tiny" data-p-act="balance" data-p-id="'+esc(p.id)+'">刷新余量</button>':''}
     ${!u.balanceSupported&&u.billingURL?'<a class="tiny" href="'+esc(u.billingURL)+'" target="_blank" rel="noopener noreferrer" style="text-decoration:none">官网账单 ↗</a>':''}
     ${p.savedKey||p.keyState58==='locked'?'<button class="tiny" data-p-act="unlock" data-p-id="'+esc(p.id)+'">授权读取</button>':''}
     ${p.savedKey?'<button class="tiny" data-p-act="forget" data-p-id="'+esc(p.id)+'">移除密钥</button>':''}
     <button class="tiny" data-p-act="delete" data-p-id="${esc(p.id)}">删除</button>
   </div>
 </div>`}).join(''):'<small>尚未添加独立 API 配置。可在下方选择推荐服务或填写自定义接口，点「保存为独立配置」加入列表。</small>';
 $('work').innerHTML=`<section class="card settings" id="modeStart59"><div class="row split"><span class="tag">当前知识库 · <span data-library-name>${esc(c.name)}</span></span><small>${c.modelShare48===false?'私密资料保护中（已拦截外部 API）':'新库默认仅本机'}</small></div>
 <h2>使用方式</h2>
 <label><select id="strategy45" aria-label="使用方式"><option value="local">本机优先 · AI 不自动联网</option><option value="smart">智能选择 · 本机 + API</option><option value="api">API 优先 · 无需本机模型</option></select></label>
 <p role="status" id="route45"></p>
 ${c.lastService57?'<small id="lastService57">最近调用服务：<strong>'+esc(c.lastService57)+'</strong></small>':''}
 <div class="row"><label class="grow">本机默认模型<select id="choice"><option value="off">无模型 · 仅整理和检索</option><option value="auto">自动 · 优先 9B</option><option value="q4">Qwen3.5-4B　2.74 GB　${c.q4?'已安装':'待安装'}</option><option value="q9">Qwen3.5-9B　5.68 GB　${c.q9?'已安装':'待安装'}</option></select></label>
 <label>空闲释放<select id="idle">${[1,5,15,30].map(n=>'<option value="'+n+'">'+n+' 分钟</option>').join('')}</select></label></div>
 <div class="row"><small class="grow" id="modelState">${esc(c.state)}</small><button id="release">立即释放模型</button></div>
 <div id="compact" hidden><p>4B 和 9B 仅支持文字。图片分析可选支持视觉的本地大模型（27B/30B）或视觉 API。</p>
 <div class="row"><button id="offline">从文件夹安装</button><button id="download">联网下载所选小模型</button><button id="removeCompact" hidden>卸载所选权重…</button></div></div>
 <div id="localAdvice59" role="status"></div>
 <details id="localModelsBox57"${localOpen59?' open':''}><summary>本地模型 · 什么时候需要下载？</summary>
 <p>检索、阅读、图谱和整理文献无需下载。离线文字任务选一款即可。仅在需要本机看图、扫描件时考虑大模型，并将本机默认模型设为「自动」。</p>
 <div class="row" style="margin:6px 0 8px;padding:7px 10px;background:var(--wash);border-radius:8px;gap:8px;flex-wrap:wrap"><small class="grow" id="modelDirLabel67">模型存放目录：<strong>${esc(c.modelDir67||'~/Models')}</strong></small><button type="button" class="tiny" id="chooseModelDir67">选择存放文件夹…</button>${c.modelDirCustom67?'<button type="button" class="tiny" id="resetModelDir67">恢复默认</button>':''}</div>
 <div id="dlBar57"${dl.active||dl.canRetry||dl.status?'':' hidden'}><small id="dlStatus57">${esc(dl.status||dl.error||'')}</small> ${dl.canRetry&&!dl.active?'<button class="tiny" id="dlRetry57">重试下载</button>':''}</div>
 <div class="mGrid57" id="localModels57">${renderModelsHTML(modelsList)}</div>
 <small>移除权重仅将所选受管文件移至废纸篓，始终保留共享推理引擎（llama-b13526）及全部文献、笔记和聊天记录。</small>
 </details>
 </section>
 <section class="card settings" id="cloud59"><div class="row split"><h2>API 配置与密钥</h2><button id="guideAPI56" aria-expanded="false" aria-controls="apply56">？ 如何申请与优缺点对比</button></div>
 <div id="apply56" class="note56" hidden><strong id="providerHelp56"></strong><ol><li id="guideStep56"></li><li>选择下方对应的服务，点「填入配置」。自定义接口需填写完整地址和模型名。</li><li>把密钥粘贴到「API 密钥」，点击「验证 API」。确认地址和费用后再发送。通过后点「保存为独立配置」或「保存本库设置」。</li></ol><small>请勿把密钥粘贴进聊天。可在服务商控制台查看用量、设置限额或撤销密钥。</small><div class="row"><button id="guideSite56">打开官方申请指南 ↗</button><small id="guideStatus56" role="status"></small></div>
 <table class="compare57" id="providerCompare57"><thead><tr><th>服务与模型</th><th>适用场景与优点</th><th>局限</th><th>隐私与计费注意点</th></tr></thead><tbody>${providerDetails57.map(d=>'<tr><td><strong>'+esc(d.name)+'</strong><br><small>'+esc(d.model)+' · '+(d.vision?'图文':'文字')+'</small></td><td>'+esc(d.pros)+'</td><td>'+esc(d.cons)+'</td><td>'+esc(d.privacy)+'</td></tr>').join('')}</tbody></table></div>
 <div id="presetBox58">
 <div class="row split"><strong>快速配置 · 只填密钥</strong><small>可同时填写多项，留空保留原密钥</small></div>
 <div id="presets58">${renderPresets58(rows58)}</div>
 <div class="row"><button class="primary" id="saveAll58" disabled>保存已填密钥</button><button id="usePresets58"${profiles.some(p=>p.enabled&&p.policy==='cloud'&&p.savedKey)?'':' hidden'}>选用已存 API…</button><small id="batchStatus58" role="status"></small></div>
 <small>新密钥保存到登录钥匙串。填写密钥后点击验证会发起一次文字测试，成功后保存。自动发送需另行授权。</small>
 </div>
 <h3>已保存的配置</h3>
 <div id="profiles57">${renderProfilesHTML(profiles)}</div>
 <h3>自定义接口与其他账号</h3>
 <div class="row"><label class="grow">国内 API 推荐<select id="provider46"><option value="">自定义接口</option>${providers46.map(([label],i)=>'<option value="'+i+'">'+esc(label)+'</option>').join('')}</select></label>
 <button id="fill46">填入配置</button></div>
 <small id="hint46" role="status"></small>
 <select id="policy" aria-label="知识库外发权限"><option value="local">仅本机 · 禁止外发</option><option value="lan">允许局域网模型 · 默认每次确认</option><option value="cloud">允许 HTTPS 云端 API · 默认每次确认</option></select>
 <div id="endpoint" hidden><p>填写完整 Chat Completions 地址和模型名。自定义接口使用 /v1/chat/completions，云端限 HTTPS。</p>
 <div class="row"><label class="grow">配置名称<input id="profileName57" maxlength="120" placeholder="如 通义千问主账号"></label><label style="width:92px">优先级<input id="profilePri57" type="number" min="1" max="99" value="10"></label></div>
 <input id="address" aria-label="接口地址" autocomplete="off" maxlength="400" placeholder="https://api.example.org/v1/chat/completions">
 <input id="remoteModel" aria-label="服务模型名" autocomplete="off" maxlength="120" placeholder="服务提供的模型名">
 <div class="checks57" id="profileCaps57"><label><input type="checkbox" id="pEnabled57" checked>启用</label><label><input type="checkbox" id="pVision57">支持图片/视觉</label><label><input type="checkbox" data-ptask="chat" checked>对话</label><label><input type="checkbox" data-ptask="translation" checked>翻译</label><label><input type="checkbox" data-ptask="analysis" checked>文献分析</label><label><input type="checkbox" data-ptask="vision">图像任务</label></div>
 <div id="vault55" hidden><label for="saveKey55">API 密钥</label>
 <div class="row"><input type="password" class="grow" id="saveKey55" maxlength="1024" autocomplete="new-password" autocapitalize="off" spellcheck="false"><button id="forget55" hidden>移除密钥</button></div>
 <small>按知识库、配置身份和接口地址隔离。点击「授权读取」可将该账号的旧版密钥迁移到登录钥匙串并清理对应旧项，系统可能要求确认。同址多账号互不干扰，更换地址不会沿用旧密钥。</small></div>
 <div class="row"><button id="probe56">验证 API</button><button id="saveProfileBtn57">保存为独立配置</button><button id="resetProfileBtn57" hidden>取消编辑</button><small id="verified56" class="grow" role="status"></small></div>
 <label id="shareMcp"><input type="checkbox" id="mcp">另允许 MCP 经选段和确认后共享文字</label></div>
 <small>检索、图谱与阅读仍在本机。API 请求可能包含文献片段和所选图片。服务方可能保留内容。开放文献检索与 MCP 权限单独设置。</small>
 <div class="row"><button class="primary" id="apply">保存本库设置</button><button id="localOnly">恢复仅本机</button></div></section>
 <section class="card" id="mcpCard74">
 <div class="row split"><div><h2>🔌 MCP 外部助手接入</h2><small>供 Claude Desktop、Cursor、Codex 等外部 AI 只读检索当前文献库（工具名：<code>glimmer_search</code>）</small></div><span class="badge57">${c.mcp?'已允许本机审核共享':'未开启'}</span></div>
 <label class="row" style="margin:8px 0 6px;gap:8px"><input type="checkbox" id="mcpToggle74"${c.mcp?' checked':''}>允许外部 AI 通过 MCP 检索本库（每次调用均在本机弹窗审核关键词并由你选段，最多共享 360 字，私密沙盒永远隔离）</label>
 <div style="margin-top:8px;padding:10px 12px;border-radius:10px;background:var(--wash);border:1px solid var(--stroke)">
   <div class="row split" style="margin-bottom:6px"><strong style="font-size:12.5px">客户端配置（复制到 Claude Desktop / Cursor / Codex 的 mcpServers）</strong><button type="button" class="tiny primary" id="copyMcp74">一键复制 JSON</button></div>
   <pre id="mcpJson74" style="margin:0;font-size:11.5px;line-height:1.5;overflow:auto;white-space:pre-wrap;word-break:break-all;background:var(--card);padding:8px 10px;border-radius:8px;border:1px solid var(--stroke)"></pre>
   <small id="mcpHint74" class="muted" style="display:block;margin-top:6px">使用步骤：1. 勾选上方开关并点「保存本库设置」或自动保存 → 2. 复制上方 JSON 到你的 AI 客户端配置文件并重启客户端 → 3. 向外部助手提问时，弹窗确认关键词后即可安全引用本库摘录。</small>
 </div>
 </section>
 <section class="card settings" id="routingCard57"><h2>按任务自动切换 API</h2>
 <div class="routePreview59"><strong>当前生效的调用顺序</strong>
 <div id="routeList59">${routeRows59(c,profiles)}</div>
 <small>根据已保存的配置和授权显示，未测试实时连通性。仅本机或私密保护期间不会向外部模型发送任务。</small></div>
 <p>先保存并验证接口，选用「智能选择」或「API 优先」并保存本库设置。再勾选任务和至少两个支持该任务的接口，确认一次性授权。</p>
 <p>指定的首选服务优先，其余按优先级数字从小到大排列。仅在已授权范围内发送。密钥缺失、认证被拒、额度不足或限流时可换下一家。</p>
 <small>仅有一个已授权接口时没有备用。超时、断连或无法确认是否已执行时停止，避免重复计费。</small>
 <div class="routeGrid57">${['chat','translation','analysis','vision'].map(t=>`<label>${taskLabels57[t]}<select data-route-task="${t}"><option value="auto">${c.strategy==='smart'&&['chat','translation'].includes(t)?'智能模式默认用本机':'按优先级自动选择'}</option><option value="local">仅用本机模型</option>${profiles.filter(p=>p.enabled&&p.tasks?.includes(t)&&(t!=='vision'||p.vision)).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' ('+esc(p.model)+')</option>').join('')}</select></label>`).join('')}</div>
 <div class="row"><button id="saveRouting57">保存任务路由</button><small id="routingMsg57" role="status"></small></div>
 <details class="adv57"><summary>高级授权与脱敏设置（单独确认或撤销自动发送）</summary>
 <div class="authBox57"><div class="row split"><strong>自动调用授权</strong><span class="badge57 ${c.autoAuthorize57?'ok57':'warn57'}">${c.autoAuthorize57?'已授权免弹窗':'逐次确认'}</span></div>
 <small>验证不会开启自动发送。以下勾选项将替换现有授权，具体任务以确认窗口为准。私密资料、仅本机模式、MCP 与联网检索保护始终保持独立。</small>
 <div class="checks57" id="authTasks57">${['chat','translation','analysis','vision'].map(t=>'<label><input type="checkbox" data-atask="'+t+'"'+(authTasks.includes(t)?' checked':'')+'>'+taskLabels57[t]+'</label>').join('')}</div>
 <div class="checks57" id="authProfiles57">${profiles.filter(p=>p.enabled).map(p=>'<label><input type="checkbox" data-aprofile="'+esc(p.id)+'"'+'>'+esc(p.name)+'</label>').join('')||'<small>请先在上方添加并启用至少一个 API 配置。</small>'}</div>
 <label class="row"><input type="checkbox" id="autoMask57"${c.autoMask57!==false?' checked':''}>自动发送文字时遮盖邮箱和常见长号码（图片与姓名仍需自行注意）</label>
 <div class="row"><button id="grantAuto57" class="primary"${profiles.some(p=>p.enabled)?'':' disabled'}>${c.autoAuthorize57?'更新授权范围…':'手动开启授权…'}</button><button id="revokeAuto57"${c.autoAuthorize57?'':' hidden'}>一键撤销授权</button></div></div></details>
 </section>
 <details class="card settings adv57" id="advancedTools57"><summary>高级工具 · 单次可控试问（默认不带资料，每次单独确认）</summary>
 <section id="remoteBox" hidden><h2>单次问答 · 发送前核对</h2>
 <p class="warn">服务方可能记录或转发内容。HTTP 为明文，不能携带密钥。请去除患者信息与其他敏感内容。</p>
 <div class="row"><small id="serverLabel" class="grow"></small><select id="remoteProfile57" style="width:auto" aria-label="试问使用的配置"${profiles.length?'':' hidden'}>${profiles.filter(p=>p.enabled).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' · '+esc(p.model)+'</option>').join('')}</select></div>
 <textarea id="message" maxlength="6000" rows="6" placeholder="输入本次问题，发送前可删改，不会自动附加资料"></textarea>
 <div class="row"><button id="attachExcerpt">追加当前精读中的一段</button><button id="mask">遮盖邮箱与常见号码</button><button id="clearRemote57">清空</button><small id="remoteChars57" class="grow">0 / 6000 字</small></div>
 <small>仅作初步遮盖，姓名和其他信息仍需人工核对。</small>
 <input id="secret" type="password" aria-label="本次密钥" placeholder="本次 API 密钥（可选，仅 HTTPS，不保存）" autocomplete="new-password" maxlength="1024">
 <div class="row"><button id="sendOnce" class="primary">核对并发送一次…</button><button id="copyAnswer57" hidden>复制回答</button></div><p id="answer"></p></section></details>`;
 for(const k of ['choice','idle','address','remoteModel','policy'])$(k).value=c[k]??'';
 $('strategy45').value=c.strategy||'local';
 $('mcp').checked=!!c.mcp;
 for(const t of ['chat','translation','analysis','vision']){
   const sel=document.querySelector('[data-route-task="'+t+'"]');
   if(sel){
     const key=taskRoutes[t]||'auto';
     if(![...sel.options].some(o=>o.value===key))sel.add(new Option('原首选不再匹配，请重选',key));
     sel.value=key
   }
 }
 let editingProfileId='';
 const picker=$('provider46'),fill=$('fill46');
 const tips56=[
   ['ali','阿里云百炼','登录阿里云百炼，开通服务。选择华北 2（北京），在密钥管理中创建 API Key，核对业务空间和模型权限。其他地域需更换对应地址。'],
   ['deep','DeepSeek','登录 DeepSeek 开放平台，在 API keys 页面创建新密钥，复制并检查 API 账户余额。'],
   ['glm','智谱','登录智谱开放平台，在个人中心的 API Keys 中创建「模型标准 API」密钥。编程套餐密钥与标准接口不通用。'],
   ['','自定义接口','向服务商申请 Chat Completions 接口地址、模型名和密钥。局域网请联系管理员，HTTP 不发送密钥。']
 ];
 let guide56,revision56=0;
 $('guideAPI56').onclick=()=>{
   const el=$('apply56');el.hidden=!el.hidden;$('guideAPI56').setAttribute('aria-expanded',String(!el.hidden))
 };
 $('guideSite56').onclick=async()=>{
   const label=$('guideStatus56');
   try{label.textContent=await nativeRequest('apiGuide56',{provider:guide56})?'已打开官方指南':'未打开'}catch(e){label.textContent=e.message}
 };
 const clear56=()=>{revision56++;paint58($('verified56'),'仅发固定测试语句，可能产生少量费用。');$('probe56')?.classList.remove('btnPass60','btnFail60');if($('probe56'))$('probe56').textContent='验证 API'};
 $('saveKey55').oninput=clear56;
 $('probe56').onclick=async()=>{
   const b=$('probe56'),r=$('verified56'),seq=++revision56;
   const policy=$('policy').value,address=$('address').value.trim(),remoteModel=$('remoteModel').value.trim(),testKey56=$('vault55').hidden?'':$('saveKey55').value.trim();
   if(!address||!remoteModel){paint58(r,'请先填写地址与模型名。','bad58');return}
   if(policy==='cloud'&&!testKey56&&!(c.savedKey55&&c.address===address&&policy===c.policy)&&!editingProfileId){paint58(r,'请先填写 HTTPS 地址和 API 密钥。','bad58');return}
   b.disabled=true;b.classList.remove('btnPass60','btnFail60');b.textContent='验证中…';paint58(r,'正在验证接口连通性…');
   try{
     const ok=editingProfileId
       ? await nativeRequest('verifyProfile57',{profileId:editingProfileId,policy,address,model:remoteModel,testKey56})
       : await nativeRequest('verify56',{policy,address,remoteModel,testKey56});
     if(seq===revision56){
       const pass=ok===true;
       b.classList.toggle('btnPass60',pass);b.classList.toggle('btnFail60',!pass);
       b.textContent=pass?'✓ 验证通过':'重试验证';
       const text=pass?'✓ 验证通过（文字调用正常）。验证不保存设置，请另点保存。':'✗ 未通过验证，请核对密钥、地址与模型名。';
       paint58(r,text,pass?'good58':'bad58');msg(text)
     }
   }catch(e){if(seq===revision56){b.classList.add('btnFail60');b.textContent='重试验证';paint58(r,'✗ 验证失败：'+e.message,'bad58');msg('验证失败：'+e.message)}}
   finally{b.disabled=false}
 };
 const describe=()=>{
   const guide=tips56[({'0':0,'1':1,'2':1,'3':2})[picker.value]??3];guide56=guide[0];
   $('guideSite56').hidden=!guide56;$('guideStatus56').textContent='';
   $('guideStep56').textContent=guide[2];$('providerHelp56').textContent=guide[1]+' · 申请步骤';
   const preset=providers46[picker.value];
   fill.disabled=!preset;
   $('hint46').textContent=preset?preset[3]+' 填入将选择云端权限，保存后生效。':'可手动填写兼容接口。局域网限私有 IPv4 或本机地址。'
 };
 const syncProvider=()=>{
   const id=providers46.findIndex(([,url,model])=>url===$('address').value.trim()&&model===$('remoteModel').value.trim());
   picker.value=id<0?'':String(id);describe()
 };
 picker.onchange=describe;
 fill.onclick=()=>{
   const preset=providers46[picker.value];if(!preset)return;
   const detail=providerDetails57[+picker.value];
   $('policy').value='cloud';$('address').value=preset[1];$('remoteModel').value=preset[2];
   $('profileName57').value=preset[0].split(' · ')[0];
   $('pVision57').checked=!!detail?.vision;
   document.querySelectorAll('[data-ptask]').forEach(cb=>{cb.checked=detail?detail.tasks.includes(cb.dataset.ptask):cb.dataset.ptask!=='vision'});
   if($('strategy45').value==='local')$('strategy45').value=$('choice').value==='off'?'api':'smart';
   $('mcp').checked=false;changed();$('apply').scrollIntoView({block:'nearest'})
 };
 if(!c.address){picker.value='0';describe()}else syncProvider();
 function changed(){
   clear56();
   const policy=$('policy').value;
   if(policy!==c.policy||$('address').value!==c.address||$('remoteModel').value!==c.remoteModel)$('mcp').checked=false;
   const strategy=$('strategy45').value;
   $('localAdvice59').textContent=downloadAdvice59(modelsList,$('choice').value,strategy);
   const plan=plan45({...c,strategy,policy,choice:$('choice').value,address:$('address').value,remoteModel:$('remoteModel').value});
   $('route45').textContent=strategy!=='local'&&policy==='local'?'请先设置外发权限':plan.summary;
   if(strategy!=='local'&&policy==='local')plan.valid=false;
   $('apply').disabled=!plan.valid;
   $('choice').disabled=$('idle').disabled=strategy==='api';
   $('shareMcp').hidden=policy!=='cloud';
   $('endpoint').hidden=policy==='local';
   const addr=$('address').value.trim(),scope=policy+'|'+addr+'|'+editingProfileId,entry=$('saveKey55');
   if(entry.dataset.scope!==scope)entry.value='';
   entry.dataset.scope=scope;
   $('vault55').hidden=policy==='local'||!addr.startsWith('https://');
   const editingObj=editingProfileId?profiles.find(p=>p.id===editingProfileId):null;
   const saved=editingObj?(editingObj.savedKey&&editingObj.address===addr&&editingObj.policy===policy):(c.savedKey55&&policy===c.policy&&addr===c.address);
   entry.placeholder=saved?'已保存 · 留空保留，输入新密钥可更换':'输入密钥后保存';
   $('forget55').hidden=!saved||!!editingProfileId;
   $('secret').placeholder=saved?'留空使用已存密钥 · 输入仅替换本次':'仅本次使用（可选，仅 HTTPS）';
   $('compact').hidden=strategy==='api'||!['q4','q9'].includes($('choice').value);
   const installed=['q4','q9'].includes($('choice').value)&&!!c[$('choice').value];
   $('removeCompact').hidden=!installed;
   $('download').hidden=$('offline').hidden=installed;
   const hasSavedRemote=c.policy!=="local"&&c.strategy!=="local"&&(profiles.some(p=>p.enabled)||(c.policy!=='local'&&strategy===(c.strategy||'local')&&policy===c.policy&&$('address').value===c.address&&$('remoteModel').value===c.remoteModel));
   $('remoteBox').hidden=!hasSavedRemote;
   if($('remoteBox').hidden){$('secret').value='';$('message').value='';$('answer').textContent=''}
 }
 for(const k of ['strategy45','choice','policy','address','remoteModel'])$(k).oninput=changed;
 for(const id of ['address','remoteModel'])$(id).addEventListener('input',syncProvider);
 changed();
 $('serverLabel').textContent=(c.policy==='lan'?'局域网':'HTTPS')+' · '+c.address+' · '+c.remoteModel;
 $('remoteProfile57').onchange=()=>{
   const p=profiles.find(row=>row.enabled&&row.id===$('remoteProfile57').value);
   $('secret').value='';$('answer').textContent='';$('copyAnswer57').hidden=true;
   if(p){$('serverLabel').textContent=p.address+' · '+p.model;$('secret').disabled=!p.address.startsWith('https://');$('secret').placeholder=p.savedKey?'留空使用该配置密钥':'仅本次使用'}
 };
 $('remoteProfile57').onchange();
 if($('chooseModelDir67'))$('chooseModelDir67').onclick=async()=>{
   try{config=await nativeRequest('chooseModelDir67');modePanel();msg('已更新模型存放目录')}
   catch(e){if(e.message&&e.message!=='已取消')msg(e.message)}
 };
 if($('resetModelDir67'))$('resetModelDir67').onclick=async()=>{
   try{config=await nativeRequest('resetModelDir67');modePanel();msg('已恢复默认模型目录')}
   catch(e){if(e.message)msg(e.message)}
 };
 $('localModels57').onclick=e=>{
   const btn=e.target.closest('[data-m-act]');if(!btn)return;
   const act=btn.dataset.mAct,model=btn.dataset.mId;
   if(act==='download'||act==='offline')run(act==='offline'?'正在从文件夹安装…':'正在启动下载…',async()=>{
     config=await nativeRequest('modelDownload',{model,how:act});modePanel();
   });
   if(act==='cancel')run('正在取消下载…',async()=>{
     config=await nativeRequest('modelCancel',{model});modePanel();msg('已取消下载，已下载部分已保留。');
   });
   if(act==='verify')run('正在校验完整性…',async()=>{
     const r=await nativeRequest('modelVerify',{model});
     msg(r.installed?r.label+' 校验通过，文件完整。':(r.issue||r.label+' 尚未安装完整。'));
   });
   if(act==='remove')run('等待确认…',async()=>{
     config=await nativeRequest('modelRemove',{model});modePanel();msg('受管模型权重已移到废纸篓，共享引擎与资料已保留。');
   });
 };
 if($('dlRetry57'))$('dlRetry57').onclick=()=>run('正在重试下载…',async()=>{config=await nativeRequest('modelRetry',{});modePanel()});
 if(dl.active){
   modelPoll57=setInterval(async()=>{
     if(tab!=='modes'){stopModelPoll57();return}
     try{
       const snap=await nativeRequest('modelStatus',{});
       if(tab!=='modes'||c!==config)return;
       Object.assign(config,snap);dl=snap.download57||dl;
       if(!snap.download57?.active){stopModelPoll57();modePanel()}
       else{$('localModels57').innerHTML=renderModelsHTML(snap.models57||modelsList);if($('dlStatus57'))$('dlStatus57').textContent=snap.download57.status||''}
     }catch{stopModelPoll57()}
   },1000);
 }
 const entry58=i=>document.querySelector('[data-key58="'+i+'"]');
 const result58=i=>document.querySelector('[data-status58="'+i+'"]');
 const inputs58=()=>[...document.querySelectorAll('[data-key58]')].filter(input=>input.value.trim());
 const card58=p=>[...$('profiles57').querySelectorAll('[data-profile-id]')].find(el=>el.dataset.profileId===p.id);
 function status58(p,text,style=''){
   paint58(card58(p)?.querySelector('[data-outcome58]'),text,style);
   const i=rows58.findIndex(r=>r.current?.id===p.id);
   if(i!==-1&&!entry58(i).value)paint58(result58(i),text,style)
 }
 function verify58(p,unlock=false,presetIndex=-1){
   const row=presetIndex>=0?rows58[presetIndex]:null;
   const index=presetIndex>=0?presetIndex:(p?rows58.findIndex(r=>r.current?.id===p.id):-1);
   const btn=index>=0?document.querySelector('[data-probe58="'+index+'"]'):null;
   const typed=index>=0?entry58(index).value.trim():'';
   if(!p&&!row)return;
   if(!typed&&!p)return;
   const target=row?profileValues58(row,index):p;
   const request={profileId:p?.id||'',policy:target.policy||'cloud',address:target.address,model:target.model};
   run(unlock?'正在申请钥匙串访问…':'正在验证…',async()=>{
     if(btn){btn.disabled=true;btn.classList.remove('btnPass60','btnFail60');btn.textContent='验证中…'}
     const statusText=unlock?'等待系统授权…':'正在验证，请稍候…';
     if(p)status58(p,statusText);else if(index>=0)paint58(result58(index),statusText);
     try{
       const ok=unlock?await nativeRequest('unlockProfile58',request):await nativeRequest('verifyProfile57',{...request,testKey56:typed});
       if(ok!==true)throw Error('操作未完成。');
       if(!unlock&&typed&&row){
         const payload=target;
         if(entry58(index)?.value.trim()!==typed||profileValues58(row,index).address!==target.address)throw Error('内容已变化，请重新验证。');
         config=await nativeRequest('saveProfile57',{...payload,saveKey57:typed,preset58:true,afterProbe83:true});
         if(index>=0)entry58(index).value='';
         const savedP=(config.profiles57||[]).find(x=>x.address===payload.address&&x.model===row.model);
         if(savedP){savedP.probe58='passed';savedP.probeTime58=Date.now()/1000}
         modePanel();
         const b2=document.querySelector('[data-probe58="'+index+'"]');
         if(b2){b2.classList.add('btnPass60');b2.textContent='✓ 已通过'}
         const text='✓ 验证通过，已保存。自动发送需另行授权';
         paint58(document.querySelector('[data-status58="'+index+'"]'),text,'good58');
         msg(row.name+' · '+text);
         return;
       }
       if(unlock){config=await nativeRequest('modes',{});modePanel()}
       if(!unlock&&p){p.probe58='passed';p.probeTime58=Date.now()/1000}
       if(btn){btn.disabled=false;btn.classList.add('btnPass60');btn.textContent='✓ 已通过'}
       const text=unlock?'✓ 密钥可读取，尚未调用 API。请点「验证」。':'✓ 验证通过（文字调用正常） · '+new Date().toLocaleString('zh-CN',{hour12:false});
       if(p)status58(p,text,'good58');else if(index>=0)paint58(result58(index),text,'good58');
       msg((p?.name||row?.name||'')+' · '+text);
     }catch(e){
       if(btn){btn.disabled=false;btn.classList.add('btnFail60');btn.textContent='重试验证'}
       if(p)status58(p,'✗ 验证失败：'+e.message,'bad58');else if(index>=0)paint58(result58(index),'✗ 验证失败：'+e.message,'bad58');
       msg((p?.name||row?.name||'')+' · 验证失败：'+e.message)
     }
   })
 }
 $('presets58').oninput=e=>{
   const bIdx=e.target.dataset.base58;
   if(bIdx!==undefined){
     const p=rows58[bIdx].current,val=entry58(bIdx)?.value.trim()||'';
     const btn=document.querySelector('[data-probe58="'+bIdx+'"]');
     if(btn){btn.disabled=!val&&!p?.savedKey;btn.classList.remove('btnPass60','btnFail60');btn.textContent='验证'}
     return
   }
   const i=e.target.dataset.key58;if(i===undefined)return;
   const p=rows58[i].current,val=e.target.value.trim();
   const btn=document.querySelector('[data-probe58="'+i+'"]');
   paint58(result58(i),val?'点击「验证」即可测试并自动保存':checkLabel58(p));
   btn.disabled=!val&&!p?.savedKey;
   btn.classList.remove('btnPass60','btnFail60');btn.textContent='验证';
   $('saveAll58').disabled=!inputs58().length
 };
 $('presets58').onclick=async e=>{
   const button=e.target.closest('[data-apply59]');
   if(button){
     button.disabled=true;
     try{
       const opened=await nativeRequest('apiGuide56',{provider:button.dataset.apply59,apply59:true});
       msg(opened?'已打开官方密钥管理页。请在服务商页面登录。':'未打开申请页。')
     }catch(error){msg(error.message)}
     finally{button.disabled=false}
     return
   }
   const i=e.target.closest('[data-probe58]')?.dataset.probe58;
   if(i!==undefined)verify58(rows58[i].current,false,+i)
 };
 $('saveAll58').onclick=()=>run('正在保存到本机钥匙串…',async()=>{
   const fields=inputs58(),errors=[];
   const draft=['choice','strategy45','idle'].map(id=>[id,$(id).value]);
   const container=$('presets58');
   let saved=0;
   for(const field of fields){
     const i=field.dataset.key58,row=rows58[i];
     const payload=profileValues58(row,+i);
     try{
       config=await nativeRequest('saveProfile57',{...payload,saveKey57:field.value.trim(),preset58:true});
       saved++
     }catch(e){errors.push([i,e.message])}
     finally{field.value=''}
   }
   if($('presets58')!==container)return;
   modePanel();
   for(const [id,value] of draft)$(id).value=value;
   $('choice').oninput();
   for(const [i,reason] of errors)paint58(result58(i),'未确认保存 · '+reason,'bad58');
   const text='已保存 '+saved+' 项'+(errors.length?'，另有 '+errors.length+' 项请核对。':'。')+'仅保存密钥，不会发起验证或自动授权。';
   paint58($('batchStatus58'),text,errors.length?'bad58':'good58');msg(text);
   $('presetBox58').scrollIntoView({block:'nearest'})
 });
 $('usePresets58').onclick=()=>{
   const p=profiles.filter(p=>p.enabled&&p.policy==='cloud'&&p.savedKey).sort((a,b)=>a.priority-b.priority)[0];
   if(!p)return;
   if(inputs58().length){paint58($('batchStatus58'),'请先保存已填写的密钥。','bad58');return}
   $('policy').value='cloud';$('address').value=p.address;$('remoteModel').value=p.model;
   $('strategy45').value=$('choice').value==='off'?'api':'smart';
   $('mcp').checked=false;$('saveKey55').value='';syncProvider();changed();
   $('apply').scrollIntoView({block:'center'});$('apply').focus();
   msg('已选中已保存的服务。请核对使用方式并点「保存本库设置」，自动外发需另行授权。')
 };
 $('profiles57').onclick=e=>{
   const btn=e.target.closest('[data-p-act]');if(!btn)return;
   const act=btn.dataset.pAct,id=btn.dataset.pId,p=profiles.find(x=>x.id===id);if(!p)return;
   if(act==='edit'){
     editingProfileId=p.id;$('policy').value=p.policy;$('address').value=p.address;$('remoteModel').value=p.model;
     $('profileName57').value=p.name;$('profilePri57').value=String(p.priority||10);
     $('pEnabled57').checked=!!p.enabled;$('pVision57').checked=!!p.vision;
     document.querySelectorAll('[data-ptask]').forEach(cb=>{cb.checked=(p.tasks||[]).includes(cb.dataset.ptask)});
     $('resetProfileBtn57').hidden=false;$('saveProfileBtn57').textContent='更新此配置';
     syncProvider();changed();$('profileName57').scrollIntoView({block:'center'});
   }
   if(act==='verify'||act==='unlock')verify58(p,act==='unlock');
   if(act==='balance')run('正在查询官方余额…',async()=>{
     config=await nativeRequest('checkBalance77',{profileId:p.id});
     modePanel();
     msg('余额查询成功：'+(config.balanceResult77||'已刷新'));
   });
   if(act==='forget')run('等待确认…',async()=>{
     config=await nativeRequest('forgetProfileKey57',{profileId:p.id});modePanel();msg('已更新钥匙串密钥状态。');
   });
   if(act==='delete')run('等待确认…',async()=>{
     config=await nativeRequest('deleteProfile57',{profileId:p.id});modePanel();msg('已删除该 API 配置及其独立密钥。');
   });
 };
 $('resetProfileBtn57').onclick=()=>{editingProfileId='';$('resetProfileBtn57').hidden=true;$('saveProfileBtn57').textContent='保存为独立配置';$('profileName57').value='';changed()};
 $('saveProfileBtn57').onclick=()=>run('正在保存 API 配置…',async()=>{
   const tasks=[...document.querySelectorAll('[data-ptask]:checked')].map(cb=>cb.dataset.ptask);
   const saveKey57=$('vault55').hidden?'':$('saveKey55').value.trim();$('saveKey55').value='';
   config=await nativeRequest('saveProfile57',{profileId:editingProfileId,name:$('profileName57').value.trim(),policy:$('policy').value,address:$('address').value.trim(),model:$('remoteModel').value.trim(),enabled:$('pEnabled57').checked,priority:+$('profilePri57').value||10,tasks,vision:$('pVision57').checked,saveKey57});
   modePanel();msg(saveKey57?'配置和密钥已保存，请在对应配置点「验证」。':'已保存配置，请核对密钥状态。');$('profiles57').scrollIntoView({block:'nearest'});
 });
 $('saveRouting57').onclick=()=>run('正在保存路由…',async()=>{
   const taskRoutes={};
   document.querySelectorAll('[data-route-task]').forEach(sel=>{taskRoutes[sel.dataset.routeTask]=sel.value});
   config=await nativeRequest('saveRouting57',{taskRoutes,autoMask:$('autoMask57').checked});
   modePanel();msg('任务路由已保存。');
 });
 $('grantAuto57').onclick=()=>run('等待一次授权确认…',async()=>{
   if([...document.querySelectorAll('[data-route-task]')].some(el=>el.value!==(taskRoutes[el.dataset.routeTask]||'auto'))){
     $('routingMsg57').textContent='请先保存任务路由，再核对授权。';msg($('routingMsg57').textContent);return
   }
   const tasks=[...document.querySelectorAll('[data-atask]:checked')].map(cb=>cb.dataset.atask);
   const profileIds=[...document.querySelectorAll('[data-aprofile]:checked')].map(cb=>cb.dataset.aprofile);
   config=await nativeRequest('authorizeAuto57',{tasks,profileIds,autoMask:$('autoMask57').checked});
   modePanel();msg('已完成一次性授权，授权范围内将不再逐次弹窗。可随时撤销。');
 });
 $('revokeAuto57').onclick=()=>run('正在撤销授权…',async()=>{
   config=await nativeRequest('revokeAuto57',{});
   modePanel();msg('已撤销一次性授权，恢复逐次弹窗确认。');
 });
 $('forget55').onclick=()=>run('正在核对…',async()=>{
   config=await nativeRequest('forgetKey55',{policy:c.policy,address:c.address});
   modePanel();msg(config.savedKey55?'已保留密钥':'已移除本机密钥')
 });
 const savePref=()=>run('正在保存…',async()=>{
   if(inputs58().length&&$('policy').value!=='local'){$('presetBox58').scrollIntoView({block:'center'});paint58($('batchStatus58'),'请先保存已填写的密钥。','bad58');return}
   const saveKey55=$('vault55').hidden?'':$('saveKey55').value.trim();
   $('saveKey55').value='';
   config=await nativeRequest('preferences',{saveKey55,strategy:$('strategy45').value,policy:$('policy').value,choice:$('choice').value,idle:+$('idle').value,address:$('address').value.trim(),remoteModel:$('remoteModel').value.trim(),mcp:$('mcp').checked});
   modePanel();msg(config.autoAuthorize57?'已保存。授权范围内按任务自动调用。':'已保存。API 请求须逐次确认。');
 });
 $('apply').onclick=savePref;
 $('localOnly').onclick=()=>{$('strategy45').value='local';$('policy').value='local';changed();savePref()};
 if($('mcpJson74')){
   const mcpBin=c.mcpBin74||'/Applications/卷中灯 reflantern.app/Contents/Helpers/GlimmerMCP.app/Contents/MacOS/GlimmerMCP';
   const mcpCfg=JSON.stringify({mcpServers:{reflantern:{command:mcpBin,args:['--mcp']}}},null,2);
   $('mcpJson74').textContent=mcpCfg;
   $('copyMcp74').onclick=async()=>{
     try{
       if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(mcpCfg);
       else{const ta=document.createElement('textarea');ta.value=mcpCfg;document.body.append(ta);ta.select();document.execCommand('copy');ta.remove()}
       $('copyMcp74').textContent='✓ 已复制 JSON';
       setTimeout(()=>{if($('copyMcp74'))$('copyMcp74').textContent='一键复制 JSON'},1800);
     }catch(e){msg('复制失败，请手动选中上方 JSON 复制')}
   };
   $('mcpToggle74').onchange=async()=>{
     const on=$('mcpToggle74').checked;
     $('mcp').checked=on;
     await savePref();
   };
 }
 $('release').onclick=()=>run('正在释放…',async()=>{
   const r=await nativeRequest('release');$('modelState').textContent=r.state;msg('已请求释放自有模型，不会删除权重。');
 });
 function modeRefresh57(latest){config=latest;modePanel()}
 async function manage45(op,how){
    const choice=$('choice').value;
    const latest=await nativeRequest(op,{how,choice});modeRefresh57(latest);
    Object.assign(config,latest);
    $('modelState').textContent=latest.state;
    for(const k of ['q4','q9']){
      const option=$('choice').querySelector('[value="'+k+'"]');
      option.textContent=option.textContent.replace(/已安装|待安装/,latest[k]?'已安装':'待安装')
    }
    changed()
 }
 $('removeCompact').onclick=()=>run('等待确认…',async()=>{
   await manage45('removeCompact','trash');msg('权重已移到废纸篓，可从中放回。')
 });
 for(const how of ['offline','download'])$(how).onclick=()=>run('正在安装或核验小模型，请保持窗口打开…',async()=>{
   await manage45('compact',how);msg('请在本地模型管理中查看进度。');
 });
 $('message').oninput=()=>{$('remoteChars57').textContent=$('message').value.length+' / 6000 字'};
 $('clearRemote57').onclick=()=>{$('message').value='';$('answer').textContent='';$('copyAnswer57').hidden=true;$('remoteChars57').textContent='0 / 6000 字'};
 $('copyAnswer57').onclick=()=>{if(navigator.clipboard)navigator.clipboard.writeText($('answer').textContent).then(()=>msg('已复制回答内容')).catch(()=>{})};
 $('attachExcerpt').disabled=mode!=='local'||!active?.parts?.length;
 $('attachExcerpt').onclick=()=>{
   const choices=active.parts.filter(r=>r.kind!=='note');
   const div=document.createElement('div');div.className='excerpt';
   const field=document.createElement('select');field.setAttribute('aria-label','选择段落');
   choices.forEach((r,i)=>field.add(new Option('['+(i+1)+'] '+clip(r.text,60),i)));
   const ok=document.createElement('button');ok.textContent='仅追加这一段';
   ok.onclick=()=>{$('message').value=clip($('message').value+'\n'+choices[+field.value].text,6000);$('message').oninput();div.remove()};
   div.append(field,ok);$('message').after(div);
 };
 $('mask').onclick=()=>{$('message').value=$('message').value.replace(/[\w.+-]+@[\w.-]+\.[\w-]+/g,'[邮箱]').replace(/\d{7,}[Xx]?/g,'[号码]');$('message').oninput()};
 $('sendOnce').onclick=()=>run('等待本机确认…',async()=>{
   const text=$('message').value;
   if(!text.trim())throw Error('请输入需要发送的文字');
   const secret=$('secret').value;$('secret').value='';
   const profileId=$('remoteProfile57')?.hidden?'':$('remoteProfile57').value;
   const target=profileId?profiles.find(p=>p.id===profileId):null;
   const addr=target?target.address:c.address;
   if(secret&&!addr.startsWith('https://'))throw Error('HTTP 不能发送密钥');
   $('answer').textContent='';$('copyAnswer57').hidden=true;
   const result=await nativeRequest('remote',{text,secret,profileId,policy:target?target.policy:c.policy,address:addr,remoteModel:target?target.model:c.remoteModel});
   $('answer').textContent=result;$('copyAnswer57').hidden=!result;msg('单次请求结束。离开此页面后不保留内容。');
 });
}

// Inverted lists, never an all-pairs comparison. Does not open originals or import records.
const catalogTopics=[...vocabulary,
 [/\bobes(?:e|ity)\b|肥胖/i,'肥胖'],[/\bweight management\b|体重管理/i,'体重管理'],
 [/\bscoliosis\b|脊柱侧[弯凸]/i,'脊柱侧弯'],[/\bneuromodulation\b|神经调控/i,'神经调控'],
 [/\boptogenetic\w*|光遗传/i,'光遗传学'],[/\bdysphagia\b|吞咽障碍/i,'吞咽障碍'],
 [/\bsarcopenia\b|肌少症/i,'肌少症'],[/\baphasia\b|失语症/i,'失语症'],
 [/\btraumatic brain injur\w*|创伤性脑损伤/i,'创伤性脑损伤'],
 [/\bdepression\b|抑郁/i,'抑郁'],[/\bhypertension\b|高血压/i,'高血压'],
 [/\bvirtual reality\b|虚拟现实/i,'虚拟现实'],[/\bpostural balance\b|姿势平衡/i,'姿势平衡']
];
function directoryIndex(items){
 const postings=new Map(),rows=new Map(),byId=new Map();
 const stop=new Set(['文件','资料','研究','报告','工作','关于','进行','患者','方法','临床','分析','治疗','试验','结果','设计','大学','教学','课程','版本','附件','the','for','and','with','from','after','this','that','using','study','patients','effects','pdf','docx','pptx','xlsx','doc','ppt','xls','txt']);
 for(const d of items){
   const terms=new Map();
   byId.set(d.id,d);
   const title=cleanText(d.title).replace(/\.[a-z0-9]{1,6}$/i,'');
   const intro=cleanText(d.sample||'');
   for(const [re,label] of catalogTopics){
     const source=re.test(title)?'题名':re.test(intro)?'开头':'';
     if(source)terms.set(label,source);
   }
   for(const word of title.toLowerCase().match(/[a-z][a-z0-9-]{2,}|[一-龥]{2,}/g)||[]){
     const pieces=word.length>4&&/^[一-龥]/.test(word)?Array.from({length:word.length-1},(_,i)=>word.slice(i,i+2)):[word];
     for(const piece of pieces.slice(0,40))if(!stop.has(piece)&&!terms.has(piece))terms.set(piece,'题名词');
   }
   if(d.category&&d.category!=='未分类')terms.set('分类 · '+d.category,'分类');
   rows.set(d.id,terms);
   for(const term of terms.keys()){
     if(!postings.has(term))postings.set(term,[]);
     postings.get(term).push(d.id);
   }
 }
 function adjacent(id,pairs,filter){
   const matches=new Map();
   const include=(other,label,score)=>{
     if(other===id||!byId.has(other))return;
     if(!matches.has(other))matches.set(other,{doc:byId.get(other),score:0,why:[]});
     const r=matches.get(other);r.score+=score;r.why.push(label);
   };
   if(filter!=='topic')for(const pair of pairs)if(pair.includes(id))for(const b of pair)include(b,'手工双链',10000);
   if(filter!=='manual')for(const [term,where] of rows.get(id)||[]){
     const ids=postings.get(term);
     if(where==='题名词'&&ids.length>Math.max(18,items.length*.12))continue;
     for(const other of ids){
       const kind=rows.get(other).get(term);
       const score=(where==='分类'?.05:where==='题名词'?1:5)/Math.sqrt(ids.length);
       include(other,term+(where==='分类'?'':'（'+where+' / '+kind+'）'),score);
     }
   }
   return [...matches.values()].sort((a,b)=>b.score-a.score);
 }
 return {postings,rows,byId,adjacent};
}
function libraryGraph(){
 const root=$('work');
 if(!list.length){
   root.innerHTML='<section class="card">请选择有资料的来源。</section>';return;
 }
 if(!directory)directory=directoryIndex(list);
 const d=directory.byId.get(centerId)||list[0];centerId=d.id;
 const neighbors=directory.adjacent(d.id,config.links,graphFilter);
 const count=Math.max(1,Math.ceil(neighbors.length/6));
 if(pageNo>=count)pageNo=0;
 const slice=neighbors.slice(pageNo*6,pageNo*6+6);
 const options=[d,...list.slice(0,120).filter(x=>x!==d)].map(v=>'<option value="'+list.indexOf(v)+'" '+(v.id===centerId?'selected':'')+'>'+esc(v.title)+'</option>').join('');
 const bigTopics=[...directory.postings].filter(([k,v])=>v.length>1&&!k.startsWith('分类')&&vocabulary.some(pair=>pair[1]===k)).sort((a,b)=>b[1].length-a[1].length).slice(0,10);
 const view=[d,...slice.map(v=>v.doc)];
 const links=slice.map((row,i)=>({i:0,j:i+1,why:row.why.slice(0,1).map(label=>({type:label==='手工双链'?'related':'topic',label:clip(label.split('（')[0],10)}))}));
 root.innerHTML=`<section class="card"><div class="row split"><h2>全库知识图谱</h2><span class="tag"><span data-library-name>${esc(config.name)}</span> · ${list.length.toLocaleString()} 份</span></div>
 <small>紫色为手工双链，虚线为题名、开头约 240 字或分类的匹配线索。点击节点换中心，点连线看依据。全库参与检索，分屏绘制。</small>
 <div id="topics" class="backs">${bigTopics.map(([k,v],i)=>'<button class="tiny" data-topic="'+i+'">'+esc(k)+' · '+v.length+'</button>').join('')}</div>
 <div class="row"><input type="search" class="grow" placeholder="查找中心文档" id="centerSearch"><select class="grow" aria-label="中心文档" id="centerPick">${options}</select>
 <select id="graphKind" style="width:auto"><option value="all">全部关联</option><option value="manual">手工双链</option><option value="topic">自动匹配</option></select></div>
 <div id="webgraph">${graphSVG(view,links,0).replace('文献关系网　 /　','本页　 /　').replace('虚线为共同主题　 ·　 橙色为参考文献 DOI　 ·　 紫色为已建关联　 ·　 双向浏览不代表互引','本页编号仅用于浏览　·　点击外圈切换文档')}</div>
 <div class="row split"><b>${esc(d.title)}</b><button id="openGraph">打开中心文档</button></div>
 <div class="row"><span class="grow">${neighbors.length} 个邻居　·　${pageNo+1} / ${count}</span><button id="before">上一页</button><button id="after">下一页</button></div>
 <div id="whyList">${slice.map((r,i)=>'<div class="extra" id="why'+i+'"><button class="tiny" data-near="'+i+'">'+refNo(i+1)+' · '+esc(r.doc.title)+'</button> <button class="tiny" data-open="'+i+'">精读</button> <button class="tiny" data-link="'+i+'">'+(related(d,r.doc)?'解除双链':'建立双链')+'</button><p>'+esc(r.why.join('、'))+'</p></div>').join('')}</div>
 <h3>手工关联其他文档</h3><div class="row"><input id="otherSearch" class="grow" type="search" placeholder="查找要关联的文档"><select aria-label="双链目标" class="grow" id="other"></select><button id="connect">建立双链</button></div>
 <small>手工链接仅保存在本机本库。移出库或不可用的资料不会出现在图中。</small></section>`;
 function changeCenter(v){if(!v)return;centerId=v.id;pageNo=0;libraryGraph();root.scrollTop=0}
 function fill(q,el,items){
   el.replaceChildren();
   for(const item of items)if(item.title.toLowerCase().includes(q.toLowerCase())){
     el.add(new Option(item.title,item.id));if(el.length===120)break;
   }
 }
 $('centerPick').onchange=()=>changeCenter(list[+$('centerPick').value]);
 $('centerSearch').oninput=e=>{
   const q=e.target.value.toLowerCase();const el=$('centerPick');
   el.replaceChildren(new Option('请选择匹配文档',''));
   for(let i=0;i<list.length&&el.length<121;i++)if(list[i].title.toLowerCase().includes(q))el.add(new Option(list[i].title,i));
   el.onchange=()=>{if(el.value!=='')changeCenter(list[+el.value])};
 };
 root.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>{
   const ids=bigTopics[+b.dataset.topic][1],el=$('centerPick');
   el.replaceChildren(new Option('选择主题中的文档 · '+ids.length+' 份',''),...ids.map(id=>new Option(directory.byId.get(id).title,id)));
   el.onchange=()=>changeCenter(directory.byId.get(el.value));el.focus();
 });
 $('graphKind').value=graphFilter;$('graphKind').onchange=e=>{graphFilter=e.target.value;pageNo=0;libraryGraph()};
 $('before').disabled=!pageNo;$('after').disabled=pageNo+1>=count;
 for(const [key,step] of [['before',-1],['after',1]])$(key).onclick=()=>{pageNo+=step;libraryGraph();root.scrollTop=0};
 const openDoc=row=>run('正在打开已保存的段落…',async()=>{active=await read(row);centerId=row.id;tab='read';render();msg('从全库图谱打开，未重新导入。')});
 $('openGraph').onclick=()=>openDoc(d);
 const toggle=row=>run('正在保存…',async()=>{if(row&&row!==d){await persistPair(d,row);libraryGraph()}});
 const refreshOther=()=>{
   fill($('otherSearch').value,$('other'),list.filter(v=>v!==d));$('other').onchange();
 };
 $('other').onchange=()=>{const v=directory.byId.get($('other').value);$('connect').disabled=!v;$('connect').textContent=v&&related(d,v)?'解除双链':'建立双链'};
 $('otherSearch').oninput=refreshOther;refreshOther();
 $('connect').onclick=()=>toggle(directory.byId.get($('other').value));
 root.querySelectorAll('[data-near]').forEach(b=>b.onclick=()=>changeCenter(slice[+b.dataset.near].doc));
 root.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openDoc(slice[+b.dataset.open].doc));
 root.querySelectorAll('[data-link]').forEach(b=>b.onclick=()=>toggle(slice[+b.dataset.link].doc));
 root.querySelectorAll('[data-node],[data-edge]').forEach(el=>{
   el.onclick=()=>{
     if(el.hasAttribute('data-node'))return +el.dataset.node?changeCenter(view[+el.dataset.node]):openDoc(d);
     const row=$('why'+el.dataset.edge);
     row.scrollIntoView({block:'center'});row.querySelector('button').focus();
   };
   el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.onclick()}};
 });
}
