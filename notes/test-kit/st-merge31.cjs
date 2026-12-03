// 원본 0.6.31 합치기 확인: 맨 위 프리셋 칸(씬북+ 적용 중 기록과 연결), 갤러리 즐겨찾기·인물별,
// 큰 그림의 손보기·말풍선 그림 표시, 삭제 '이 그림만'(씬북+ 완전 삭제로 파일까지). 인자: 스크린샷 폴더
// 이미지 폴더에 11111111-…, 22222222-…, 33333333-…, 44444444-… .png 가 있어야 합니다.
const {chromium}=require('playwright');const path=require('path');const out=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:900}});
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 /* 씬북+ 프리셋 고르기 팝업에서 이름으로 고르기 */const choose=async(scope,name)=>{await scope.locator('.ap2-plus-chooser button').first().click();await p.waitForTimeout(300);await p.locator('dialog.ap2-plus-picker').last().locator('.ap2-plus-picker-main').filter({has:p.locator('.ap2-plus-picker-name',{hasText:new RegExp('^'+name+'( · 적용 중)?$')})}).first().click();await p.waitForTimeout(600);};
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0];const job=(id,u,seed,who)=>({id,url:`/user/images/autopic2/${u}.png`,status:'done',created:new Date(Date.now()-seed*1000).toISOString(),scene:{title:'',prompt:'p',characters:who.map(name=>({name,prompt:'girl'}))},config:{model:'nai-diffusion-4-5-full',width:832,height:1216},seed});
   const v=[job('v1','11111111-1111-4111-8111-111111111111',1,['Alice']),job('v2','22222222-2222-4222-8222-222222222222',2,['Bob']),job('v3','33333333-3333-4333-8333-333333333333',3,['Alice','Bob'])];
   v[2].lettered='/user/images/autopic2/44444444-4444-4444-8444-444444444444.png';
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:[{id:'s1',anchor:{index:0,quote:'',source:m.mes},versions:v,selected:2}]}}}};
   const s=c.extensionSettings.autopic2;s.placement='end';s.galleryFavorites=[];
   s.presets=[{name:'존연',config:{model:'nai-diffusion-4-5-curated',steps:23,style:'zon style',negative:'lowres',look:''}},{name:'당쓰',config:{model:'nai-diffusion-4-5-full',steps:28,style:'dang style',negative:'bad hands',look:''}}];
   c.extensionSettings.autopic2_active_style='';c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();});
 await p.waitForTimeout(2000);
 const st=()=>p.evaluate(()=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2;return{active:c.extensionSettings.autopic2_active_style,style:s.style,model:s.model,steps:s.steps};});
 const d=p.locator('dialog.ap2-studio'),page=d.locator('.ap2-page:not([hidden])');
 const tab=async t=>{await d.locator('.ap2-nav .ap2-nav-item',{hasText:t}).first().click();await p.waitForTimeout(600);};
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(800);

 // 1. 맨 위 프리셋 칸
 await tab('프롬프트');
 console.log('프롬프트 탭 프리셋 칩',await page.locator('.ap2-plus-chooser-name').first().textContent(),'|',await page.locator('.ap2-preset-detail summary').first().textContent());
 await choose(page,'당쓰');await p.waitForTimeout(800);
 console.log('당쓰 고른 뒤',JSON.stringify(await st()),'|',await page.locator('.ap2-preset-detail summary').first().textContent());
 await p.screenshot({path:path.join(out,'m31-preset-prompt.png')});
 await tab('시작');const quick=page.locator('.ap2-plus-chooser-field',{hasText:'적용할 프리셋'});
 console.log('시작 탭 빠른 선택 값',await quick.locator('.ap2-plus-chooser-name').textContent());
 await tab('그림 설정');
 console.log('그림 설정 맨 위',await page.locator('.ap2-preset-detail summary').first().textContent(),'| 프리셋 · 백업 적용 중 배지',await page.locator('.ap2-preset-row',{has:p.locator('.ap2-active-badge')}).locator(':scope > span').first().textContent().catch(()=>'없음'));
 await page.getByRole('button',{name:'이름 바꾸기'}).click();await p.waitForTimeout(400);
 const ask=p.locator('dialog.ap2-compact').last();await ask.locator('input').fill('당쓰2');await ask.getByRole('button',{name:'저장'}).click();await p.waitForTimeout(900);
 console.log('이름 바꾼 뒤',JSON.stringify(await st()),'|',await page.locator('.ap2-preset-detail summary').first().textContent());
 await tab('시작');await choose(quick,'사용 안 함');await p.waitForTimeout(900);
 await tab('프롬프트');console.log('사용 안 함 뒤',JSON.stringify(await st()),'|',await page.locator('.ap2-preset-detail summary').first().textContent());

 // 2. 갤러리 즐겨찾기 · 인물별
 await tab('갤러리');await p.waitForTimeout(800);
 console.log('하트 수',await page.locator('.ap2-gallery-heart').count(),'| 인물 칩',await page.locator('.ap2-gallery-people [role=radio]').allTextContents());
 await page.locator('.ap2-gallery-heart').first().click();await p.waitForTimeout(600);
 console.log('즐겨찾기 저장',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.galleryFavorites));
 await page.locator('.ap2-gallery-toolbar select').first().selectOption('fav');await p.waitForTimeout(500);
 console.log('♥ 즐겨찾기 보기',await page.locator('.ap2-gallery-people ~ p.ap2-muted').textContent());
 await page.locator('.ap2-gallery-toolbar select').first().selectOption('done');await p.waitForTimeout(300);
 await page.locator('.ap2-gallery-people [role=radio]',{hasText:'Bob'}).click();await p.waitForTimeout(500);
 console.log('Bob만',await page.locator('.ap2-gallery-people ~ p.ap2-muted').textContent());
 await p.screenshot({path:path.join(out,'m31-gallery.png')});
 await d.evaluate(x=>x.close());await p.waitForTimeout(500);

 // 3. 큰 그림: 말풍선 그림(lettered) 표시, 손보기·즐겨찾기 버튼
 await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(800);
 const v=p.locator('dialog.ap2-viewer');
 console.log('큰 그림 src',(await v.locator('img.ap2-full').getAttribute('src')).slice(-40),'| 버튼',await v.locator('.ap2-viewer-footer > button').allTextContents());
 await v.locator('.ap2-viewer-footer .ap2-menu-trigger').first().click().catch(()=>{});await p.waitForTimeout(300);
 console.log('더 보기',(await p.locator('.ap2-action-panel:popover-open button').allTextContents()).map(s=>s.trim()).filter(Boolean));
 await p.screenshot({path:path.join(out,'m31-viewer.png')});
 await p.keyboard.press('Escape');await p.waitForTimeout(300);

 // 4. 삭제: 이 그림만 + 파일까지
 const delUrl=[];await p.route('**/api/images/delete',async r=>{delUrl.push(JSON.parse(r.request().postData()).path);await r.continue();});
 if(!await v.isVisible().catch(()=>false)){await p.locator('#chat .ap2-image-open').first().click();await p.waitForTimeout(800);}
 await v.locator('.ap2-viewer-footer .ap2-menu-trigger').first().click().catch(()=>{});await p.waitForTimeout(300);
 await p.locator('.ap2-action-panel:popover-open button').filter({hasText:/^\s*삭제\s*$/}).first().click();await p.waitForTimeout(500);
 const ch=p.locator('dialog.ap2-compact').last();
 console.log('삭제 창',(await ch.locator('p').first().textContent()).slice(0,60),'| 버튼',await ch.locator('button').allTextContents());
 await ch.locator('label.ap2-check').click();await ch.getByRole('button',{name:'이 그림만 삭제'}).click();await p.waitForTimeout(2500);
 console.log('지운 파일',delUrl);
 console.log('남은 버전',await p.evaluate(()=>{const m=SillyTavern.getContext().chat[0];const s=Object.values(m.extra.autopic2.views)[0].slots[0];return s.versions.map(j=>j.id)+' sel '+s.selected;}),'| 숨김 기록',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2_hidden_jobs));
 console.log('errors',errs);await b.close();})();
