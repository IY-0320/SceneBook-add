// 갤러리 '고르기': 선택 ▾ 메뉴(이 쪽 모두 · 전체 선택(모든 쪽) · 선택 해제) · 빼기/다시 보이기(원본·씬북+ 기록 둘 다) · 삭제(채팅에서 빼고 파일은 남김) · 완전 삭제.
// 인자: 스크린샷 폴더. 파일 삭제 요청은 가짜로 받습니다.
const {chromium}=require('playwright');const path=require('path');
const out=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1100,height:900}});
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 const deleted=[];
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 const t0=Date.now(),serverJob=i=>({id:`g${i}`,url:`/user/images/autopic2/${i%2?'11111111-1111-4111-8111-111111111111':'22222222-2222-4222-8222-222222222222'}.png`,status:'done',created:new Date(t0-i*1000).toISOString(),scene:{title:'',prompt:`p${i}`,characters:[{name:i%3?'Alice':'Bob'}]},config:{model:'nai-diffusion-5-full',width:832,height:1216},seed:i});
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:Array.from({length:30},(_,i)=>serverJob(i))}})); /* 서버 기록(최근 100개)에도 같은 그림 */
 await p.route('**/api/images/delete',async r=>{deleted.push(r.request().postDataJSON().path);await r.fulfill({json:{}});});
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1500));
   const {sourceKey}=await import('/scripts/extensions/third-party/SceneBook-add/plugin/core.mjs');
   const m=c.chat[0];m.mes='First paragraph.\n\nSecond paragraph.';
   const job=(i)=>({id:`g${i}`,url:`/user/images/autopic2/${i%2?'11111111-1111-4111-8111-111111111111':'22222222-2222-4222-8222-222222222222'}.png`,status:'done',created:new Date(Date.now()-i*1000).toISOString(),scene:{title:'',prompt:`p${i}`,after:1,characters:[{name:i%3?'Alice':'Bob'}]},config:{model:'nai-diffusion-5-full',width:832,height:1216},seed:i});
   m.extra={autopic2:{views:{[sourceKey(m.mes,m.swipe_id??0)]:{source:m.mes,draft:[],slots:Array.from({length:30},(_,i)=>({id:`s${i}`,anchor:{index:1,quote:'First paragraph.'},versions:[job(i)],selected:0}))}}}};
   c.extensionSettings.autopic2.galleryHidden=[];c.extensionSettings.autopic2_hidden_jobs=['g29'];c.extensionSettings.autopic2_deleted_files=[];
   c.saveSettingsDebounced();await c.saveChat();await c.reloadCurrentChat();});
 await p.waitForTimeout(2000);
 const st=()=>p.evaluate(()=>{const s=SillyTavern.getContext().extensionSettings;return{gallery:s.autopic2.galleryHidden.length,plus:s.autopic2_hidden_jobs,gone:s.autopic2_deleted_files};});
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(800);
 const d=p.locator('dialog.ap2-studio'),page=d.locator('.ap2-page:not([hidden])');
 await d.locator('.ap2-nav .ap2-nav-item',{hasText:'갤러리'}).first().click();await p.waitForTimeout(1200);
 const count=()=>page.locator('.ap2-gallery-people ~ p.ap2-muted').first().textContent();
 const tray=page.locator('.ap2-gallery-tray');const pick=async name=>{await tray.locator('.ap2-menu-trigger').click();await p.waitForTimeout(150);await p.locator('.ap2-action-panel:popover-open').getByRole('button',{name}).click();await p.waitForTimeout(200);};const left=()=>p.evaluate(()=>{const m=SillyTavern.getContext().chat[0];return Object.values(m.extra.autopic2.views)[0].slots.filter(s=>!s.deleted).length;});const trayText=()=>tray.locator('.ap2-gallery-tray-count').textContent();
 console.log('처음',await count(),'| ⋯ 메뉴에 삭제?',await page.locator('.ap2-gallery-toolbar .ap2-menu-trigger').count());
 await page.getByRole('button',{name:'고르기',exact:true}).click();await p.waitForTimeout(300);
 console.log('줄 버튼',await tray.locator('.ap2-actions > *').evaluateAll(n=>n.map(x=>x.querySelector('.ap2-menu-trigger')?.getAttribute('aria-label')||x.querySelector('.ap2-menu-trigger span')?.textContent||x.textContent)));
 await pick('이 쪽 모두');console.log('이 쪽 모두 →',await trayText());
 await pick(/전체 선택/);console.log('전체 선택 →',await trayText(),'| 체크 보이는 카드',await page.locator('.ap2-gallery-item[aria-pressed=true]').count());
 await p.screenshot({path:path.join(out,'gallery-pick.png')});
 await pick('선택 해제');console.log('선택 해제 →',await trayText());
 // 두 장 골라 빼기
 await page.locator('.ap2-gallery-item').nth(0).click();await page.locator('.ap2-gallery-item').nth(1).click();
 await tray.getByRole('button',{name:'빼기',exact:true}).click();await p.waitForTimeout(600);console.log('2장 빼기 →',await count(),JSON.stringify(await st()));
 // 숨긴 그림: 원본 기록 2장 + 씬북+ 기록 1장
 await page.locator('.ap2-gallery-toolbar select').first().selectOption('hidden');await p.waitForTimeout(400);console.log('숨긴 그림',await count());
 await pick(/전체 선택/);await tray.getByRole('button',{name:'다시 보이기'}).click();await p.waitForTimeout(600);
 console.log('전부 다시 보이기 →',await count(),JSON.stringify(await st()));
 // 삭제 2장: 채팅에서 빠지고 파일 요청 없음, 숨긴 그림에 보임
 await page.locator('.ap2-gallery-toolbar select').first().selectOption('done');await p.waitForTimeout(400);
 const before=await left();for(const i of [0,1])await page.locator('.ap2-gallery-item').nth(i).click();
 await tray.getByRole('button',{name:'삭제',exact:true}).click();await p.waitForTimeout(300);
 await p.locator('dialog').last().getByRole('button',{name:'삭제',exact:true}).click();await p.waitForTimeout(1200);
 console.log('삭제 → 파일 요청',deleted.length,'| 채팅 그림',before,'→',await left(),'|',await count(),'|',JSON.stringify(await st()));
 await page.locator('.ap2-gallery-toolbar select').first().selectOption('hidden');await p.waitForTimeout(400);console.log('삭제 뒤 숨긴 그림',await count());if(await tray.isHidden()){await page.getByRole('button',{name:'고르기',exact:true}).click();await p.waitForTimeout(300);}
 await pick(/전체 선택/);await tray.getByRole('button',{name:'다시 보이기'}).click();await p.waitForTimeout(600);console.log('다시 보이기 →',await count());
 // 완전히 삭제 3장
 await page.locator('.ap2-gallery-toolbar select').first().selectOption('done');await p.waitForTimeout(400);
 for(const i of [0,1,2])await page.locator('.ap2-gallery-item').nth(i).click();
 await tray.getByRole('button',{name:'완전 삭제'}).click();await p.waitForTimeout(300);
 await p.locator('dialog').last().getByRole('button',{name:'완전히 삭제'}).click();await p.waitForTimeout(1500);
 console.log('완전히 삭제 → 파일 요청',deleted.length,'|',await count(),'|',JSON.stringify(await st()),'| 채팅 남은 그림',await left());
 await page.locator('.ap2-gallery-toolbar select').first().selectOption('hidden');await p.waitForTimeout(400);console.log('지운 뒤 숨긴 그림',await count());
 // 형식 칸·인물 칩과 함께
 await page.locator('.ap2-gallery-toolbar select').first().selectOption('done');await p.waitForTimeout(300);
 await page.locator('.ap2-gallery-people button',{hasText:'Bob'}).click();await p.waitForTimeout(300);
 console.log('지운 뒤 고르기 상태 유지',!(await tray.isHidden()));if(await tray.isHidden())await page.getByRole('button',{name:'고르기',exact:true}).click();await p.waitForTimeout(300);
 await tray.locator('.ap2-menu-trigger').click();await p.waitForTimeout(150);console.log('Bob만',await count(),'| 전체 선택 버튼',await p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:/전체 선택/}).textContent());await p.keyboard.press('Escape');await p.waitForTimeout(150);
 // 고르기 끝 → 하트 다시
 console.log('고르기 눌림',await page.getByRole('button',{name:'고르기',exact:true}).getAttribute('aria-pressed'));await page.getByRole('button',{name:'고르기',exact:true}).click();await p.waitForTimeout(300);console.log('고르기 끝: 줄 숨김',await tray.isHidden(),'| 하트',await page.locator('.ap2-gallery-heart').count());
 // 큰 그림 더 보기 메뉴
 await page.locator('.ap2-gallery-item').first().click();await p.waitForTimeout(600);
 await p.locator('dialog.ap2-viewer .ap2-menu-trigger').click();await p.waitForTimeout(300);
 console.log('큰 그림 더 보기',await p.locator('.ap2-action-panel:popover-open button').allTextContents());
 console.log('errors',errs);await b.close();})();
