// 씬북+ 새 기능 확인: 프리셋 고르기 팝업(검색·★)·상한 없음, 프리셋 · 백업 검색, 이미지 읽기의 프리셋 삭제·투명 배경,
// 갤러리 숨긴 그림 다시 보기, 재생성 · 연필에서 그림 형식 따르기. 인자: 스크린샷 폴더, NovelAI 메타데이터 PNG 경로
// 이미지 폴더에 11111111-…, 22222222-… .png 가 있어야 합니다.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const out=process.argv[2]||'.',naiPng=process.argv[3];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:900}});
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 const sent=[];
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();sent.push(body);await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{
   const orig=SillyTavern.getContext.bind(SillyTavern);window.asked=[];
   // 가짜 장면 쓰기 AI: 만화·웹툰 칸을 달라고 하면 칸 2개, 아니면 보통 장면
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async({prompt})=>{const text=JSON.stringify(prompt);window.asked.push(text);const page=/panel/i.test(text);
     return JSON.stringify({scenes:[{camera:'from side, upper body',size:'portrait',prompt:'cottage kitchen, warm light',characters:[{name:'Alice',action:'girl, pouring tea, smile',outfit:'apron',x:.5,y:.5}],...(page?{panels:[{text:'Alice pours tea',characters:[{name:'Alice',action:'girl, pouring tea'}]},{text:'close-up of the cup',characters:[]}]}:{})}]});};return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0];m.mes='First paragraph: you wake up.\n\nSecond paragraph: she pours the tea.';
   const job=(id,u,seed)=>({id,url:`/user/images/autopic2/${u}.png`,status:'done',created:new Date(Date.now()-seed*1000).toISOString(),scene:{title:'',prompt:'p',after:2,characters:[{name:'Alice',prompt:'girl'}]},plainScene:{title:'',prompt:'cottage kitchen',camera:'upper body',after:2,evidence:'',characters:[{name:'Alice',prompt:'girl, pouring tea'}]},config:{model:'nai-diffusion-5-full',width:832,height:1216,steps:28,scale:5,style:'',negative:''},seed});
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'s1',anchor:{index:2,quote:'',source:m.mes},versions:[job('v1','11111111-1111-4111-8111-111111111111',1)],selected:0}]}}}};
   const s=c.extensionSettings.autopic2;s.placement='end';s.model='nai-diffusion-5-full';s.pageFormat='single';s.automatic='off';
   s.presets=Array.from({length:40},(_,i)=>({name:`프리셋 ${i+1}`,config:{model:i%2?'nai-diffusion-5-full':'nai-diffusion-4-5-full',steps:28,style:`style ${i+1} tag`,negative:'lowres',look:''}}));
   c.extensionSettings.autopic2_active_style='';c.extensionSettings.autopic2_preset_favorites=[];c.extensionSettings.autopic2_hidden_jobs=['v1'];c.extensionSettings.autopic2_deleted_files=[];
   c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();});
 await p.waitForTimeout(2000);
 const st=()=>p.evaluate(()=>{const c=SillyTavern.getContext(),s=c.extensionSettings;return{presets:s.autopic2.presets.length,active:s.autopic2_active_style,fav:s.autopic2_preset_favorites,style:s.autopic2.style};});
 const d=p.locator('dialog.ap2-studio'),page=d.locator('.ap2-page:not([hidden])');
 const tab=async t=>{await d.locator('.ap2-nav .ap2-nav-item',{hasText:t}).first().click();await p.waitForTimeout(600);};
 const picker=()=>p.locator('dialog.ap2-plus-picker').last();
 console.log('40개 저장됨',(await st()).presets);
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(800);

 // 1. 시작 탭 빠른 선택 팝업: 검색 · ★ · 고르기
 await page.locator('.ap2-plus-chooser button').first().click();await p.waitForTimeout(400);
 console.log('팝업 줄 수',await picker().locator('.ap2-plus-picker-row').count());
 await picker().locator('.ap2-plus-picker-search').fill('프리셋 3');await p.waitForTimeout(200);
 console.log('"프리셋 3" 검색',await picker().locator('.ap2-plus-picker-name').allTextContents());
 await picker().locator('.ap2-plus-picker-row',{hasText:'프리셋 37'}).locator('.ap2-plus-picker-star').click();await p.waitForTimeout(200);
 await picker().locator('.ap2-plus-picker-search').fill('');await p.waitForTimeout(200);
 console.log('★ 뒤 첫 묶음',await picker().locator('.ap2-plus-picker-group').allTextContents(),(await picker().locator('.ap2-plus-picker-name').allTextContents()).slice(0,3));
 await p.screenshot({path:path.join(out,'plus-picker.png')});
 await picker().locator('.ap2-plus-picker-row',{hasText:'프리셋 37'}).locator('.ap2-plus-picker-main').click();await p.waitForTimeout(900);
 console.log('37 고른 뒤',JSON.stringify(await st()),'| 칸',await page.locator('.ap2-plus-chooser-name').first().textContent());
 // 2. 맨 위 프리셋 칸에서 이름 바꾸기 → ★·적용 중 유지
 await tab('그림 설정');console.log('그림 설정 맨 위',await page.locator('.ap2-plus-chooser-name').first().textContent());
 await page.getByRole('button',{name:'이름 바꾸기'}).click();await p.waitForTimeout(300);
 const ask=p.locator('dialog.ap2-compact').last();await ask.locator('input').fill('수채화 37');await ask.getByRole('button',{name:'저장'}).click();await p.waitForTimeout(900);
 console.log('이름 바꾼 뒤',JSON.stringify(await st()));
 // 3. 프리셋 · 백업: 평소 ★·적용 중만, 검색은 전체, 전체 보기, 줄의 ★
 await page.locator('summary',{hasText:'프리셋 · 백업'}).click();await p.waitForTimeout(300);
 const rows=page.locator('.ap2-preset-row'),names=()=>rows.evaluateAll(r=>r.map(x=>x.querySelector(':scope > span').textContent));
 console.log('백업 평소',JSON.stringify(await names()));
 const menuItem=async re=>{await page.locator('.ap2-plus-backup-top .ap2-menu-trigger').click();await p.waitForTimeout(150);const b=p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:re});const t=await b.textContent();await b.click();await p.waitForTimeout(200);return t;};
 console.log('전체 보기 메뉴',await menuItem(/전체 보기/),'→ 줄 수',await rows.count());
 console.log('메뉴',await menuItem(/즐겨찾기만 보기/),'→ 줄 수',await rows.count());
 const bs=page.locator('input.ap2-plus-picker-search').last();await bs.fill('수채화');await p.waitForTimeout(200);
 console.log('백업 "수채화" 검색',JSON.stringify(await names()));
 await rows.filter({hasText:'수채화'}).first().locator('.ap2-plus-backup-star').click();await p.waitForTimeout(200);
 await bs.fill('');await p.waitForTimeout(200);console.log('★ 누른 뒤 평소',JSON.stringify(await names()),'즐겨찾기',JSON.stringify((await st()).fav));
 await rows.filter({hasText:'수채화'}).first().locator('.ap2-plus-backup-star').click();await p.waitForTimeout(200);console.log('★ 끈 뒤 평소',JSON.stringify(await names()));
 // 4. 이미지 읽기: 프리셋 삭제 · 투명 배경
 await tab('프롬프트');await page.getByRole('button',{name:'이미지에서 가져오기'}).first().click();await p.waitForTimeout(500);
 const imp=p.locator('dialog',{hasText:'이미지 읽기'}).last();
 await imp.getByRole('button',{name:'프리셋 삭제'}).click();await p.waitForTimeout(400);
 await picker().locator('.ap2-plus-picker-search').fill('프리셋 1');await p.waitForTimeout(200);
 for(const n of ['프리셋 1','프리셋 10'])await picker().locator('.ap2-plus-picker-row').filter({has:p.locator('.ap2-plus-picker-name',{hasText:new RegExp(`^${n}$`)})}).locator('.ap2-plus-picker-main').click();
 console.log('삭제 버튼',await picker().locator('footer button').last().textContent());
 await picker().locator('footer button').last().click();await p.waitForTimeout(300);
 await p.locator('dialog.ap2-compact').last().getByRole('button',{name:'삭제'}).click();await p.waitForTimeout(800);
 console.log('삭제 뒤',(await st()).presets,'개');
 if(naiPng){
   await imp.locator('input[type=file]').setInputFiles({name:'test.png',mimeType:'image/png',buffer:fs.readFileSync(naiPng)});await p.waitForTimeout(1200);
   const tr=imp.locator('label.ap2-field',{hasText:'투명 배경'});console.log('투명 배경 칸',await tr.count(),'처음',await tr.locator('input').isChecked(),'켤 수 있음',!(await tr.locator('input').isDisabled()));
   await imp.locator('label.ap2-field',{hasText:'적용 모델'}).locator('select').selectOption('nai-diffusion-5-full');await p.waitForTimeout(200);console.log('V5 고른 뒤 켤 수 있음',!(await tr.locator('input').isDisabled()));
   await tr.click();await p.waitForTimeout(200);console.log('누른 뒤',await tr.locator('input').isChecked());
   await p.screenshot({path:path.join(out,'plus-import.png')});
   await imp.getByRole('button',{name:'설정에 적용'}).click();await p.waitForTimeout(800);
   console.log('적용된 투명 배경',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.transparent));
 }
 // 5. 갤러리 숨긴 그림
 await tab('갤러리');await p.waitForTimeout(600);
 const sel=page.locator('.ap2-gallery-toolbar select').first();
 console.log('전체 삽화',await page.locator('.ap2-gallery-people ~ p.ap2-muted').first().textContent());
 await sel.selectOption('hidden');await p.waitForTimeout(400);console.log('숨긴 그림',await page.locator('.ap2-gallery-people ~ p.ap2-muted').first().textContent());
 await page.locator('.ap2-gallery-item').first().click();await p.waitForTimeout(600);
 const v=p.locator('dialog.ap2-viewer');await v.locator('.ap2-menu-trigger').click();await p.waitForTimeout(300);
 await p.locator('.ap2-action-panel:popover-open button',{hasText:'갤러리에 다시 보이기'}).click();await p.waitForTimeout(900);
 console.log('다시 보이기 뒤 숨김 기록',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2_hidden_jobs));
 await d.evaluate(x=>x.close()).catch(()=>{});await p.waitForTimeout(400);

 // 6. 그림 형식: 그림 설정을 세로 웹툰으로 바꾸고 재생성 → AI 1번 + 칸 있는 그림
 await p.evaluate(()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2.pageFormat='webtoon';c.extensionSettings.autopic2.model='nai-diffusion-5-full';c.saveSettingsDebounced();});
 let asked=await p.evaluate(()=>window.asked.length);sent.length=0;
 await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(700);
 await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'재생성'}).click();await p.waitForTimeout(4000);
 const slot=()=>p.evaluate(()=>{const m=SillyTavern.getContext().chat[0];const s=Object.values(m.extra.autopic2.views)[0].slots[0];const j=s.versions[s.selected];return{versions:s.versions.length,format:j.pageScene?.pageFormat??'single',panels:j.pageScene?.page?.panels?.length??0,cut:!!j.cut};});
 console.log('웹툰으로 재생성: AI 요청',await p.evaluate(()=>window.asked.length)-asked,'| 그린 요청',sent.length,sent[0]?`${sent[0].config.width}x${sent[0].config.height}`:'','| 새 그림',JSON.stringify(await slot()));
 // 다시 삽화로
 await p.evaluate(()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2.pageFormat='single';c.saveSettingsDebounced();});
 asked=await p.evaluate(()=>window.asked.length);sent.length=0;
 await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(700);
 await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'재생성'}).click();await p.waitForTimeout(3000);
 console.log('삽화로 재생성: AI 요청',await p.evaluate(()=>window.asked.length)-asked,'| 그린 요청',sent.length,sent[0]?`${sent[0].config.width}x${sent[0].config.height}`:'','| 새 그림',JSON.stringify(await slot()));
 // 같은 형식이면 그대로
 asked=await p.evaluate(()=>window.asked.length);sent.length=0;
 await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(700);
 await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'재생성'}).click();await p.waitForTimeout(3000);
 console.log('같은 형식 재생성: AI 요청',await p.evaluate(()=>window.asked.length)-asked,'| 그린 요청',sent.length);
 // 7. 연필: 그림 형식 칸 → 웹툰 컷
 await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(700);
 await p.locator('dialog.ap2-viewer .ap2-viewer-footer button',{hasText:'수정'}).click();await p.waitForTimeout(900);
 const qe=p.locator('dialog',{hasText:'다시 그리기'}).last();
 const fmt=qe.locator('section',{hasText:'그림 형식'}).locator('select');
 console.log('연필 칸 순서',await qe.locator('section > header h3').evaluateAll(h=>h.map(x=>x.textContent).slice(0,3)),'| 형식 처음',await fmt.inputValue());
 await fmt.selectOption('cuts');await p.screenshot({path:path.join(out,'plus-pencil.png')});
 asked=await p.evaluate(()=>window.asked.length);sent.length=0;
 await qe.getByRole('button',{name:'다시 그리기'}).click();await p.waitForTimeout(4000);
 console.log('연필 웹툰 컷: AI 요청',await p.evaluate(()=>window.asked.length)-asked,'| 그린 요청',sent.length,'| 새 그림',JSON.stringify(await slot()),'| 그림 설정 형식 그대로',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.pageFormat));
 console.log('errors',errs);await b.close();})();
