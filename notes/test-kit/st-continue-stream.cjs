// 47차: 진짜 스트리밍 이어쓰기(Continue). 답변 AI 응답만 가짜로 조금씩 흘려보냄. 쓰는 동안 그림이 깜빡이지 않는지(다시 붙이는 횟수),
// 끝나면 있던 그림이 남고 새 지시의 그림이 하나 더 생기는지, 중간에 멈춰도 그림이 돌아오는지. 끝나면 되돌립니다. 인자: 없음
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:412,height:915}});p.setDefaultTimeout(8000);const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 let draws=0;await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();draws++;await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto('http://127.0.0.1:8000/',{timeout:60000});await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 const saved=await p.evaluate(async()=>{const c=SillyTavern.getContext(),st=await import('/script.js'),oai=await import('/scripts/openai.js');window.__st=st;window.__wait=t=>new Promise(r=>setTimeout(r,t));
   await c.selectCharacterById(0);await __wait(1500);const s=c.extensionSettings.autopic2,old={chat:JSON.parse(JSON.stringify(c.chat)),s:JSON.parse(JSON.stringify(s)),api:st.main_api,stream:oai.oai_settings.stream_openai,src:oai.oai_settings.chat_completion_source};
   Object.assign(s,{placement:'inline',pageFormat:'single',maxScenes:3,automatic:'generate',model:'nai-diffusion-5-full',planSource:'reply',promptInjection:true,every:1,photos:'off'});
   $('#main_api').val('openai').trigger('change');oai.oai_settings.stream_openai=true;oai.oai_settings.chat_completion_source='openai';
   const real=window.fetch;window.fetch=async(url,opt)=>{if(!String(url?.url??url).includes('/api/backends/chat-completions/generate'))return real(url,opt);
     const parts=window.__parts,enc=new TextEncoder();window.__calls=(window.__calls??0)+1;
     return new Response(new ReadableStream({async start(ctl){opt?.signal?.addEventListener('abort',()=>{try{ctl.error(new DOMException('Aborted','AbortError'));}catch{}});for(const t of parts){await __wait(60);try{ctl.enqueue(enc.encode(`data: ${JSON.stringify({choices:[{index:0,delta:{content:t}}]})}\n\n`));}catch{return;}}try{ctl.enqueue(enc.encode('data: [DONE]\n\n'));ctl.close();}catch{}}}),{status:200,headers:{'Content-Type':'text/event-stream'}});};
   window.__core=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   window.__ready=async()=>{const mes='첫 문단.\n\n둘째 문단.',cfg={width:832,height:1216,model:'nai-diffusion-5-full',steps:28,scale:5,style:'',negative:''},scene={title:'',prompt:'x',after:1,characters:[]};
     c.chat.splice(0,c.chat.length,{name:c.name2,is_user:false,is_system:false,send_date:new Date().toISOString(),mes:'인사',extra:{}},{name:c.name1,is_user:true,is_system:false,send_date:new Date().toISOString(),mes:'안녕',extra:{}},{name:c.name2,is_user:false,is_system:false,send_date:new Date().toISOString(),mes,swipes:[mes],swipe_id:0,swipe_info:[{extra:{}}],extra:{autopic2:{schema:1,id:'y',views:{[__core.sourceKey(mes,0)]:{source:mes,draft:[],slots:[{id:'s1',anchor:{index:1,quote:'첫 문단.'},versions:[{id:'old',url:'/user/images/autopic2/11111111-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene,plainScene:scene,config:cfg,seed:1}],selected:0}],automatic:{source:mes,status:'queued'},injected:{found:true,raw:'',value:null}}}}}});
     await c.saveChat();await c.reloadCurrentChat();await __wait(1200);st.setOnlineStatus('Valid');};
   window.__state=()=>({그림:[...document.querySelectorAll('#chat .mes[mesid="2"] figure.ap2-figure:not(.ap2-pending) img')].map(x=>({1:'예전',2:'새'})[(x.getAttribute('src')||'').split('/').pop()[0]]),글끝:document.querySelector('#chat .mes[mesid="2"] .mes_text').textContent.replace(/\s+/g,' ').trim().slice(-12)});
   return old;});
 let bad=0;const ok=(l,g,w)=>{const s=JSON.stringify(g)===JSON.stringify(w);if(!s)bad++;console.log(s?'✓':'✗',l,'→',JSON.stringify(g),s?'':`(기대 ${JSON.stringify(w)})`);};
 const run=async stop=>{draws=0;await p.evaluate(()=>__ready());return p.evaluate(async stop=>{
     window.__parts=['\n\n셋째 ','문단이 ','이어진다. ',...Array.from({length:14},(_,i)=>`말${i} `),...(stop?Array.from({length:40},()=>'더 '):[]),'끝.',...(stop?[]:['\n\n<!--scene','book\n{"scenes":[{"title":"","prompt":"new moment","after":3,"evidence":"셋째 문단이","characters":[]}]}\n-->'])];
     let puts=0;const mo=new MutationObserver(l=>{for(const m of l)for(const n of m.addedNodes)if(n.nodeType===1&&n.matches?.('figure.ap2-figure')&&!n.matches('.ap2-pending'))puts++;});mo.observe(document.querySelector('#chat'),{childList:true,subtree:true});
     const calls=window.__calls??0,g=__st.Generate('continue').catch(e=>String(e));await __wait(900);const mid={붙인횟수:puts,쓰는중:!!SillyTavern.getContext().streamingProcessor&&!SillyTavern.getContext().streamingProcessor.isFinished};
     if(stop)SillyTavern.getContext().stopGeneration();await Promise.race([g,__wait(6000)]);await __wait(2500);mo.disconnect();return{요청:window.__calls-calls,mid,...__state(),지시남음:SillyTavern.getContext().chat[2].mes.includes('scenebook')};},stop);};
 try{
  let r=await run(false);console.log('쓰는 중',JSON.stringify(r.mid),'| 글 끝',r.글끝,'| 가짜 AI 요청',r.요청);ok('이어쓰기 끝난 뒤',{그림:r.그림,새로그림:draws,지시남음:r.지시남음},{그림:['예전','새'],새로그림:1,지시남음:false});ok('쓰는 동안 그림을 다시 붙인 횟수',{쓰는중:r.mid.쓰는중,붙인횟수:r.mid.붙인횟수},{쓰는중:true,붙인횟수:0});
  r=await run(true);console.log('멈춤 · 글 끝',r.글끝);ok('중간에 멈춘 뒤',{그림:r.그림,새로그림:draws},{그림:['예전'],새로그림:0});
 }catch(e){bad++;console.log('✗ 멈춤',e.message.split('\n')[0]);}
 await p.evaluate(async v=>{const c=SillyTavern.getContext(),oai=await import('/scripts/openai.js');c.chat.splice(0,c.chat.length,...v.chat);Object.assign(c.extensionSettings.autopic2,v.s);oai.oai_settings.stream_openai=v.stream;oai.oai_settings.chat_completion_source=v.src;$('#main_api').val(v.api).trigger('change');c.saveSettingsDebounced();await c.saveChat();await __wait(2000);},saved);
 console.log(logs.join('\n')||'오류 없음');console.log(bad?`실패 ${bad}`:'통과');await b.close();
})();
