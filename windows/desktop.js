function windowsModes84(){
 scopeTagLabel();
 const c=config;
 $('work').innerHTML=`<section class="card settings"><div class="row split"><span class="tag">当前知识库 · ${esc(c.name)}</span><small>新库默认仅本机</small></div>
 <h2>轻量运行</h2><p>管理资料、索引、图谱和科研绘图无需加载大模型。主聊天与 AI 选读只用本机模型。</p>
 <div class="row"><label class="grow">文字问答<select id="choice"><option value="off">无模型 · 仅整理和检索</option><option value="auto">自动 · 原有 27B / Muse</option><option value="q4">Qwen3.5-4B　2.74 GB　${c.q4?'已安装':'待安装'}</option><option value="q9">Qwen3.5-9B　5.68 GB　${c.q9?'已安装':'待安装'}</option></select></label>
 <label>空闲释放<select id="idle">${[1,5,15,30].map(n=>'<option value="'+n+'">'+n+' 分钟</option>').join('')}</select></label></div>
 <div class="row"><small class="grow" id="modelState">${esc(c.state)}</small><button id="release">立即释放模型</button></div>
 <div id="compact" hidden><p>小模型为纯文字 GGUF，图片与视频请切回自动。数字为权重大小，运行需额外内存。先查看使用指南中的模型许可。</p>
 <div class="row"><button id="offline">从文件夹安装</button><button id="download">联网下载所选小模型</button></div></div>
 </section><section class="card settings"><h2>本库隐私权限</h2>
 <select id="policy" aria-label="知识库外发权限"><option value="local">仅本机 · 禁止外发</option><option value="lan">允许指定局域网模型 · 每次确认</option><option value="cloud">允许指定 HTTPS 云端 API · 每次确认</option></select>
 <div id="endpoint" hidden><p>兼容 Chat Completions 的完整地址，须以 /v1/chat/completions 结尾。局域网限私有 IPv4 或 127.0.0.1。云端限 HTTPS 域名。</p>
 <input id="address" aria-label="接口地址" autocomplete="off" maxlength="400" placeholder="https://api.example.org/v1/chat/completions">
 <input id="remoteModel" aria-label="服务模型名" autocomplete="off" maxlength="120" placeholder="服务提供的模型名">
 <label id="shareMcp"><input type="checkbox" id="mcp">另允许 MCP 经选段和确认后共享文字</label></div>
 <small>权限与地址按库保存在本机。独立问答只发送确认的文字和模型名。不会附带历史、文件、图库或 Zotero 笔记。下载模型及连接本机 Zotero 需要另行点击。</small>
 <div class="row"><button class="primary" id="apply">保存本库设置</button><button id="localOnly">恢复仅本机</button></div></section>
 <section class="card settings" id="remoteBox" hidden><h2>单次问答 · 发送前核对</h2>
 <p class="warn">服务方可能记录或转发内容。HTTP 为明文，不能携带密钥。请去除患者信息与其他敏感内容。</p>
 <small id="serverLabel"></small><textarea id="message" maxlength="6000" rows="6" placeholder="输入本次问题，发送前可删改，不会自动附加资料"></textarea>
 <div class="row"><button id="attachExcerpt">追加当前精读中的一段</button><button id="mask">遮盖邮箱与常见号码</button></div>
 <small>仅作初步遮盖，姓名和其他信息仍需人工核对。</small>
 <input id="secret" type="password" aria-label="本次密钥" placeholder="本次 API 密钥（可选，仅 HTTPS，不保存）" autocomplete="new-password" maxlength="1024">
 <button id="sendOnce" class="primary">核对并发送一次…</button><p id="answer"></p></section>`;
 for(const k of ['choice','idle','address','remoteModel','policy'])$(k).value=c[k]??'';
 $('mcp').checked=!!c.mcp;
 function changed(){
   const policy=$('policy').value;
   $('shareMcp').hidden=policy!=='cloud';
   $('endpoint').hidden=policy==='local';
   $('compact').hidden=!['q4','q9'].includes($('choice').value);
   $('remoteBox').hidden=policy==='local'||policy!==c.policy||$('address').value!==c.address||$('remoteModel').value!==c.remoteModel;
   if($('remoteBox').hidden){$('secret').value='';$('message').value='';$('answer').textContent=''}
 }
 for(const k of ['choice','policy','address','remoteModel'])$(k).oninput=changed;
 changed();
 $('serverLabel').textContent=(c.policy==='lan'?'局域网':'HTTPS')+' · '+c.address+' · '+c.remoteModel;
 const savePref=()=>run('正在保存…',async()=>{
   config=await nativeRequest('preferences',{policy:$('policy').value,choice:$('choice').value,idle:+$('idle').value,address:$('address').value.trim(),remoteModel:$('remoteModel').value.trim(),mcp:$('mcp').checked});
   modePanel();msg('已保存。模型按需加载，独立问答每次需要确认。');
 });
 $('apply').onclick=savePref;
 $('localOnly').onclick=()=>{$('policy').value='local';changed();savePref()};
 $('release').onclick=()=>run('正在释放…',async()=>{
   const r=await nativeRequest('release');$('modelState').textContent=r.state;msg('已请求释放自有模型，不会删除权重。');
 });
 for(const how of ['offline','download'])$(how).onclick=()=>run('正在安装或核验小模型，请保持窗口打开…',async()=>{
   config=await nativeRequest('compact',{how,choice:$('choice').value});$('modelState').textContent='安装完成，点保存本库设置即可使用。';msg('校验通过，尚未加载模型。');
 });
 $('attachExcerpt').disabled=mode!=='local'||!active?.parts?.length;
 $('attachExcerpt').onclick=()=>{
   const choices=active.parts.filter(r=>r.kind!=='note');
   const div=document.createElement('div');div.className='excerpt';
   const field=document.createElement('select');field.setAttribute('aria-label','选择段落');
   choices.forEach((r,i)=>field.add(new Option('['+(i+1)+'] '+clip(r.text,60),i)));
   const ok=document.createElement('button');ok.textContent='仅追加这一段';
   ok.onclick=()=>{$('message').value=clip($('message').value+'\n'+choices[+field.value].text,6000);div.remove()};
   div.append(field,ok);$('message').after(div);
 };
 $('mask').onclick=()=>{$('message').value=$('message').value.replace(/[\w.+-]+@[\w.-]+\.[\w-]+/g,'[邮箱]').replace(/\d{7,}[Xx]?/g,'[号码]')};
 $('sendOnce').onclick=()=>run('等待本机确认…',async()=>{
   const text=$('message').value;
   if(!text.trim())throw Error('请输入需要发送的文字');
   const secret=$('secret').value;$('secret').value='';
   if(secret&&!c.address.startsWith('https://'))throw Error('HTTP 不能发送密钥');
   $('answer').textContent='';
   const result=await nativeRequest('remote',{text,secret,policy:c.policy,address:c.address,remoteModel:c.remoteModel});
   $('answer').textContent=result;msg('单次请求结束。离开此页面后不保留内容。');
 });
}

// WebView2 exposes only the per-library display name store. No file operations.
function windowsNames84(){
 for(const d of list)d.displayName84=desk.state.displayNames84?.[d.id]||''
}
async function windowsSetup84(){
 desk.state.displayNames84=await nativeRequest('deskLoad');
 document.body.insertAdjacentHTML('beforeend','<dialog id="deskDialog"><div class="row split"><h2 id="deskHeading"></h2><button id="deskClose">完成</button></div><div id="deskBody"></div><small id="deskErr" role="status"></small><div id="deskButtons" class="row"></div></dialog>');
 $('deskClose').onclick=()=>$('deskDialog').close();
 const rename=desk.button('一键重命名',()=>{
   if(working)return;
   const picks=list.filter(d=>checked.has(d.id));
   if(!picks.length||picks.length>10000)return msg('每次请勾选 1 至 10000 篇文献。');
   library55.names84(picks.map(d=>({...d,name:d.title,protected:true,frontTitle84:d.key?'':frontTitle84(d.sample)})))
 });
 rename.id='rename84';
 $('paperActions').after(rename);
 rename.hidden=true;
 new MutationObserver(()=>rename.hidden=$('paperActions').hidden).observe($('paperActions'),{attributes:true,attributeFilter:['hidden']})
}
