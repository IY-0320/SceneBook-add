// 49차: 연필에서 삽화를 만화 · 웹툰으로 바꿀 때 '조용히 삽화로' 그려지는 길이 없는지, 경우의 수를 전부 돌려 봅니다.
// 예전 테스트의 가짜 AI는 늘 칸을 제대로 써 줬음 → 실제 AI처럼 칸을 빠뜨리거나, 다른 모양으로 쓰거나, 값이 틀리는 답을 넣음.
// 인자: 형식(manga|webtoon|comic|cuts) [경우 이름,…]  · 환경변수 PORT(기본 8000)
// AI 요청은 누를 때마다 1번을 넘으면 안 됨(횟수제 사용자).
// 결과 줄: 경우 | 그려진 형식 | AI 요청 수 | 알림.  '삽화로 그려짐' = 문제
const {chromium}=require('playwright');
const fmt=process.argv[2]||'manga',only=(process.argv[3]||'').split(',').filter(Boolean),port=process.env.PORT||8000;
// ai: 답을 차례로 고름(마지막 것을 되풀이). path: redraw=다시 그리기, rewrite=AI로 고쳐 쓰기 → 다시 그리기, detail=인물 배치 · 설정 → 생성
const CASES=[
 {name:'정상',ai:['good']},
 {name:'칸 빠뜨림(알리기만)',ai:['plain','good'],mustFail:true,asks:1},
 {name:'칸 글이 다른 이름',ai:['alias']},
 {name:'칸이 page 안에',ai:['nested']},
 {name:'칸이 객체 묶음',ai:['object']},
 {name:'인물 좌표 틀림',ai:['badxy']},
 {name:'장면 쪽 인물 너무 많음',ai:['crowd']},
 {name:'직접 고친 출력 규칙',ai:['good'],rules:true},
 {name:'고쳐 쓰기 뒤',ai:['good'],path:'rewrite'},
 {name:'고쳐 쓰기에서 칸 빠뜨림',ai:['plain','good'],path:'rewrite',asks:2},
 {name:'인물 배치 · 설정',ai:['good'],path:'detail'},
].filter(c=>!only.length||only.includes(c.name));
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:412,height:915}});
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message);});
 let sent=[];
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();sent.push(body);await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto(`http://127.0.0.1:${port}/`);await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1200);
 await p.evaluate(()=>{
   const orig=SillyTavern.getContext.bind(SillyTavern);window.asked=[];window.aiPlan=['good'];
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async({prompt})=>{const t=JSON.stringify(prompt);
     const kind=window.aiPlan[Math.min(window.asked.length,window.aiPlan.length-1)],told=/PAGE MODE/.test(t);
     window.asked.push({kind,told});
     const who=(extra={})=>({name:'Alice',action:'girl, pouring tea',x:.5,y:.5,...extra});
     const panels=[{text:'medium shot, Alice pours tea',characters:[who()]},{text:'close-up of a cup',characters:[]}];
     const base={camera:'from side',size:'portrait',prompt:'kitchen, morning light',after:2,evidence:'she pours the tea',characters:[]};
     // 칸 규칙을 못 받았으면 실제 AI처럼 칸 없이 씀
     const scene=!told||kind==='plain'?{...base,characters:[who()]}
       :kind==='alias'?{...base,panels:panels.map(({text,...rest})=>({description:text,...rest}))}
       :kind==='nested'?{...base,page:{grid:'2-stack',panels}}
       :kind==='object'?{...base,panels:{1:panels[0],2:panels[1]}}
       :kind==='badxy'?{...base,characters:[who({x:120,y:40})],panels}
       :kind==='crowd'?{...base,characters:Array.from({length:40},(_,i)=>who({name:`P${i}`})),panels}
       :{...base,panels};
     return JSON.stringify({scenes:[scene]});};return c;};});
 const reset=rules=>p.evaluate(async rules=>{
   document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(t=>t.remove());
   const c=SillyTavern.getContext();if(String(c.characterId)!=='0'){await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1000));}
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0];m.mes='First paragraph: you wake up.\n\nSecond paragraph: she pours the tea.';
   const job={id:'v1',url:'/user/images/autopic2/11111111-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene:{title:'',prompt:'p',after:2,characters:[]},plainScene:{title:'',prompt:'cottage kitchen',camera:'upper body',after:2,evidence:'',characters:[{name:'Alice',prompt:'girl, pouring tea',x:.5,y:.5}]},config:{model:'nai-diffusion-5-full',width:832,height:1216,steps:28,scale:5,style:'',negative:''},seed:1};
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'s1',anchor:{index:2,quote:'Second paragraph: she pours the tea.'},versions:[job],selected:0}]}}}};
   Object.assign(c.extensionSettings.autopic2,{placement:'auto',model:'nai-diffusion-5-full',pageFormat:'single',automatic:'off',maxScenes:3,analysisPrompt:''});
   if(rules)c.extensionSettings.autopic2_output_rules={analysis:'Write strict JSON. Keep every field short.'};else delete c.extensionSettings.autopic2_output_rules;
   c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();window.asked=[];},!!rules);
 const LABEL={cuts:'웹툰 컷',manga:'흑백 만화',comic:'컬러 만화',webtoon:'세로 웹툰',single:'삽화'};let bad=0;
 for(const c of CASES){
  sent=[];let line='';
  try{
   await reset(c.rules);await p.waitForTimeout(900);await p.evaluate(plan=>{window.aiPlan=plan;},c.ai);
   await p.locator('#chat .ap2-image-open').first().click({timeout:8000});await p.waitForTimeout(500);
   await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'수정'}).click({timeout:5000});await p.waitForTimeout(600);
   const qe=()=>p.locator('dialog.ap2-quick-edit').last();
   await qe().locator('section',{hasText:'그림 형식'}).locator('select').selectOption(fmt);await p.waitForTimeout(300);
   if(c.path==='rewrite'){await qe().locator('.ap2-quick-ask textarea').fill('더 밝게');await qe().getByRole('button',{name:'AI로 고쳐 쓰기'}).click();await p.waitForTimeout(1200);}
   if(c.path==='detail'){await qe().getByRole('button',{name:'인물 배치 · 설정'}).click();await p.waitForTimeout(1800);await p.locator('dialog.ap2-editor').last().getByRole('button',{name:'생성',exact:true}).click({timeout:8000});}
   else await qe().getByRole('button',{name:'다시 그리기'}).click();
   for(let i=0;i<24;i++){await p.waitForTimeout(200);if(await p.evaluate(()=>Object.values(SillyTavern.getContext().chat[0].extra.autopic2.views)[0].slots[0].versions.length>1||/그리지 않았습니다/.test(document.querySelector('#toast-container')?.textContent??'')))break;}await p.waitForTimeout(200);
  }catch(e){line=' 멈춤: '+e.message.split('\n')[0];}
  const r=await p.evaluate(()=>{const s=Object.values(SillyTavern.getContext().chat[0].extra.autopic2.views)[0].slots[0],j=s.versions.at(-1);
   return{n:s.versions.length,format:j.cut?'cuts':j.pageScene?.pageFormat??'single',asked:window.asked,toast:[...document.querySelectorAll('.toast')].map(t=>t.textContent.trim().replace(/\s+/g,' ')).filter(t=>/씬북|칸|형식|분석/.test(t))};});
  const drawn=r.n>1?r.format:'안 그림',ok=(c.mustFail?drawn==='안 그림'&&/그리지 않았습니다/.test(r.toast.join()):drawn===fmt)&&r.asked.length<=(c.asks??1);if(!ok)bad++;
  console.log(`${ok?'OK ':'✗  '} ${c.name} | ${LABEL[drawn]??drawn} | AI ${r.asked.length}번 ${r.asked.map(a=>`${a.kind}${a.told?'':'(칸 규칙 못 받음)'}`).join('→')} | 그림 ${sent.length}${sent.length?` "${sent.at(-1).scene.prompt.slice(0,40)}"`:''} | ${r.toast.slice(0,2).join(' / ').slice(0,170)}${line}`);
 }
 await reset(false);
 console.log(`${LABEL[fmt]}: ${CASES.length-bad}/${CASES.length} OK${errs.length?' · 오류 '+errs.join(' / '):''}`);
 await b.close();
})();
