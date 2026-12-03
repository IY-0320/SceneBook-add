// 연필에서 고른 형식이 새로고침 뒤 재생성에도 쓰이는지, 형식을 바꾸면 그 자리의 예전 지시가 연필 창에 채워지는지.
// 인자: 형식(webtoon|cuts), 스크린샷 폴더
const {chromium}=require('playwright');const path=require('path');
const fmt=process.argv[2]||'webtoon',out=process.argv[3]||'.';
(async()=>{
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1100,height:900}});
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 const sent=[];
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();sent.push(body);await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 const fake=()=>p.evaluate(()=>{
   const orig=SillyTavern.getContext.bind(SillyTavern);window.asked=window.asked??0;
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async({prompt})=>{const t=JSON.stringify(prompt);window.asked++;const page=/PAGE MODE|panels/.test(t);
     return JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:page?'kitchen, shared':'AI 새 삽화 장면',after:2,evidence:'she pours the tea',characters:page?[]:[{name:'Alice',action:'girl, new'}],...(page?{panels:[{text:'Alice pours tea',characters:[{name:'Alice',action:'girl, pouring tea',x:.5,y:.5}]},{text:'cup close-up',characters:[]}]}:{})}]});};return c;};});
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await fake();
 await p.evaluate(async()=>{
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0];m.mes='First paragraph: you wake up.\n\nSecond paragraph: she pours the tea.';
   const plainScene={title:'',prompt:'예전 삽화 지시 cottage kitchen',camera:'upper body',after:2,evidence:'',characters:[{name:'Alice',prompt:'girl, pouring tea, old'}]};
   const job={id:'v1',url:'/user/images/autopic2/11111111-1111-4111-8111-111111111111.png',status:'done',created:new Date().toISOString(),scene:{title:'',prompt:'p',after:2,characters:[]},plainScene,config:{model:'nai-diffusion-5-full',width:832,height:1216,steps:28,scale:5,style:'',negative:''},seed:1};
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'s1',anchor:{index:2,quote:'Second paragraph: she pours the tea.'},versions:[job],selected:0}]}}}};
   const s=c.extensionSettings.autopic2;Object.assign(s,{placement:'auto',model:'nai-diffusion-5-full',pageFormat:'single',automatic:'off'});
   c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();});
 await p.waitForTimeout(2000);
 const info=()=>p.evaluate(()=>{const m=SillyTavern.getContext().chat[0];const s=Object.values(m.extra.autopic2.views)[0].slots[0];const j=s.versions[s.selected];return{versions:s.versions.length,format:j.cut?'cuts':j.pageScene?.pageFormat??'single',prompt:(j.plainScene??j.pageScene)?.prompt,picked:s.plusFormat??''};});
 const ai=()=>p.evaluate(()=>window.asked);
 const pencil=async()=>{await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(700);await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'수정'}).click();await p.waitForTimeout(900);return p.locator('dialog.ap2-quick-edit').last();};
 const regenIcon=async label=>{const a=await ai();sent.length=0;const f=p.locator('#chat .ap2-figure').first();await f.hover();await f.locator('.ap2-image-actions button[aria-label="재생성"]').click();await p.waitForTimeout(4000);console.log(label,'| AI',await ai()-a,'| 그림',sent.length,'|',JSON.stringify(await info()));};
 // 1. 연필 → 웹툰
 let qe=await pencil();await qe.locator('section',{hasText:'그림 형식'}).locator('select').selectOption(fmt);await p.waitForTimeout(500);
 qe=p.locator('dialog.ap2-quick-edit').last();
 let a=await ai();await qe.getByRole('button',{name:'다시 그리기'}).click();await p.waitForTimeout(4500);
 console.log('연필',fmt,'| AI',await ai()-a,'|',JSON.stringify(await info()));
 // 2. 새로고침 뒤 재생성
 await p.reload();await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);await fake();
 await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);});await p.waitForTimeout(2000);
 console.log('새로고침 뒤 저장된 값',JSON.stringify(await info()));
 await regenIcon('새로고침 뒤 채팅 재생성');
 a=await ai();await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(700);await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'재생성'}).click();await p.waitForTimeout(4000);
 console.log('큰 그림 재생성 | AI',await ai()-a,'|',JSON.stringify(await info()));
 // 3. 연필에서 삽화 고르기 → 예전 삽화 지시가 창에 채워지는지
 qe=await pencil();await qe.locator('section',{hasText:'그림 형식'}).locator('select').selectOption('single');await p.waitForTimeout(800);
 qe=p.locator('dialog.ap2-quick-edit').last();
 console.log('연필 창 수',await p.locator('dialog.ap2-quick-edit[open]').count(),'| 형식 칸',await qe.locator('section',{hasText:'그림 형식'}).locator('select').inputValue(),'| 장면 칸',JSON.stringify((await qe.locator('textarea').evaluateAll(t=>t.map(x=>x.value))).filter(v=>/예전|old/.test(v))));
 await p.screenshot({path:path.join(out,'reuse-pencil.png')});
 a=await ai();sent.length=0;await qe.getByRole('button',{name:'다시 그리기'}).click();await p.waitForTimeout(4000);
 console.log('예전 삽화 지시로 다시 그림 | AI',await ai()-a,'| 크기',sent[0]?`${sent[0].config.width}x${sent[0].config.height}`:'','|',JSON.stringify(await info()));
 await regenIcon('삽화로 고른 뒤 재생성');
 // 4. 다시 웹툰 고르기 → 예전 웹툰 지시
 qe=await pencil();await qe.locator('section',{hasText:'그림 형식'}).locator('select').selectOption(fmt);await p.waitForTimeout(800);qe=p.locator('dialog.ap2-quick-edit').last();
 console.log('웹툰 고른 뒤 칸 수',await qe.locator('.ap2-quick-panel').count());
 a=await ai();await qe.getByRole('button',{name:'다시 그리기'}).click();await p.waitForTimeout(4000);
 console.log('예전 웹툰 지시로 다시 그림 | AI',await ai()-a,'|',JSON.stringify(await info()));
 console.log(logs.join('\n'));await b.close();
})();
