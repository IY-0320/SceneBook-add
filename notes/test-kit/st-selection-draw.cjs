// 드래그한 부분 그리기 + 문단 유연하게 맞추기(번역 화면). 원문 화면 · 번역문 화면에서 글을 골라 [이 부분 그리기] → AI에게 원문이 가는지, 그림 자리가 맞는지.
// 번역 화면은 message.extra.display_text(번역 확장이 쓰는 자리)에 문단을 합치고 나눈 한국어를 넣어 흉내 냅니다. 끝나면 첫 메시지와 설정을 되돌립니다. 인자: 스크린샷 폴더
const {chromium}=require('playwright');const dir=process.argv[2]||'.';
(async()=>{
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true});const p=await ctx.newPage(); /* 휴대폰처럼 톡 누르기 */
 const logs=[];p.on('pageerror',e=>{if(!/Internal S/.test(e.message))logs.push('PAGEERROR '+e.message)});
 await p.route('**/api/plugins/autopic2/health',r=>r.fulfill({json:{version:'0.5.3',models:{},hasKey:true}}));
 await p.route('**/api/plugins/autopic2/jobs',r=>r.fulfill({json:{jobs:[]}}));
 await p.route('**/api/plugins/autopic2/generate',async r=>{const body=r.request().postDataJSON();await r.fulfill({json:{id:body.id,url:'/user/images/autopic2/22222222-2222-4222-8222-222222222222.png',status:'done',created:new Date().toISOString(),scene:body.scene,config:body.config,seed:7}});});
 await p.goto('http://127.0.0.1:8000/');
 await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.characters?.length>0,null,{timeout:60000});await p.waitForTimeout(2000);
 const JA=['地下室の空気は冷たく、湿った石の匂いがした。','「ここで待っていろ」と彼は言った。','少年は黙って頷いた。','階段の上から足音が近づいてくる。ゆっくりと、確かめるように。','「誰だ？」','返事はない。代わりに、扉の隙間から細い光が差し込んだ。光は床を這い、二人の足元で止まった。','彼は目隠しを外した。青い瞳が闇の中で光った。','「行くぞ」'];
 const KO=['지하실 공기는 차갑고, 축축한 돌 냄새가 났다.','"여기서 기다려." 그가 말했다. 소년은 말없이 고개를 끄덕였다.','계단 위에서 발소리가 다가온다. 천천히, 확인하듯이.','"누구야?"','대답은 없다.','대신 문틈으로 가느다란 빛이 새어 들어왔다. 빛은 바닥을 기어가 두 사람의 발치에서 멈췄다.','그는 안대를 벗었다. 푸른 눈동자가 어둠 속에서 빛났다.','"가자."'];
 const saved=await p.evaluate(async({JA})=>{const orig=SillyTavern.getContext.bind(SillyTavern);
   window.__asks=[];
   SillyTavern.getContext=()=>{const c=orig();c.generateRaw=async(o)=>{window.__asks.push(JSON.stringify(o));return JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:'dark basement',after:1,evidence:'地下室の空気は冷たく',characters:[]},{camera:'',size:'portrait',prompt:'extra scene',after:2,evidence:'ここで待っていろ',characters:[]}]}); /* 일부러 2장: 1장만 써야 함 */};return c;};
   const c=SillyTavern.getContext();await c.selectCharacterById(0);await new Promise(r=>setTimeout(r,2000));
   const s=c.extensionSettings.autopic2,keys=['placement','pageFormat','maxScenes','automatic','model'];const old={mes:c.chat[0].mes,extra:JSON.parse(JSON.stringify(c.chat[0].extra??{})),s:Object.fromEntries(keys.map(k=>[k,s[k]]))};
   const m=c.chat[0];m.mes=JA.join('\n\n');delete m.extra?.autopic2;if(m.extra)delete m.extra.display_text;
   Object.assign(s,{placement:'auto',pageFormat:'single',maxScenes:3,automatic:'off',model:'nai-diffusion-5-full'});c.saveSettingsDebounced();
   await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1500));return old;},{JA});
 const layout=()=>p.evaluate(()=>{const t=document.querySelector('#chat .mes[mesid="0"] .mes_text');return[...t.children].map(n=>n.tagName==='FIGURE'?'[그림]':n.textContent.slice(0,6)).join(' | ');});
 // 문단 k(0부터)의 글 일부를 고릅니다.
 const select=(k,from,to)=>p.evaluate(({k,from,to})=>{const ps=[...document.querySelectorAll('#chat .mes[mesid="0"] .mes_text p')];const t=ps[k].firstChild;const r=document.createRange();r.setStart(t,from);r.setEnd(t,Math.min(to,t.textContent.length));const s=getSelection();s.removeAllRanges();s.addRange(r);return ps[k].textContent;},{k,from,to});
 const btn=p.locator('.ap2-plus-seldraw');
 // 1) 원문 화면: 4번째 문단 일부
 const picked=await select(3,0,12);await p.waitForTimeout(500);
 const box=await btn.boundingBox();console.log('원문 화면 · 고른 문단',picked.slice(0,12),'| 버튼 보임',await btn.isVisible(),box?`위치 y=${box.y|0} (화면 안 ${box.y>0&&box.y+box.height<915})`:'');
 await p.screenshot({path:`${dir}/s1-button.png`});
 await btn.tap();await p.waitForTimeout(600);
 const d=p.locator('dialog.ap2-manual');console.log('창 제목',await d.locator('h2').first().textContent(),'| 인용',await d.locator('.ap2-excerpt').textContent());
 await d.screenshot({path:`${dir}/s2-dialog.png`});
 await d.getByRole('radio',{name:'AI가 장면 쓰기'}).click().catch(()=>{});await d.getByRole('button',{name:'생성'}).click();await p.waitForTimeout(4500);
 let ask=await p.evaluate(()=>window.__asks.at(-1)??'');
 console.log('AI 지시에 인물 찾기 규칙',ask.includes('WHO IS THERE')&&ask.includes('never bring in another library character'));
 console.log('AI 지시에 SELECTED PASSAGE',/SELECTED PASSAGE[^"]*TARGET block 4\)/.test(ask),'| 고른 원문 들어감',ask.includes('階段の上から足音が近づ'));
 console.log('배치(원문 화면) →',await layout());
 console.log('그린 설정에 고른 부분 표시 안 남음',await p.evaluate(()=>{const v=JSON.stringify(SillyTavern.getContext().chat[0].extra?.autopic2??{});return v.length>20&&!v.includes('plusSelection')&&!v.includes('SELECTED');}));
 // 여러 답변에 걸친 선택 · 사용자 메시지 선택에서는 버튼 없음
 const across=await p.evaluate(()=>{const ms=[...document.querySelectorAll('#chat .mes')];if(ms.length<2)return'답변 1개뿐(건너뜀)';const a=ms[0].querySelector('.mes_text'),z=ms[1].querySelector('.mes_text');const r=document.createRange();r.setStart(a,0);r.setEnd(z,1);const s=getSelection();s.removeAllRanges();s.addRange(r);return'두 답변 선택';});
 await p.waitForTimeout(500);console.log(across,'→ 버튼 숨김',!(await btn.isVisible()));
 // 2) 번역 화면(문단 수 다름: 원문 2·3 → 화면 1개, 원문 6 → 화면 2개)
 await p.evaluate(async({KO})=>{const c=SillyTavern.getContext();const m=c.chat[0];m.extra??={};m.extra.display_text=[KO[0],KO[1],KO[2],KO[3],KO[4],KO[5],KO[6],KO[7]].join('\n\n');await c.saveChat();await c.reloadCurrentChat();await new Promise(r=>setTimeout(r,1800));},{KO});
 console.log('배치(번역 화면, 그림은 원문 4 뒤 = 화면 "계단 위에서" 뒤여야) →',await layout());
 // 번역 화면 6번째 문단('대신 문틈으로…' = 원문 6의 뒷부분)
 const before=await p.evaluate(()=>window.__asks.length);
 await select(5,0,10);await p.waitForTimeout(500);console.log('번역 화면 · 버튼 보임',await btn.isVisible());
 await btn.click();await p.waitForTimeout(600);console.log('번역 화면 · 인용(원문이어야)',(await d.locator('.ap2-excerpt').textContent()).slice(0,30));
 await d.getByRole('radio',{name:'AI가 장면 쓰기'}).click().catch(()=>{});await d.getByRole('button',{name:'생성'}).click();await p.waitForTimeout(4500);
 ask=await p.evaluate(()=>window.__asks.at(-1)??'');
 const sel=(ask.match(/SELECTED PASSAGE[^]*?Write exactly/)||[''])[0];
 console.log('AI 요청 수',await p.evaluate(n=>window.__asks.length-n,before),'| TARGET block 6',/TARGET block 6\)/.test(sel),'| 원문 6 들어감',sel.includes('返事はない'),'| 번역문 안 들어감',!/[가-힣]/.test(sel));
 console.log('배치(번역 화면) →',await layout());
 await p.screenshot({path:`${dir}/s3-translated.png`,fullPage:true});
 // 3) 사용자 메시지 · 빈 선택에서는 버튼 없음
 await p.evaluate(()=>getSelection().removeAllRanges());await p.waitForTimeout(400);console.log('선택 풀면 버튼 숨김',!(await btn.isVisible()));
 await p.evaluate(async v=>{const c=SillyTavern.getContext();const m=c.chat[0];m.mes=v.mes;m.extra=v.extra;Object.assign(c.extensionSettings.autopic2,v.s);c.saveSettingsDebounced();await c.saveChat();await new Promise(r=>setTimeout(r,2500));},saved);
 console.log(logs.join('\n')||'오류 없음');await b.close();
})();
