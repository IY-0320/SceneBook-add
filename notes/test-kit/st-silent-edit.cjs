// 37차: 알림 없이 바뀐 원문(ST-QuickActions '번역 유지'처럼 mes만 바꾸고 updateMessageBlock) · '더 보기'로 불러온 예전 답변 · 드래그 버튼 끄기.
// 수동 생성으로 문단 뒤 그림 2장을 만든 뒤 원문을 몰래 고쳐 봅니다. 끝나면 첫 메시지 · 채팅 길이 · 설정을 되돌립니다. 인자: 스크린샷 폴더
const {chromium}=require('playwright');const dir=process.argv[2]||'.';
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true});const p=await ctx.newPage();
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 let n=0;await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();n++;await r.fulfill({json:{id:body.id,url:`/user/images/autopic2/2222222${n}-2222-4222-8222-222222222222.png`,status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 const JA=['地下室の空気は冷たく、湿った石の匂いがした。','「ここで待っていろ」と彼は言った。','少年は黙って頷いた。','階段の上から足音が近づいてくる。','「誰だ？」','返事はない。'];
 const saved=await p.evaluate(async({JA})=>{const orig=SillyTavern.getContext.bind(SillyTavern);
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async()=>JSON.stringify({scenes:[{camera:'',size:'portrait',prompt:'basement',after:2,evidence:'「ここで待っていろ」',characters:[]},{camera:'',size:'portrait',prompt:'stairs',after:4,evidence:'階段の上から',characters:[]}]});return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const s=c.extensionSettings.autopic2,keys=['placement','pageFormat','maxScenes','automatic','model'];
   const old={mes:c.chat[0].mes,swipes:c.chat[0].swipes?[...c.chat[0].swipes]:null,extra:JSON.parse(JSON.stringify(c.chat[0].extra??{})),len:c.chat.length,trunc:c.powerUserSettings.chat_truncation,on:c.extensionSettings.autopic2_selection_draw,s:Object.fromEntries(keys.map(k=>[k,s[k]]))};
   const m=c.chat[0];m.mes=JA.join('\n\n');if(Array.isArray(m.swipes))m.swipes[m.swipe_id??0]=m.mes;delete m.extra?.autopic2;if(m.extra)delete m.extra.display_text;
   Object.assign(s,{placement:'inline',pageFormat:'single',maxScenes:3,automatic:'off',model:'nai-diffusion-5-full'});c.saveSettingsDebounced();
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));return old;},{JA});
 const layout=()=>p.evaluate(()=>{const t=document.querySelector('#chat .mes[mesid="0"] .mes_text');return t?[...t.children].map(n=>n.tagName==='FIGURE'?'[그림]':n.textContent.slice(0,5)).join(' | '):'(답변 안 보임)';});
 // 수동 생성으로 그림 2장
 await p.evaluate(()=>document.querySelector('#chat .mes[mesid="0"] .ap2-mes-button.fa-wand-magic-sparkles').click());await p.waitForTimeout(700);
 const d=p.locator('dialog.ap2-manual');await d.getByRole('radio',{name:'AI가 장면 쓰기'}).click().catch(()=>{});await d.getByRole('button',{name:'생성'}).click();await p.waitForTimeout(6000);
 console.log('처음 →',await layout());
 // 알림 없이 원문 한 글자 고치기(QuickActions 번역 유지)
 const silent=fn=>p.evaluate(async src=>{const c=SillyTavern.getContext(),m=c.chat[0];m.mes=eval(src)(m.mes);if(Array.isArray(m.swipes))m.swipes[m.swipe_id??0]=m.mes;c.updateMessageBlock(0,m);await c.saveChat();await new Promise(r=>setTimeout(r,1200));},fn);
 await silent("t=>t.replace('冷たく','冷たくて')");
 console.log('한 글자 고친 뒤 →',await layout());
 await p.screenshot({path:`${dir}/e1-after-edit.png`,fullPage:true});
 // 그림 1번이 붙은 문단(2번)을 통째로 지우기
 await silent("t=>t.split('\\n\\n').filter(x=>!x.startsWith('「ここで')).join('\\n\\n')");
 console.log('문단 지운 뒤 →',await layout());
 await p.waitForTimeout(1500);await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1800));});
 console.log('채팅 다시 연 뒤 →',await layout());
 // '더 보기': 답변 뒤에 메시지를 붙이고 처음에 2개만 보이게
 await p.evaluate(async()=>{const c=SillyTavern.getContext();for(let i=0;i<5;i++)c.chat.push({name:'User',is_user:true,mes:`filler ${i}`,send_date:Date.now(),extra:{}});c.powerUserSettings.chat_truncation=2;await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1800));});
 console.log('처음 화면에 답변 0 있음',await p.evaluate(()=>!!document.querySelector('#chat .mes[mesid="0"]')));
 for(let i=0;i<6&&!(await p.evaluate(()=>!!document.querySelector('#chat .mes[mesid="0"]')));i++){await p.locator('#show_more_messages').click().catch(()=>{});await p.waitForTimeout(700);}
 await p.waitForTimeout(800);console.log('더 보기 뒤 →',await layout());
 await p.evaluate(async v=>{const c=SillyTavern.getContext();c.chat.splice(v.len);c.powerUserSettings.chat_truncation=v.trunc;await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));},saved);
 // 드래그 버튼 끄기
 await p.click('#extensions-settings-button .drawer-toggle');await p.waitForTimeout(500);
 const host=p.locator('#ap2-settings');await host.locator('.inline-drawer-toggle').first().click();await p.waitForTimeout(800);
 await host.getByRole('tab',{name:'표시'}).click();await p.waitForTimeout(800);
 const sw=host.locator('.ap2-plus-seldraw-toggle');console.log('스위치 보임',await sw.isVisible(),'| 처음 켜짐',await sw.locator('input').isChecked());
 {const mt=host.locator('.ap2-plus-meta-toggle');console.log('메타데이터 스위치 보임',await mt.isVisible(),'| 처음 켜짐',await mt.locator('input').isChecked());if(process.argv[2])await mt.screenshot({path:require('path').join(process.argv[2],'meta-toggle.png')}).catch(()=>{});}
 await sw.scrollIntoViewIfNeeded();await host.screenshot({path:`${dir}/e2-toggle.png`});
 await sw.click();await p.waitForTimeout(400);
 await p.click('#extensions-settings-button .drawer-toggle');await p.waitForTimeout(500);
 const select=()=>p.evaluate(()=>{const ps=[...document.querySelectorAll('#chat .mes[mesid="0"] .mes_text p')];const t=ps[0].firstChild;const r=document.createRange();r.setStart(t,0);r.setEnd(t,6);const s=getSelection();s.removeAllRanges();s.addRange(r);});
 const btn=p.locator('.ap2-plus-seldraw');
 await select();await p.waitForTimeout(600);console.log('끈 뒤 드래그 → 버튼 숨김',!(await btn.isVisible()),'| 저장값',await p.evaluate(()=>SillyTavern.getContext().extensionSettings.autopic2_selection_draw));
 await p.evaluate(()=>{const c=SillyTavern.getContext();c.extensionSettings.autopic2_selection_draw=true;getSelection().removeAllRanges();});await p.waitForTimeout(400);
 await select();await p.waitForTimeout(600);console.log('다시 켠 뒤 → 버튼 보임',await btn.isVisible());
 await p.evaluate(async v=>{const c=SillyTavern.getContext();getSelection().removeAllRanges();const m=c.chat[0];m.mes=v.mes;if(v.swipes)m.swipes=v.swipes;m.extra=v.extra;if(v.on===undefined)delete c.extensionSettings.autopic2_selection_draw;else c.extensionSettings.autopic2_selection_draw=v.on;Object.assign(c.extensionSettings.autopic2,v.s);c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
