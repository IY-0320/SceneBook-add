(async()=>{const S=await require('./s1-common.cjs').start();const{p,wait,acc}=S;
 await p.evaluate(()=>put('창밖으로 노을이 번지고 있었다.\n\n"오늘은 여기까지 걷자." 서연이 조용히 말했다.',[{versions:[{...job(ID(903)),url:ART(3),scene:{...job('x').scene,prompt:'green hills'},plainScene:{...job('x').scene,prompt:'green hills'}}]}]));
 await wait(500);console.log('before open calls',acc.calls);
 let h=await S.studio('home');await S.clean();await p.addStyleTag({content:'.ap2-plus-version,.ap2-version{visibility:hidden!important}'});await wait(500);const st=p.locator('dialog.ap2-studio');
 const sb=await st.boundingBox(),lb=await h.locator('.ap2-section:visible').first().boundingBox();await S.shot('anlas-line',{x:0,y:0,width:412,height:Math.ceil(lb.y+lb.height+5)});
 await h.locator('.ap2-plus-account-open').click();await wait(600);console.log('DETAIL',await S.text(S.top()),await S.labels(S.top()),'calls',acc.calls);await S.shot('a-full');
 const cs=await p.addStyleTag({content:'dialog.ap2-studio{visibility:hidden!important}dialog::backdrop{background:#fff!important;backdrop-filter:none!important}#chat,#sheld,#top-bar,#top-settings-holder{visibility:hidden!important}'});await wait(300);await S.shot('anlas-detail',await S.top().boundingBox());await cs.evaluate(n=>n.remove());
 const t0=acc.calls;await S.top().getByRole('button',{name:'새로고침'}).click();await wait(400);console.log('refresh',acc.calls-t0);await S.top().getByRole('button',{name:'닫기'}).click();
 const q=await S.studio('queue');console.log('QUEUE',await S.labels(q));await q.locator('.ap2-menu-trigger').first().click();await wait(300);await p.locator('.ap2-action-panel:popover-open').getByRole('button',{name:'계정 사용량'}).click();await wait(500);console.log('FROM QUEUE',(await S.text(S.top())).slice(0,60));
 const closeAll=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await closeAll();
 const line=async n=>{const l=S.top().locator('.ap2-plus-account-line');console.log(n,'|',await S.top().locator('h2').first().innerText(),'|',await l.count()?await S.text(l.first()):'없음');};
 await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await wait(900);await line('수동 생성');await S.shot('a-manual');await closeAll();
 const fig=async t=>{const r=await p.evaluate(l=>{const b=[...document.querySelectorAll('#chat figure button')].find(x=>(x.title+(x.getAttribute('aria-label')||'')).includes(l));b?.click();return b?.title??null;},t);await wait(900);return r;};
 console.log(await fig('수정'));await line('수정');
 const ed=S.top().locator('footer button',{hasText:'인물 배치'});if(await ed.count()){await ed.click();await wait(900);await line('장면 편집');}await closeAll();
 await p.evaluate(()=>document.querySelector('#chat figure .ap2-image-open').click());await wait(500);if(!await p.locator('dialog.ap2-viewer').count()){await p.locator('#chat figure .ap2-image-open').first().click();await wait(600);}
 await p.locator('dialog.ap2-viewer').getByRole('button',{name:'손보기'}).click();await wait(1200);await line('손보기');await closeAll();
 // V4.5
 await p.evaluate(()=>{E().autopic2.model='nai-diffusion-4-5-full';});await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await wait(900);await line('V4.5 수동');await closeAll();h=await S.studio('home');console.log('V4.5 시작 탭',await S.text(h.locator('.ap2-plus-account')));
 const say=async(n,reply,status=200)=>{acc.reply=reply;acc.status=status;await h.locator('.ap2-plus-account-again').click();await wait(400);console.log(n,'|',await S.text(h.locator('.ap2-plus-account')));};
 const o=(x={})=>({active:true,tier:3,trainingStepsLeft:{fixedTrainingStepsLeft:9200,purchasedTrainingSteps:1250},usage:{percent:62,isNegative:false,timeUntilNextPercent:7888},...x});
 await say('Tablet',o({tier:1}));await say('V5 소진',o({usage:{percent:-3,isNegative:true,timeUntilNextPercent:7888}}));await say('추가분',o({usage:{percent:0,isNegative:true,purchasedPercent:20,timeUntilNextPercent:7888}}));await say('usage 없음',o({usage:undefined}));await say('실패',{error:'x'},502);
 const n0=acc.calls;await wait(2500);console.log('자동 재조회',acc.calls-n0);
 console.log('asks',await p.evaluate(()=>asks.length),'gens',S.st.gens.length,S.log);await p.evaluate(()=>put('창밖으로 노을이 번지고 있었다.',[]));await S.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
