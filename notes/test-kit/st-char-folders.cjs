// 30차 · 인물 탭: 고르기 · 폴더 · 다른 범위로 보내기(복사/이동, 같은 이름) · 여러 명 삭제. 인자: 스크린샷 폴더
const {chromium}=require('playwright');
const dir=process.argv[2]||'.';
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:412,height:915}});
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2;
  const mk=n=>({id:crypto.randomUUID(),name:n,appearance:`${n} look`,outfit:'',negative:'',player:false,profiles:[]});
  s.library=['가','나','다','라'].map(mk);s.characterVisuals={};c.saveSettingsDebounced();
  if(c.chatMetadata.autopic2)delete c.chatMetadata.autopic2.visual;await c.saveMetadata();});
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(800);
 const studio=p.locator('dialog.ap2-studio');
 await studio.locator('.ap2-nav-item',{hasText:'인물'}).first().click();await p.waitForTimeout(600);
 const page=studio.locator('.ap2-page:not([hidden])');
 const scopeSel=page.locator('select').first();
 console.log('범위',await scopeSel.inputValue());
 if(await scopeSel.inputValue()!=='account'){await scopeSel.selectOption('account');await p.waitForTimeout(800);}
 const lib=()=>p.evaluate(()=>{const c=SillyTavern.getContext(),s=c.extensionSettings.autopic2,key=Object.keys(s.characterVisuals??{})[0];
  return{account:s.library.map(x=>x.name+(x.folder?`@${x.folder}`:'')),character:key?s.characterVisuals[key].library.map(x=>x.name+(x.folder?`@${x.folder}`:'')):null,chat:c.chatMetadata.autopic2?.visual?.library?.map(x=>x.name+(x.folder?`@${x.folder}`:''))??null};});
 const card=n=>page.locator('.ap2-stack>details.ap2-character').filter({has:p.locator(':scope>summary',{hasText:new RegExp(`^${n}$`)})}).first();
 const dlg=t=>p.locator('dialog[open]',{has:p.locator('h2',{hasText:t})}).last();
 // 1) 고르기 → 나 · 다 → 폴더로 '친구'
 await page.getByRole('button',{name:'고르기'}).click();await p.waitForTimeout(300);
 await card('나').locator(':scope>summary').click();await card('다').locator(':scope>summary').click();await p.waitForTimeout(300);
 console.log('바',await page.locator('.ap2-plus-cbar-count').textContent());
 console.log('펼쳐졌나(고르는 중엔 안 펼쳐져야)',await card('나').evaluate(n=>n.open));
 await page.screenshot({path:`${dir}/c1-pick.png`});
 await page.locator('.ap2-plus-cbar').getByRole('button',{name:'폴더로'}).click();await p.waitForTimeout(300);
 let d=dlg('폴더로 옮기기');await d.locator('input').fill('친구');await d.getByRole('button',{name:'새 폴더로'}).click();await p.waitForTimeout(1200);
 console.log('폴더 뒤',JSON.stringify(await lib()));
 console.log('머리 줄',await page.locator('.ap2-plus-folder-head').allTextContents(),await page.locator('.ap2-plus-cgroup').allTextContents());
 await page.screenshot({path:`${dir}/c2-folder.png`});
 // 2) 나만 골라 현재 캐릭터로 복사 → 새 목록
 await page.locator('.ap2-plus-cbar').getByRole('button',{name:'전체 해제'}).click().catch(()=>{});
 for(const n of ['다'])if(await card(n).evaluate(x=>x.dataset.plusPicked==='true'))await card(n).locator(':scope>summary').click();
 await p.waitForTimeout(200);console.log('바',await page.locator('.ap2-plus-cbar-count').textContent());
 if(!(await card('나').evaluate(x=>x.dataset.plusPicked==='true')))await card('나').locator(':scope>summary').click();
 await page.locator('.ap2-plus-cbar').getByRole('button',{name:'다른 범위로'}).click();await p.waitForTimeout(300);
 await p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:'현재 캐릭터로 복사'}).click();await p.waitForTimeout(400);
 d=dlg('현재 캐릭터로 보내기');console.log('묻기',await d.locator('p').first().textContent());await d.getByRole('button',{name:'보낸 인물만으로 새 목록'}).click();await p.waitForTimeout(1200);
 console.log('복사 뒤',JSON.stringify(await lib()));
 console.log('복사 뒤 화면',await studio.evaluate(d=>{const pg=[...d.querySelectorAll('.ap2-page')].filter(x=>!x.hidden);return pg.map(x=>[x.dataset.page??x.className,x.querySelectorAll('.ap2-plus-folder-head').length,x.querySelectorAll('.ap2-stack>details.ap2-character').length,x.querySelector('select')?.value]);}));await page.screenshot({path:`${dir}/c2b-after-copy.png`});
 // 3) 폴더째 현재 채팅으로 이동 → 계정 목록에 더하기 → 같은 이름(나) 덮어쓰기
 await page.locator('.ap2-plus-folder-head .ap2-menu-trigger').first().click();await p.waitForTimeout(300);
 const items=await p.locator('.ap2-action-panel:popover-open button').allTextContents();console.log('폴더 메뉴',items);
 await p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:'폴더째 현재 채팅으로 이동'}).click();await p.waitForTimeout(400);
 d=dlg('현재 채팅으로 보내기');await d.getByRole('button',{name:'현재 캐릭터 목록에 더하기'}).click();await p.waitForTimeout(400);
 d=dlg('같은 이름의 인물');console.log('같은 이름',await d.locator('p').first().textContent());await d.getByRole('button',{name:'덮어쓰기'}).click();await p.waitForTimeout(1500);
 console.log('이동 뒤',JSON.stringify(await lib()));
 await page.screenshot({path:`${dir}/c3-moved.png`});
 // 4) 전체 선택 → 삭제
 console.log('다시 그려진 뒤에도 고르는 중',await page.locator('.ap2-plus-cbar').isVisible());
 await page.locator('.ap2-plus-cbar').getByRole('button',{name:/전체 선택/}).click();await p.waitForTimeout(200);
 const del=page.locator('.ap2-plus-cbar').getByRole('button',{name:'삭제'});await del.click();await p.waitForTimeout(300);
 d=dlg('인물 삭제');console.log('삭제 묻기',await d.locator('p').first().textContent());await d.getByRole('button',{name:'삭제'}).click();await p.waitForTimeout(1200);
 console.log('삭제 뒤',JSON.stringify(await lib()));
 await page.getByRole('button',{name:'되돌리기'}).click();await p.waitForTimeout(1200);
 console.log('되돌리기 뒤',JSON.stringify(await lib()));
 console.log(errs);await b.close();})();
