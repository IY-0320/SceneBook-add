// 51차 테스트가 함께 쓰는 것: 가짜 AI · 가짜 NovelAI로 실리를 여는 함수 (st.mode = ok|drop|empty|html|{status,json}, st.slow = 그리는 시간)
const {chromium}=require("playwright");
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
exports.png=png;
// 진짜 서버처럼 정해진 칸만 돌려줌(server-plugin의 normalizeScene · 칸 정보 page는 서버에 안 남음)
const served=s=>Object.fromEntries(['title','prompt','camera','evidence','negative','after','finalPrompt','characters'].map(k=>[k,s?.[k]??({title:'삽화',characters:[],after:10000,finalPrompt:false}[k]??'')]));exports.served=served;
exports.open=async({w=400,h=850,touch=true,realImages=false,realJobs=false}={})=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,acceptDownloads:true});const p=await ctx.newPage();p.setDefaultTimeout(8000);
 const st={gens:[],mode:'ok',slow:0,jobs:[],deleted:[],saves:0,uploads:0};
 p.on('pageerror',e=>{if(!/Internal S/.test(e.message))console.log('PAGEERROR',e.message);});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 if(!realJobs)await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:st.jobs}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const x=r.request().postDataJSON();st.gens.push(x);const mode=st.mode;if(st.slow)await new Promise(q=>setTimeout(q,st.slow));
  const job={id:x.id,url:`/user/images/autopic2/${x.id}.png`,status:'done',created:Date.now(),scene:served(x.scene),config:x.config,...(x.edit?{edit:{mode:x.edit.mode,source:x.edit.source}}:{}),seed:x.config.seed===-1?7:x.config.seed};
  if(mode==='drop'){st.jobs.unshift(job);return r.abort('connectionreset');}
  if(mode==='empty')return r.fulfill({status:200,body:''});
  if(mode==='html')return r.fulfill({status:502,contentType:'text/html',body:'<html>Bad gateway</html>'});
  if(typeof mode==='object')return r.fulfill({status:mode.status,json:mode.json});
  st.jobs.unshift(job);await r.fulfill({json:job}).catch(()=>{});});
 if(!realImages)await p.route('**/user/images/autopic2/**',r=>st.deleted.includes(new URL(r.request().url()).pathname)?r.fulfill({status:404,body:''}):r.fulfill({contentType:'image/png',body:st.image??png}));
 await p.route('**/api/images/delete',async r=>{st.deleted.push('/'+r.request().postDataJSON().path);await r.fulfill({json:{ok:true}});});
 await p.route('**/api/images/upload',async r=>{st.uploads++;const n=String(st.uploads).padStart(12,'0');await r.fulfill({json:{path:`/user/images/autopic2/99999999-0000-4000-8000-${n}.png`}});});
 p.on('request',r=>{if(/api\/chats\/save/.test(r.url()))st.saves++;});
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1200);
 await p.evaluate(async()=>{const orig=SillyTavern.getContext.bind(SillyTavern);window.asks=[];window.aiReply=null;
  SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async o=>{window.asks.push(typeof o.prompt==='string'?o.prompt:JSON.stringify(o.prompt));const r=typeof window.aiReply==='function'?await window.aiReply(o):window.aiReply;return r??JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:'ai room '+window.asks.length,after:1,evidence:'',characters:[]}]});};return c;};
  window.w=t=>new Promise(r=>setTimeout(r,t));window.X='/scripts/extensions/third-party/SceneBook-add/';window.toasts=[];
  for(const k of['info','error','success','warning']){const f=toastr[k];toastr[k]=function(m,...a){window.toasts.push(k+': '+m);return f.call(this,m,...a);};}
  const c=SillyTavern.getContext();await c.selectCharacterById(0);await w(1200);window.core=await import(X+'plugin/core.mjs');
  Object.assign(c.extensionSettings.autopic2,{placement:'inline',pageFormat:'single',model:'nai-diffusion-5-full',automatic:'off',photos:'off',maxScenes:3,presets:[],every:1,planSource:'reply',promptInjection:true,library:[],characterVisuals:{},budgetGuard:true,references:[]});
  window.job=(id,o={})=>({id,url:`/user/images/autopic2/${id}.png`,status:'done',created:Date.now(),scene:{title:'',prompt:'old scene',camera:'',negative:'',evidence:'',after:1,characters:[]},plainScene:{title:'',prompt:'old scene',camera:'',negative:'',after:1,evidence:'',characters:[]},config:{width:832,height:1216,model:'nai-diffusion-5-full',steps:23,scale:7,sampler:'k_euler_ancestral',scheduler:'karras',cfgRescale:0,style:'',negative:'',quality:false,seed:1,budgetGuard:true,transparent:false,references:[],useCoords:true,useOrder:true},seed:1,...o});
  window.uid=n=>`11111111-1111-4111-8111-${String(n).padStart(12,'0')}`;
  window.put=async(mes,slots=[],o={})=>{const c=SillyTavern.getContext();c.chat.splice(0,c.chat.length,{name:c.name2,is_user:false,is_system:false,send_date:new Date().toISOString(),mes,swipes:[mes],swipe_id:0,swipe_info:[{extra:{}}],extra:{autopic2:{schema:1,id:'x',views:{[core.sourceKey(mes,0)]:{source:mes,draft:[],slots:slots.map((s,i)=>({id:'s'+i,anchor:{index:1,quote:mes.split('\n\n')[0]},selected:0,...s})),...o}}}}});await c.saveChat();await c.reloadCurrentChat();await w(900);};
  // a reply arriving as from the main AI, non streaming
  window.reply=async(mes,type='normal')=>{const c=SillyTavern.getContext(),E=c.eventTypes,S=c.eventSource;await S.emit(E.GENERATION_STARTED,type,{},false);await S.emit(E.GENERATION_AFTER_COMMANDS,type,{},false);
   const m={name:c.name2,is_user:false,is_system:false,send_date:new Date().toISOString(),mes,swipes:[mes],swipe_id:0,swipe_info:[{extra:{}}],extra:{}};c.chat.push(m);const i=c.chat.length-1;
   await S.emit(E.MESSAGE_RECEIVED,i,type);c.addOneMessage(m);await S.emit(E.CHARACTER_MESSAGE_RENDERED,i,type);await S.emit(E.GENERATION_ENDED,c.chat.length);await w(600);return i;};
  window.shot=(i=0)=>[...document.querySelectorAll(`#chat .mes[mesid="${i}"] .mes_text > *, #chat .mes[mesid="${i}"] .mes_text figure`)].filter((x,k,a)=>a.indexOf(x)===k).map(x=>x.tagName==='FIGURE'?`[${x.className.replace(/ap2-/g,'')}${x.innerText?': '+x.innerText.replace(/\s+/g,' ').slice(0,120):''}]`:x.innerText.slice(0,30));
 });
 return{b,p,st,close:()=>b.close()};};
