// 54차 안라스 · V5 잔여량. node st-account-usage.cjs [home|make|key] <폴더>  (가짜 계정 응답만 씀 · 안라스 0)
const {open}=require('./st-lib.cjs');const part=process.argv[2]??'home',out=process.argv[3]??'.';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''?` · ${more}`:''}`);};
const opus=(percent,o={})=>({active:true,tier:3,trainingStepsLeft:{fixedTrainingStepsLeft:1000,purchasedTrainingSteps:250},usage:{percent,isNegative:false,timeUntilNextPercent:7888},...o});
(async()=>{
 const S=await open(),{p,st}=S;const acc={calls:0,reply:opus(62),status:200,slow:0},errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/api/plugins/autopic2/account',async r=>{acc.calls++;const {reply,status,slow}=acc;if(slow)await new Promise(q=>setTimeout(q,slow));await r.fulfill({status,json:reply}).catch(()=>{});});
 const wait=t=>p.waitForTimeout(t),wand=n=>p.evaluate(n=>document.querySelectorAll('#ap2-wand .list-group-item')[n].click(),n);
 const line=sel=>p.locator(sel).first().innerText().then(t=>t.replace(/\s+/g,' ').trim());
 const openStudio=async()=>{await wand(0);await p.waitForSelector('dialog[open] .ap2-plus-account',{timeout:8000});};
 const bar='dialog[open] .ap2-plus-account-text',again='dialog[open] .ap2-plus-account-again';
 if(part==='home'){
  await wait(1500);ok('실리를 켠 것만으로는 조회 안 함',acc.calls===0,acc.calls);
  await openStudio();await wait(700);
  ok('시작 탭 한 줄',await line(bar)==='안라스 1,250 · V5 62% 남음',await line(bar));ok('조회 1번',acc.calls===1,acc.calls);
  ok('자동 삽화 위에 있음',await p.evaluate(()=>{const b=document.querySelector('dialog[open] .ap2-plus-account'),n=b.nextElementSibling;return n.classList.contains('ap2-section')&&/자동 삽화/.test(n.textContent);}));
  await p.screenshot({path:`${out}/usage-home.png`});
  const nav=id=>p.locator(`dialog[open] .ap2-nav-item[data-page=${id}]`).click();
  await nav('queue');await wait(400);await nav('home');await wait(500);ok('3분 안에는 다시 안 물음',acc.calls===1,acc.calls);
  await p.click('dialog[open] .ap2-plus-account-open');await wait(500);
  const box=()=>line('dialog.ap2-plus-usage .ap2-body');
  let t=await box();ok('자세히 창',/안라스 잔액 1,250 구독분 1,000 구매분 250 구독 Opus/.test(t)&&/V5 남은 할당량 62%/.test(t)&&/하루 약 11%/.test(t)&&/약 3일 11시간/.test(t),t);
  await p.screenshot({path:`${out}/usage-detail.png`});
  const over=await p.evaluate(()=>{const d=document.querySelector('dialog.ap2-plus-usage');return d.scrollWidth-d.clientWidth;});ok('가로로 안 넘침',over<=0,over);
  const say=async(name,reply,test,status=200)=>{acc.reply=reply;acc.status=status;await p.locator('dialog.ap2-plus-usage button',{hasText:'새로고침'}).click();await wait(450);const a=await box(),b=await p.evaluate(()=>[...document.querySelectorAll('dialog[open] .ap2-plus-account-text')][0].textContent);ok(name,test(a,b),`${a.slice(0,150)} | ${b}`);};
  await say('V5를 다 쓴 경우',opus(-3,{usage:{percent:-3,isNegative:true,timeUntilNextPercent:7888}}),(a,b)=>/소진/.test(a)&&b.endsWith('V5 할당량 소진'));
  await say('V5 정보가 없는 경우',opus(0,{usage:undefined}),(a,b)=>/조회 미지원/.test(a)&&b==='안라스 1,250 · V5 조회 미지원');
  await say('Opus가 아닌 구독',opus(100,{tier:1}),(a,b)=>/Opus 구독에만/.test(a)&&b==='안라스 1,250');
  await say('안라스 0',opus(100,{trainingStepsLeft:{fixedTrainingStepsLeft:0,purchasedTrainingSteps:0}}),(a,b)=>/0 \(소진\)/.test(a)&&/가득 참/.test(a)&&b==='안라스 0 (소진) · V5 100% 남음');
  await say('구매분을 못 받음',opus(100,{trainingStepsLeft:{fixedTrainingStepsLeft:1000}}),(a,b)=>/구매분 확인 불가/.test(a)&&/1,000 이상/.test(b));
  await say('1%보다 적게 남음',opus(0),(a,b)=>/1% 미만 남음/.test(b));
  await say('조회 실패면 전 값과 함께',{error:'NovelAI 계정 상태를 조회할 수 없습니다.'},(a,b)=>/갱신 실패/.test(b)&&/1,250/.test(b)&&/조회할 수 없습니다/.test(a),502);
  ok('그림 · AI 요청 없음',st.gens.length===0&&await p.evaluate(()=>window.asks.length)===0);
 }
 if(part==='make'){
  await p.evaluate(()=>put('첫 문단이에요.\n\n둘째 문단이에요.',[]));await p.evaluate(()=>{window.aiReply=JSON.stringify({scenes:[{camera:'from side',size:'portrait',prompt:'cafe',after:1,characters:[]}]});});await wait(600);
  ok('채팅만 볼 때는 조회 안 함',acc.calls===0,acc.calls);
  const manual=()=>wand(1);await manual();await p.waitForSelector('dialog[open] .ap2-plus-account-line');await wait(600);
  ok('수동 생성 창 한 줄',await line(bar)==='안라스 1,250 · V5 62% 남음',await line(bar));await p.screenshot({path:`${out}/usage-manual.png`});
  acc.reply=opus(61,{trainingStepsLeft:{fixedTrainingStepsLeft:990,purchasedTrainingSteps:250}});
  await p.locator('dialog[open] .ap2-manual-modes button',{hasText:'직접'}).click();await p.fill('dialog[open] textarea','rainy cafe');await p.locator('dialog[open] footer button',{hasText:'생성'}).click();await wait(3500);
  ok('그림 1장 생성',st.gens.length===1,st.gens.length);ok('안 보이면 그린 뒤에도 조회 안 함',acc.calls===1,acc.calls);
  await openStudio();await wait(700);ok('다시 열면 새 값',await line(bar)==='안라스 1,240 · V5 61% 남음'&&acc.calls===2,`${await line(bar)} · ${acc.calls}`);
  // 창을 연 채로 3장 연속: 마지막 뒤 한 번만
  acc.reply=opus(60);st.slow=500;const before=acc.calls;
  const n=await p.evaluate(async()=>{const m=await import(X+'src/addon/account-usage.mjs');for(let i=0;i<3;i++){m.plusAnlasSpent();await w(400);}await w(2600);return 1;});
  ok('연달아 끝나면 조회는 한 번',acc.calls===before+1,acc.calls-before);ok('열린 화면이 바뀜',/V5 60%/.test(await line(bar)),await line(bar));
  // V4.5
  await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());Object.assign(SillyTavern.getContext().extensionSettings.autopic2,{model:'nai-diffusion-4-5-full',transparent:false});});await wait(300);
  await manual();await p.waitForSelector('dialog[open] .ap2-plus-account-line');await wait(400);ok('V4.5면 안라스만',await line(bar)==='안라스 1,250',await line(bar));
  await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());});
  const tool=async(label,name)=>{await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));const hit=await p.evaluate(l=>{const b=[...document.querySelectorAll('#chat figure button')].find(x=>(x.title+x.getAttribute('aria-label')).includes(l));b?.click();return b?.title??null;},label);await wait(900);const s=await p.locator('dialog[open] .ap2-plus-account-line').count();ok(name,s===1,hit??'버튼 없음');await p.screenshot({path:`${out}/usage-${name.replace(/\s/g,'')}.png`});return s;};
  await tool('수정','연필 창');
  await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());const s=SillyTavern.getContext().extensionSettings.autopic2;s.presets=[{name:'V5 그림체',config:{model:'nai-diffusion-5-full',style:'ink'}}];});await tool('수정','연필 창 다시');
  const v45=await line(bar);await p.evaluate(async()=>{document.querySelector('dialog[open] .ap2-body .fa-list-ul, dialog[open] .ap2-body .fa-list').closest('button').click();await w(500);const d=[...document.querySelectorAll('dialog[open]')].at(-1);[...d.querySelectorAll('button')].find(b=>/V5 그림체/.test(b.textContent)).click();await w(500);});
  ok('V5 프리셋을 고르면 V5도 보임',!/V5/.test(v45)&&/V5 60%/.test(await line(bar)),`${v45} → ${await line(bar)}`);
  const d=p.locator('dialog[open] footer button',{hasText:'인물 배치'});if(await d.count()){await d.click();await wait(900);ok('장면 편집 창',await p.locator('dialog[open] .ap2-plus-account-line').count()>=1);await p.locator('dialog[open] button',{hasText:'추가'}).first().click();await wait(300);ok('장수도 함께',/^이번 2장 · 안라스/.test(await line(bar)),await line(bar));await p.screenshot({path:`${out}/usage-editor.png`});}
 }
 if(part==='key'){
  acc.status=401;acc.reply={error:'NovelAI 키를 먼저 저장하세요.',code:'REQUEST_FAILED'};await openStudio();await wait(600);ok('키가 없을 때',/키를 저장하면/.test(await line(bar)),await line(bar));
  acc.status=200;acc.reply=opus(62);const key=()=>p.evaluate(()=>{const c=SillyTavern.getContext();return c.eventSource.emit(c.eventTypes.SECRET_WRITTEN,'api_key_novel');});
  await key();await wait(500);ok('키를 넣으면 바로 보임',/1,250/.test(await line(bar)),await line(bar));
  // 옛 계정의 늦은 응답
  acc.slow=1200;acc.reply=opus(11,{trainingStepsLeft:{fixedTrainingStepsLeft:7,purchasedTrainingSteps:0}});await p.click(again);await wait(200);
  acc.slow=0;acc.reply=opus(88,{trainingStepsLeft:{fixedTrainingStepsLeft:500,purchasedTrainingSteps:0}});await key();await wait(1700);
  ok('늦게 온 옛 계정 값은 버림',await line(bar)==='안라스 500 · V5 88% 남음',await line(bar));
  const before=acc.calls;await p.evaluate(()=>{const c=SillyTavern.getContext();return c.eventSource.emit(c.eventTypes.SECRET_WRITTEN,'api_key_openai');});await wait(400);ok('다른 키는 상관없음',acc.calls===before);
  // 여러 번 눌러도 진행 중인 조회를 같이 씀
  acc.slow=600;const b2=acc.calls;await p.evaluate(async()=>{const m=await import(X+'src/addon/account-usage.mjs');m.openAccount();document.querySelectorAll('.ap2-plus-account-again').forEach(b=>b.click());});await wait(900);ok('조회를 같이 씀',acc.calls-b2<=1,acc.calls-b2);
  // 확장 칸
  acc.slow=0;await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelector('#extensions-settings-button .drawer-toggle')?.click();});await wait(600);
  await p.evaluate(()=>document.querySelector('#ap2-settings .inline-drawer-header').click());await wait(900);ok('확장 칸에도 보임',/안라스 500/.test(await line('#ap2-settings .ap2-plus-account-text')),await line('#ap2-settings .ap2-plus-account-text'));
  await p.locator('#ap2-settings .ap2-plus-account').scrollIntoViewIfNeeded();await p.screenshot({path:`${out}/usage-drawer.png`});
 }
 ok('오류 없음',!errors.length,errors.join(' / ').slice(0,300));await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message);process.exit(1);});
