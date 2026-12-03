// 화면 정리 확인 (PC 1100px · 휴대폰 Pixel 7):
// 프리셋 빠른 선택(이름 옆 아이콘·이름 눌러 열기), 프리셋 팝업 목록이 창 아래까지, 그림체·인물 칩 한 줄(휴대폰),
// 갤러리 툴바·고르기 줄, 휴대폰에서 선택 칸을 누르면 씬북 선택창(값·저장 반영), PC는 기본 선택창.
// 인자: 스크린샷 폴더
const {chromium,devices}=require('playwright');const path=require('path');
const out=process.argv[2]||'.';
const NAMES=['이타도리 유우지','후시구로 메구미','쿠기사키 노바라','고죠 사토루','나나미 켄토','료멘 스쿠나'];
async function run(b,tag,opts){
 const ctx=await b.newContext(opts);const p=await ctx.newPage();
 const errs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))errs.push(e.message)});
 const t0=Date.now(),job=i=>({id:`t${i}`,url:`/user/images/autopic2/${i%2?'11111111-1111-4111-8111-111111111111':'22222222-2222-4222-8222-222222222222'}.png`,status:'done',created:new Date(t0-i*1000).toISOString(),scene:{title:'',prompt:`p${i}`,after:1,characters:[{name:NAMES[i%NAMES.length]}]},config:{model:'nai-diffusion-5-full',width:832,height:1216},seed:i});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:Array.from({length:12},(_,i)=>job(i))}}));
 await p.goto('http://127.0.0.1:8000/');await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(1500);
 await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,1200));
   const s=c.extensionSettings.autopic2;s.look=s.look||'';
   s.presets=Array.from({length:14},(_,i)=>({name:i===3?'아주 긴 이름의 그림체 프리셋 — 수채화 느낌 부드러운 빛 (테스트용)':`프리셋 ${i+1}`,config:{...s,style:`style ${i}`,presets:undefined}}));
   c.extensionSettings.autopic2_active_style='아주 긴 이름의 그림체 프리셋 — 수채화 느낌 부드러운 빛 (테스트용)';
   c.saveSettingsDebounced();});
 await p.evaluate(async()=>{await SillyTavern.getContext().executeSlashCommandsWithOptions('/scenebook');});await p.waitForTimeout(900);
 const d=p.locator('dialog.ap2-studio'),page=d.locator('.ap2-page:not([hidden])');
 const tab=async name=>{await d.locator('.ap2-nav .ap2-nav-item',{hasText:name}).first().click();await p.waitForTimeout(700);};
 const tapOrClick=async loc=>{if(tag==='phone')await loc.tap();else await loc.click();};
 // 1. 시작 탭 빠른 선택
 const line=page.locator('.ap2-plus-chooser').first();await line.scrollIntoViewIfNeeded();
 const [nb,bb]=[await line.locator('.ap2-plus-chooser-name').boundingBox(),await line.locator('.ap2-button').boundingBox()];
 console.log(tag,'빠른 선택: 이름·아이콘 같은 줄',Math.abs((nb.y+nb.height/2)-(bb.y+bb.height/2))<4,'| 아이콘 글자',JSON.stringify(await line.locator('.ap2-button').innerText()),'| 이름 말줄임',await line.locator('.ap2-plus-chooser-name').evaluate(e=>e.scrollWidth>e.clientWidth));
 await line.locator('.ap2-field, .ap2-plus-chooser').first().screenshot({path:path.join(out,`${tag}-chooser.png`)}).catch(()=>{});
 await line.evaluate(e=>e.closest('.ap2-field').scrollIntoView({block:'center'}));await p.screenshot({path:path.join(out,`${tag}-home.png`)});
 // 2. 이름 눌러 팝업 → 목록이 창 아래까지
 await tapOrClick(line.locator('.ap2-plus-chooser-name'));await p.waitForTimeout(600);
 const pk=p.locator('dialog.ap2-plus-picker');
 const gap=await pk.evaluate(dl=>{const l=dl.querySelector('.ap2-plus-picker-list').getBoundingClientRect(),r=dl.getBoundingClientRect();return Math.round(r.bottom-l.bottom);});
 console.log(tag,'이름 눌러 팝업',await pk.count(),'| 목록 아래 ~ 창 아래 빈칸 px',gap);
 await p.screenshot({path:path.join(out,`${tag}-picker.png`)});
 await pk.evaluate(x=>x.close());await p.waitForTimeout(300);
 // 3. 그림체 칩
 await tab('프롬프트');
 const look=page.locator('.ap2-chips[aria-label="그림체"]');
 if(await look.count()){await look.scrollIntoViewIfNeeded();const h=await look.evaluate(w=>({row:Math.round(w.getBoundingClientRect().height),chip:Math.round(w.firstElementChild.getBoundingClientRect().height),n:w.children.length,scroll:w.scrollWidth>w.clientWidth}));
  console.log(tag,'그림체 칩',h.n,'개 | 한 줄',h.row<h.chip*1.6,'| 옆으로 밀기',h.scroll);await p.screenshot({path:path.join(out,`${tag}-looks.png`)});}
 else console.log(tag,'그림체 칩 없음');
 // 4. 갤러리
 await tab('갤러리');await p.waitForTimeout(600);
 const bar=page.locator('.ap2-gallery-toolbar');const rows=await bar.evaluate(t=>[...t.children].map(c=>`${c.tagName.toLowerCase()}@${Math.round(c.getBoundingClientRect().top-t.getBoundingClientRect().top)}`).join(' '));
 const ppl=page.locator('.ap2-gallery-people .ap2-chips');const pr=await ppl.evaluate(w=>({row:Math.round(w.getBoundingClientRect().height),chip:Math.round(w.firstElementChild.getBoundingClientRect().height)}));
 console.log(tag,'갤러리 툴바',rows,'| 인물 칩 한 줄',pr.row<pr.chip*1.6);
 await tapOrClick(page.getByRole('button',{name:'고르기',exact:true}));await p.waitForTimeout(300);
 for(const i of [0,1,2])await tapOrClick(page.locator('.ap2-gallery-item').nth(i));
 await page.locator('.ap2-gallery-tray .ap2-menu-trigger').click();await p.waitForTimeout(300);
 await p.screenshot({path:path.join(out,`${tag}-gallery.png`)});await p.keyboard.press('Escape');await p.waitForTimeout(200);
 // 5. 선택 칸
 const range=bar.locator('select').first();
 await tapOrClick(range);await p.waitForTimeout(600);
 const sheet=p.locator('dialog.ap2-plus-select-sheet');
 console.log(tag,'범위 칸 누름 → 씬북 선택창',await sheet.count());
 if(await sheet.count()){
  console.log(tag,'선택창 제목',await sheet.locator('h2').textContent(),'| 항목',await sheet.locator('.ap2-plus-select-option').allTextContents(),'| ✓',await sheet.locator('[aria-checked=true]').textContent());
  await p.screenshot({path:path.join(out,`${tag}-sheet.png`)});
  await sheet.getByRole('radio',{name:'이 채팅'}).tap();await p.waitForTimeout(600);
  console.log(tag,'고른 뒤 범위',await range.inputValue(),'| 창 닫힘',await sheet.count()===0,'| 개수',await page.locator('.ap2-gallery-people ~ p.ap2-muted').first().textContent());
  // 그림 설정 탭 모델 칸: 고르면 설정에 저장
  await tab('그림 설정');const model=page.locator('select').first();await model.scrollIntoViewIfNeeded();
  const label=await model.evaluate(s=>s.closest('.ap2-field')?.querySelector('.ap2-field-label')?.textContent);
  await model.tap();await p.waitForTimeout(600);
  const opts=await sheet.locator('.ap2-plus-select-option:not([aria-checked=true]):not(:disabled)').allTextContents();
  await p.screenshot({path:path.join(out,`${tag}-sheet2.png`)});
  await sheet.locator('.ap2-plus-select-option:not([aria-checked=true]):not(:disabled)').first().tap();await p.waitForTimeout(900);
  console.log(tag,`'${label}' 칸 → '${opts[0]}' 고름 → 칸 값`,await model.inputValue(),'| 저장 표시',await page.locator('.ap2-savebar').first().textContent().catch(()=>'?'));
  // 밀어서 내리다 손가락이 선택 칸 위에서 떼져도 열리지 않음
  const box=await model.boundingBox();const cdp=await ctx.newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+20,y:box.y+box.height/2+40}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+20,y:box.y+box.height/2}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(500);
  console.log(tag,'밀기 중 손 뗌 → 선택창 안 뜸',await sheet.count()===0);
 }
 console.log(tag,'errors',errs);await ctx.close();
}
(async()=>{const b=await chromium.launch();
 await run(b,'pc',{viewport:{width:1100,height:900}});
 await run(b,'phone',{...devices['Pixel 7']});
 await b.close();})();
