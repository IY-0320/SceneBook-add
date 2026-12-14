// 수동 생성 창(그냥 · 드래그)에서 '웹툰 컷'을 골라 그린 뒤, 그림 위 재생성 아이콘을 누르면 웹툰 컷으로 다시 그리는지(그림 설정은 삽화).
// (고치기 전: 창에서 고른 형식이 그 자리에 기억되지 않아 재생성이 설정 형식 = 삽화로 그림) 끝나면 첫 메시지와 설정을 되돌립니다.
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true});const p=await ctx.newPage();
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 const sent=[];await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();sent.push(body.scene?.page?'칸 있는 그림(웹툰 컷)':'삽화');await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 const saved=await p.evaluate(async()=>{const orig=SillyTavern.getContext.bind(SillyTavern);window.asks=0;
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async()=>{window.asks++;return JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:'hill bench',after:2,evidence:'二人は丘の上',characters:[],panels:[{text:'two on a bench',characters:[]},{text:'sunset close-up',characters:[]}]}]});};return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const s=c.extensionSettings.autopic2,keys=['placement','pageFormat','cutLayout','maxScenes','automatic','model'];const old={mes:c.chat[0].mes,extra:JSON.parse(JSON.stringify(c.chat[0].extra??{})),s:Object.fromEntries(keys.map(k=>[k,s[k]]))};
   const m=c.chat[0];m.mes='朝の冷たい空気だった。\n\n二人は丘の上のベンチに腰を下ろした。\n\n夕焼けがゆっくりと沈んでいった。';delete m.extra?.autopic2;if(m.extra)delete m.extra.display_text;
   Object.assign(s,{placement:'inline',pageFormat:'single',cutLayout:'stack',maxScenes:1,automatic:'off',model:'nai-diffusion-5-full'});c.saveSettingsDebounced();
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));return old;});
 const d=p.locator('dialog.ap2-manual');
 const drawCuts=async()=>{await d.getByRole('radio',{name:'AI가 장면 쓰기'}).click().catch(()=>{});await d.getByRole('radio',{name:'웹툰 컷',exact:true}).click();await d.getByRole('button',{name:'생성'}).click();await p.waitForTimeout(5000);};
 const regen=async()=>{const before=await p.evaluate(()=>window.asks);await p.evaluate(()=>{const f=[...document.querySelectorAll('#chat .mes[mesid="0"] .ap2-figure')].at(-1);f.querySelector('.ap2-image-actions button[aria-label="재생성"]').click();});await p.waitForTimeout(4500);return p.evaluate(n=>window.asks-n,before);};
 // 1) 그냥 수동 생성
 await p.evaluate(()=>document.querySelector('#chat .mes[mesid="0"] .ap2-mes-button.fa-wand-magic-sparkles').click());await p.waitForTimeout(700);
 await drawCuts();console.log('수동 생성(웹툰 컷) →',sent.at(-1));
 let n=await regen();console.log('재생성 →',sent.at(-1),'| AI 요청',n);
 // 2) 드래그해서 그리기
 await p.evaluate(()=>{const ps=[...document.querySelectorAll('#chat .mes[mesid="0"] .mes_text p')];const t=ps[2].firstChild;const r=document.createRange();r.setStart(t,0);r.setEnd(t,6);const s=getSelection();s.removeAllRanges();s.addRange(r);});await p.waitForTimeout(600);
 await p.locator('.ap2-plus-seldraw').tap();await p.waitForTimeout(700);
 await drawCuts();console.log('드래그 그리기(웹툰 컷) →',sent.at(-1));
 n=await regen();console.log('재생성 →',sent.at(-1),'| AI 요청',n);
 console.log('설정 형식은 그대로 삽화',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.pageFormat));
 await p.evaluate(async v=>{const c=SillyTavern.getContext();getSelection().removeAllRanges();const m=c.chat[0];m.mes=v.mes;m.extra=v.extra;Object.assign(c.extensionSettings.autopic2,v.s);c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
