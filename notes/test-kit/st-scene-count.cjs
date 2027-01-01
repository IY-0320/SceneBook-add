// 58차 그릴 장수. node st-scene-count.cjs [ui|auto|manual|batch] <폴더>  (가짜 AI · 가짜 그림, 안라스 0)
const {open}=require('./st-lib.cjs');const part=process.argv[2]??'ui',out=process.argv[3]??'.';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''?` · ${typeof more==='string'?more:JSON.stringify(more)}`:''}`);};
(async()=>{
 const S=await open(),{p,st}=S,errors=[];p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t),top=()=>p.locator('dialog[open]').last(),toasts=()=>p.evaluate(()=>window.toasts.join('\n')),asks=()=>p.evaluate(()=>window.asks.length);
 const set=o=>p.evaluate(async o=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),...o});},o),get=k=>p.evaluate(k=>SillyTavern.getContext().extensionSettings.autopic2[k],k);
 const scene=(t,after,x={})=>({camera:'from side, upper body',size:'portrait',prompt:t,after,characters:[{name:'서연',action:'girl, smiling',x:.5,y:.5}],...x}),ai=(...scenes)=>p.evaluate(s=>{window.aiReply=JSON.stringify({scenes:s});},scenes);
 const plan=(...list)=>`<!--scenebook\n${list.map(([t,q])=>`scene\ncamera: from side, upper body\nsize: portrait\nprompt: ${t}\n${q?`quote: ${q}\n`:''}char: 서연\naction: girl, smiling\npos: 0.5, 0.5`).join('\n')}\n-->`;
 const manual=async()=>{await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('dialog.ap2-manual footer');await p.locator('dialog.ap2-manual .ap2-segment',{hasText:'AI가 장면 쓰기'}).click();await p.locator('dialog.ap2-manual footer button',{hasText:'생성'}).click();};
 const slots=i=>p.evaluate(i=>Object.values(SillyTavern.getContext().chat[i].extra.autopic2?.views??{}).at(-1)?.slots?.filter(x=>x.versions?.length).length??0,i),auto=()=>p.evaluate(()=>{const m=SillyTavern.getContext().chat.at(-1);return Object.values(m.extra.autopic2.views).at(-1).automatic?.status;});
 if(part==='ui'){
  await set({maxScenes:3});await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[0].click());await p.waitForSelector('dialog[open] .ap2-nav-item');await p.locator('dialog[open] .ap2-nav-item[data-page=image]').click();await wait(600);
  const B='dialog[open] .ap2-plus-count',seg=t=>p.locator(`${B} .ap2-segment`,{hasText:t});ok('업데이트 전 설정은 AI 자동 · 최대 3장',await seg('AI 자동').getAttribute('aria-checked')==='true'&&await p.locator(`${B} select`).inputValue()==='3'&&!await get('fixedScenes'));
  await p.locator(B).scrollIntoViewIfNeeded();await p.screenshot({path:`${out}/count-auto.png`});await seg('3장').click();await wait(500);ok('누르면 바로 정확히 3장',await get('fixedScenes')===3&&await get('maxScenes')===3);ok('최대 장수는 숨음',!await p.locator(`${B} select`).isVisible());await p.screenshot({path:`${out}/count-fixed.png`});
  ok('글자가 안 잘림',await p.evaluate(B=>[...document.querySelectorAll(`${B} .ap2-segment`)].every(x=>x.scrollWidth<=x.clientWidth+1),B));
  await p.locator('dialog[open] .ap2-segment',{hasText:'컬러 만화'}).click();await wait(300);ok('만화에서도 장수가 그대로',await get('fixedScenes')===3);await seg('1장').click();await wait(300);await p.locator('dialog[open] .ap2-segment',{hasText:'웹툰 컷'}).click();await wait(400);ok('1장 고정은 웹툰 컷에서도 1장',await get('fixedScenes')===1&&await get('maxScenes')===3,[await get('fixedScenes'),await get('maxScenes')]);
  await seg('AI 자동').click();await wait(200);await p.locator(`${B} select`).selectOption('5');await wait(500);ok('자동으로 돌리면 최대 장수',await get('fixedScenes')===0&&await get('maxScenes')===5);await wait(2500);await p.reload();await p.waitForFunction(()=>window.SillyTavern?.getContext?.()?.extensionSettings?.autopic2,null,{timeout:60000});ok('다시 열어도 그대로',await get('maxScenes')===5&&await get('fixedScenes')===0);
  ok('오류 없음',!errors.length,errors.join(' / ').slice(0,300));await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);
 }
 if(part==='auto'){
  await set({fixedScenes:3,maxScenes:1,automatic:'generate',placement:'auto'});await put0();
  let n=st.gens.length;await p.evaluate(m=>reply(m),`서연이 창가에서 우산을 접고 웃었다.\n\n${plan(['window seat, rain','우산을 접고 웃었다'])}`);await wait(3500);ok('1장만 와도 구도를 나눠 3장',st.gens.length-n===3,st.gens.length-n);const c=st.gens.slice(n).map(g=>(JSON.stringify(g.scene).match(/close-up|upper body|wide shot|cowboy shot|full body/)||[])[0]??JSON.stringify(g.scene).slice(0,200));ok('세 장의 구도가 모두 다름',new Set(c).size===3,c);ok('AI 추가 요청 없음',await asks()===0);ok('3장 모두 같은 답변에',await slots(1)===3);ok('완료 알림 한 번',(await toasts()).match(/삽화 3장 생성 완료/g)?.length===1);
  n=st.gens.length;await p.evaluate(m=>reply(m),`하나.\n\n둘.\n\n셋.\n\n넷.\n\n다섯.\n\n${plan(['s1','하나.'],['s2','둘.'],['s3','셋.'],['s4','넷.'],['s5','다섯.'])}`);await wait(3500);const got=st.gens.slice(n).map(g=>(g.scene.prompt.match(/s\d/)||[])[0]);ok('5장이 오면 처음 · 끝 포함 3장',got.join()==='s1,s3,s5',got);
  await set({fixedScenes:6});n=st.gens.length;await p.evaluate(m=>reply(m),`짧은 글.\n\n${plan(['only one','짧은 글.'])}`);await wait(1500);ok('모자라면 그리지 않음',st.gens.length===n&&await auto()==='short',await auto());ok('몇 장이 모자란지 알림',/6장 중 1장 준비됨 · 5장 보완 필요/.test(await toasts()));ok('갑자기 창을 띄우지 않음',await p.locator('dialog[open]').count()===0);
  await p.locator('#toast-container .toast-warning').last().click();await wait(400);ok('알림을 누르면 고르는 창',/그릴 장수가 모자랍니다/.test(await top().innerText()));await p.screenshot({path:`${out}/count-short.png`});await top().locator('button',{hasText:'1장만 그리기'}).click();await wait(2000);ok('있는 장면만 그리기',st.gens.length===n+1,st.gens.length-n);
  // AI 자동은 전과 같음
  await set({fixedScenes:0,maxScenes:3});n=st.gens.length;await p.evaluate(m=>reply(m),`마지막 글.\n\n${plan(['auto one','마지막 글.'])}`);await wait(1800);ok('AI 자동은 쓴 만큼만',st.gens.length===n+1,st.gens.length-n);ok('AI 요청 0',await asks()===0);
 }
 async function put0(){await p.evaluate(()=>put('첫 글이다.',[]));await wait(300);}
 if(part==='manual'){
  await set({fixedScenes:3,maxScenes:2});await p.evaluate(()=>put('서연이 창가에 앉았다.\n\n비가 그쳤다.',[]));await ai(scene('a',1),scene('b',2));await manual();await wait(3500);ok('수동도 3장',st.gens.length===3,st.gens.length);ok('AI 요청 1번',await asks()===1);const sent=await p.evaluate(()=>window.asks[0]);ok('정확히 3장으로 부탁',/write exactly 3 scenes/.test(sent)&&!/normally 1,|Choose 1 to/.test(sent));
  await set({fixedScenes:6});await ai(scene('c',1));let n=st.gens.length;await manual();await wait(1200);ok('모자라면 묻고 안 그림',st.gens.length===n&&/6장 중 1장 준비됨/.test(await top().innerText())&&await asks()===2);
  await ai(...[1,2,3,4,5,6].map(i=>scene('d'+i,1)));await top().locator('button',{hasText:'다시 구성'}).click();await wait(4500);ok('다시 구성하면 6장',st.gens.length===n+6&&await asks()===3,[st.gens.length-n,await asks()]);
  await ai(scene('e',1));n=st.gens.length;await manual();await wait(1200);await top().locator('button',{hasText:'직접 편집'}).click();await wait(900);ok('직접 편집은 받은 장면으로',await p.locator('dialog.ap2-editor').count()===1&&/장면 1 \/ 1/.test(await p.locator('dialog.ap2-editor').innerText()));await p.locator('dialog.ap2-editor button',{hasText:'추가'}).first().click();await wait(300);ok('편집 창에서 장면 추가 가능',/장면 2 \/ 2/.test(await p.locator('dialog.ap2-editor select').first().innerText()));await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  // 형식 확인: 만화 3쪽
  await set({fixedScenes:3,pageFormat:'comic',panelCount:0});const pg=(i,k)=>({prompt:'page'+i,after:1,panels:Array.from({length:k},(_,j)=>({text:`p${i}-${j}`,characters:[]}))});await ai(pg(1,4),pg(2,4));n=st.gens.length;await manual();await wait(3500);ok('만화는 칸을 나눠 3장',st.gens.length===n+3,st.gens.length-n);
  await set({panelCount:4});await ai(pg(1,4));n=st.gens.length;await manual();await wait(1200);ok('칸 수를 정했으면 나누지 않고 물음',st.gens.length===n&&/3장 중 1장/.test(await top().innerText()));await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
  // 한 장 재생성은 1장
  await set({pageFormat:'single',panelCount:0,fixedScenes:3});n=st.gens.length;await p.evaluate(()=>{const b=[...document.querySelectorAll('#chat .ap2-figure button')].find(x=>x.title==='같은 프롬프트, 새 시드로 다시 그리기');b.click();});await wait(1500);ok('재생성은 그 그림 1장만',st.gens.length===n+1,st.gens.length-n);
 }
 if(part==='batch'){
  await set({fixedScenes:3});await p.evaluate(()=>put('서연이 창가에 앉았다.\n\n비가 그쳤다.',[]));await ai(scene('a',1),scene('b',1),scene('c',2));
  let n=0;st.slow=250;const orig=setInterval(()=>{st.mode=st.gens.length===2&&!st.done?{status:500,json:{error:'fake'}}:'ok';},5);await manual();await wait(5000);ok('2번째만 실패: 2/3장 완료',/삽화 2\/3장 완료 · 1장 실패/.test(await toasts())&&!/삽화 3장 생성 완료/.test(await toasts()),(await toasts()).split('\n').slice(-3));
  st.done=true;n=st.gens.length;await p.locator('#chat button',{hasText:'다시 그리기'}).first().click();await wait(2500);clearInterval(orig);ok('실패한 장만 다시',st.gens.length===n+1,st.gens.length-n);ok('다시 그리면 3장 완료',/삽화 3장 생성 완료/.test(await toasts())&&await slots(0)===3,await slots(0));ok('AI 요청은 처음 1번',await asks()===1);
 }
 ok('오류 없음',!errors.length,errors.join(' / ').slice(0,300));await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,600));process.exit(1);});
