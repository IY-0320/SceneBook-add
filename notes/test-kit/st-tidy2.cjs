// 확장 칸(설정 서랍) 화면 정리 확인 (휴대폰 Pixel 7 · PC 1100px):
// 메뉴 탭 한 줄(⛶·? 오른쪽), 뒤쪽 탭 누르면 줄이 밀림, 갤러리 툴바, 선택 칸 → 가운데 선택창,
// 프리셋 · 백업 '목록만 + 메뉴'(새로 저장 창·⋯ 메뉴·줄 ⋮ 메뉴로 적용·삭제).
// 인자: 스크린샷 폴더
const {chromium,devices}=require('playwright');const path=require('path');
const out=process.argv[2]||'.';
async function run(b,tag,opts){
 const ctx=await b.newContext(opts);const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1000));
   const s=c.extensionSettings.autopic2;s.presets=Array.from({length:6},(_,i)=>({name:i===1?'V5F 쇠기말 그림체 아주 긴 이름 테스트용':`프리셋 ${i+1}`,config:{...s,style:`style ${i}`,presets:undefined}}));
   c.extensionSettings.autopic2_preset_favorites=['프리셋 1','V5F 쇠기말 그림체 아주 긴 이름 테스트용'];c.extensionSettings.autopic2_active_style='V5F 쇠기말 그림체 아주 긴 이름 테스트용';s.placement='auto';
   await c.saveSettings?.();c.saveSettingsDebounced();await new Promise(r=>setTimeout(r,2500));});
 await p.reload();await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 const tap=async loc=>{if(tag==='phone')await loc.tap();else await loc.click();};
 await p.locator('#extensions-settings-button .drawer-toggle, #extensions-settings-button').first().click();await p.waitForTimeout(800);
 await p.locator('#ap2-settings > .inline-drawer-header').click({position:{x:12,y:12}})/* 가운데는 버전 버튼 */;await p.waitForTimeout(800);
 const host=p.locator('#ap2-settings');await host.locator('.ap2-nav').scrollIntoViewIfNeeded();
 const navInfo=()=>host.evaluate(h=>{const nav=h.querySelector('.ap2-nav'),tabs=[...nav.children],tops=new Set(tabs.map(t=>Math.round(t.getBoundingClientRect().top))),tools=h.querySelector('.ap2-hostbar-tools').getBoundingClientRect(),n=nav.getBoundingClientRect();
   return{oneLine:tops.size===1,toolsRight:tools.left>=n.right-2,toolsSameRow:Math.abs((tools.top+tools.height/2)-(n.top+n.height/2))<6,scroll:Math.round(nav.scrollLeft),overflow:nav.scrollWidth>nav.clientWidth};});
 console.log(tag,'메뉴 탭',JSON.stringify(await navInfo()));
 await host.locator('.ap2-hostbar').screenshot({path:path.join(out,`${tag}-drawer-nav.png`)});
 // 뒤쪽 탭(작업) → 줄이 밀려 보임
 await tap(host.locator('.ap2-nav-item',{hasText:'작업'}));await p.waitForTimeout(600);
 const seen=await host.evaluate(h=>{const nav=h.querySelector('.ap2-nav'),t=nav.querySelector('[aria-selected=true]').getBoundingClientRect(),n=nav.getBoundingClientRect();return t.left>=n.left-1&&t.right<=n.right+1;});
 console.log(tag,'작업 탭 누름 → 탭이 보임',seen,'| 밀린 정도',(await navInfo()).scroll);
 // 갤러리
 await tap(host.locator('.ap2-nav-item',{hasText:'갤러리'}));await p.waitForTimeout(1200);
 const bar=host.locator('.ap2-gallery-toolbar');await bar.scrollIntoViewIfNeeded();
 console.log(tag,'갤러리 툴바',await bar.evaluate(t=>[...t.children].map(c=>`${c.tagName.toLowerCase()}@${Math.round(c.getBoundingClientRect().top-t.getBoundingClientRect().top)}`).join(' ')),'| 고르기 글자 숨김',await bar.locator('.ap2-button').first().evaluate(b=>getComputedStyle(b.querySelector('span')).display));
 await bar.screenshot({path:path.join(out,`${tag}-drawer-gallery.png`)});
 // 표시 탭: 그림 위치 칸 → 가운데 선택창
 await tap(host.locator('.ap2-nav-item',{hasText:'표시'}));await p.waitForTimeout(800);
 const place=host.locator('.ap2-page:not([hidden]) select').first();await place.scrollIntoViewIfNeeded();
 await tap(place);await p.waitForTimeout(600);
 const sheet=p.locator('dialog.ap2-plus-select-sheet');
 if(tag==='phone'){
  const g=await sheet.evaluate(d=>{const r=d.getBoundingClientRect();return{top:Math.round(r.top),bottom:Math.round(innerHeight-r.bottom),left:Math.round(r.left),right:Math.round(innerWidth-r.right)};});
  console.log(tag,'선택창 가운데',JSON.stringify(g),Math.abs(g.top-g.bottom)<4&&Math.abs(g.left-g.right)<4);
  await p.screenshot({path:path.join(out,`${tag}-center-sheet.png`)});
  await sheet.getByRole('radio',{name:'답변 아래'}).tap();await p.waitForTimeout(700);
  console.log(tag,'고른 뒤',await place.inputValue(),'| 저장',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.placement));
 }else console.log(tag,'PC 선택창 안 뜸',await sheet.count()===0);
 // 프리셋 · 백업 (그림 설정 탭)
 await tap(host.locator('.ap2-nav-item',{hasText:'그림 설정'}));await p.waitForTimeout(800);
 const fold=host.locator('details.ap2-group',{has:p.locator('summary',{hasText:'프리셋 · 백업'})});
 if(!await fold.evaluate(d=>d.open))await fold.locator('summary').click();await p.waitForTimeout(400);
 await fold.scrollIntoViewIfNeeded();
 const vis=await fold.evaluate(d=>({fields:[...d.querySelectorAll('.ap2-field')].filter(x=>x.offsetParent).length,buttons:[...d.querySelectorAll('.ap2-group-content > .ap2-actions, .ap2-group-content > button')].filter(x=>x.offsetParent).length,rows:d.querySelectorAll('.ap2-preset-row').length,top:[...d.querySelector('.ap2-plus-backup-top').children].map(c=>c.textContent.trim()||c.querySelector('[aria-label]')?.getAttribute('aria-label')).join(' | ')}));
 console.log(tag,'프리셋 · 백업',JSON.stringify(vis));
 await fold.screenshot({path:path.join(out,`${tag}-backup.png`)});
 // ⋯ 메뉴
 await fold.locator('.ap2-plus-backup-top .ap2-menu-trigger').click();await p.waitForTimeout(300);
 const panel=p.locator('.ap2-action-panel:popover-open');console.log(tag,'⋯ 메뉴',await panel.locator('button').allTextContents());
 await p.screenshot({path:path.join(out,`${tag}-backup-menu.png`)});
 await panel.getByRole('button',{name:/전체 보기/}).click();await p.waitForTimeout(400);
 console.log(tag,'전체 보기 →',await fold.locator('.ap2-preset-row').count(),'줄');
 // 새로 저장 창 (가운데) → 저장
 await tap(fold.getByRole('button',{name:'새로 저장'}));await p.waitForTimeout(500);
 const save=p.locator('dialog.ap2-plus-center').last();
 const sg=await save.evaluate(d=>{const r=d.getBoundingClientRect();return Math.abs(r.top-(innerHeight-r.bottom))<4;});
 await p.screenshot({path:path.join(out,`${tag}-save.png`)});
 await save.locator('input').fill('새 시안 프리셋');await save.getByRole('button',{name:'저장'}).click();await p.waitForTimeout(900);
 console.log(tag,'새로 저장 창 가운데',sg,'| 저장 뒤 프리셋 수',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.presets.length),'| 이름',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.presets.at(-1).name));
 // 줄 ⋮ → 삭제
 const fold2=host.locator('details.ap2-group',{has:p.locator('summary',{hasText:'프리셋 · 백업'})});
 const row=fold2.locator('.ap2-preset-row',{hasText:'새 시안 프리셋'});
 if(!await row.count()){await fold2.locator('.ap2-plus-backup-top .ap2-menu-trigger').click();await p.waitForTimeout(200);await p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:/전체 보기/}).click();await p.waitForTimeout(300);}
 await row.locator('.ap2-menu-trigger').click();await p.waitForTimeout(300);
 console.log(tag,'줄 ⋮ 메뉴',await p.locator('.ap2-action-panel:popover-open button').allTextContents());
 await p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:'삭제'}).click();await p.waitForTimeout(400);
 await p.locator('dialog').last().getByRole('button',{name:'삭제'}).click();await p.waitForTimeout(900);
 console.log(tag,'삭제 뒤 프리셋 수',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2.presets.length));
 console.log(tag,'errors',errs);await ctx.close();
}
(async()=>{const b=await chromium.launch();
 await run(b,'phone',{...devices['Pixel 7']});
 await run(b,'pc',{viewport:{width:1100,height:900}});
 await b.close();})();
