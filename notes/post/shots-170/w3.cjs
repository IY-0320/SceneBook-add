(async()=>{const S=await require('./lib.cjs').open(3);const{p,st}=S,wait=t=>p.waitForTimeout(t),top=()=>p.locator('dialog[open]').last();
await p.evaluate(()=>{const c=SillyTavern.getContext();delete c.extensionSettings.autopic2_original_view;delete c.extensionSettings.autopic2_translated_view;});
await p.evaluate(async()=>{const ja='七時半には目玉焼き焼いて待ってるからね。……いってらっしゃい。',ko='일곱 시 반에는 달걀 프라이 해 놓고 기다릴게. ……다녀와.';
 const pageScene={title:'',prompt:'bedroom, morning',camera:'',negative:'',after:1,evidence:'',characters:[],pageFormat:'webtoon',bubbles:true,letter:true,page:{panels:[{text:'upper body',characters:[{name:'서연',prompt:`girl, speech bubble, Text: ${ja} [ko: ${ko}]`,x:.5,y:.5}]}]}};
 await put('"일곱 시 반에는 달걀 프라이 해 놓고 기다릴게. 다녀와." 서연이 말했다.',[{versions:[job(ID(1),{url:'/user/images/autopic2/22222222-2222-4222-8222-000000000921.png',lettered:BUB('ja'),letteredKo:BUB('ko'),pageScene,letters:{boxes:[{x0:240,y0:900,x1:545,y1:1040}],texts:[ja],ko:[ko],scan:2,marks:[],effects:[]}})]}]);});
for(let k=0;k<3&&!await p.locator('dialog.ap2-viewer[open]').count();k++){await p.locator('#chat .ap2-image-open').first().click();await wait(700);}
const v=p.locator('dialog.ap2-viewer').last(),on=()=>v.locator('.ap2-plus-flip button[aria-pressed=true]').innerText(),href=()=>v.locator('.ap2-viewer-footer a').getAttribute('href');
console.log(await v.innerText(),'|',await v.locator('.ap2-plus-flip').innerText(),await on(),await href());
await p.evaluate(()=>{toastr.remove();document.activeElement?.blur()});await require('./ring.cjs').ring(v.locator('.ap2-plus-flip'),2);await S.shot('at-flip-ja');
await v.locator('.ap2-plus-flip button',{hasText:'번역'}).click();await wait(900);console.log(await on(),await href());await p.evaluate(()=>document.activeElement?.blur());await S.shot('at-flip-ko');await S.close();process.exit(0);
await v.locator('.ap2-plus-flip button',{hasText:'원본'}).click();await wait(700);console.log(await on(),await href());
await v.locator('.ap2-plus-flip button',{hasText:'번역'}).click();await wait(500);
await v.locator('.ap2-viewer-footer .ap2-menu-trigger').click();await wait(300);console.log('더보기',await p.locator('.ap2-action-panel:popover-open').innerText());await p.locator('.ap2-action-panel:popover-open button',{hasText:'말풍선 · 효과음'}).click();await p.locator('dialog .ap2-bubble-list textarea').first().waitFor();await wait(500);
console.log('EDIT',await top().innerText(),await top().locator('textarea').evaluateAll(l=>l.map(x=>x.value)),await p.locator('.ap2-plus-lang button').evaluateAll(l=>l.map(x=>x.textContent+':'+(x.ariaPressed??x.ariaChecked))));await S.shot('t3-edit');
await p.locator('.ap2-plus-lang button').first().click();await wait(300);console.log(await top().locator('textarea').evaluateAll(l=>l.map(x=>x.value)));
await S.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
