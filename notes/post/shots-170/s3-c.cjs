const L=['토요일 아침, 서연이 카페 문을 열고 들어왔다.','창가에 앉아 있던 하준이 손을 흔들었다.','"많이 기다렸어?" 서연이 웃으며 맞은편에 앉았다.','"아니, 나도 방금 왔어." 하준이 메뉴판을 건넸다.','잠시 뒤 따뜻한 라떼 두 잔이 나왔다.','서연은 두 손으로 잔을 감싸 쥐었다.','둘은 카페를 나와 공원 길을 걸었다.','"다음 주에도 여기서 볼까?" 하준이 물었다.','서연은 고개를 끄덕였다.'];
const SY='긴 검은 머리, 흰 스웨터',HJ='짧은 갈색 머리, 남색 셔츠';
const c=(n,a,line,x)=>({name:n,action:`${n==='서연'?'girl':'boy'}, ${a}${line?`, speech bubble, Text: ${line}`:''}`,outfit:n==='서연'?'white sweater':'navy shirt',x,y:.5});
const pan=(text,blocks,beat,characters,height='medium')=>({text,blocks,beat,quote:L[blocks[0]-1].slice(0,12),height,characters});
exports.L=L;exports.PLAN=JSON.stringify({scenes:[
 {prompt:'cafe, morning, sunlight',after:3,from:1,to:3,characters:[],panels:[pan('wide shot, opening door',[1],'카페에 들어오는 서연',[c('서연','opening door','',.5)],'tall'),pan('upper body, waving',[2],'손을 흔드는 하준',[c('하준','waving','',.5)]),pan('from side, sitting down',[3],'맞은편에 앉는 서연',[c('서연','smile, sitting','많이 기다렸어?',.7)])]},
 {prompt:'cafe, window seat, sunlight',after:6,from:4,to:6,characters:[],panels:[pan('upper body, handing over a menu',[4],'메뉴판을 건네는 하준',[c('하준','smile, holding menu','아니, 나도 방금 왔어.',.5)]),pan('close-up, two cups of latte on table',[5],'라떼 두 잔',[]),pan('close-up, holding cup with both hands',[6],'잔을 감싸 쥔 서연',[c('서연','holding cup','',.5)])]},
 {prompt:'park path, afternoon',after:9,from:7,to:9,characters:[],panels:[pan('wide shot, walking side by side',[7],'공원 길을 걷는 둘',[c('서연','walking','',.35),c('하준','walking','',.65)],'tall'),pan('upper body, looking to the side',[8],'다음 약속을 묻는 하준',[c('하준','looking to the side','다음 주에도 여기서 볼까?',.5)]),pan('close-up, nodding, smile',[9],'고개를 끄덕이는 서연',[c('서연','smile','',.5)])]}]});

if(require.main===module)(async()=>{const S=await require('./lib.cjs').open(3);const{p,st}=S,wait=t=>p.waitForTimeout(t),top=()=>p.locator('dialog[open]').last();
await p.route('**/api/plugins/autopic2/account',r=>r.fulfill({json:{active:true,tier:3,trainingStepsLeft:{fixedTrainingStepsLeft:8000,purchasedTrainingSteps:0},usage:{percent:80,isNegative:false,timeUntilNextPercent:7888}}}));
await p.addStyleTag({content:':root{--SmartThemeCheckboxBgColorR:29!important;--SmartThemeCheckboxBgColorG:29!important;--SmartThemeCheckboxBgColorB:32!important}'});
await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs');window.setHost=x=>m.host.saveSettings({...m.host.settings(),...x});await setHost({fixedScenes:0,maxScenes:3,automatic:'off',speechBubbles:true,bubbleLettering:true,library:[['a','서연','girl, long black hair'],['b','하준','boy, short brown hair']].map(([id,name,appearance])=>({id,name,appearance,outfit:'',negative:'',player:false,profiles:[]}))});delete SillyTavern.getContext().extensionSettings.autopic2_episode;});
await p.evaluate(m=>put(m,[]),L.join('\n\n'));await p.evaluate(x=>{window.aiReply=x;},exports.PLAN);
await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('.ap2-plus-whole');await wait(900);await p.evaluate(()=>document.activeElement?.blur());
await S.shot('whole-start',{x:0,y:0,width:412,height:338});
await p.locator('.ap2-plus-whole').click();await p.setViewportSize({width:412,height:736});await wait(600);await S.shot('whole-setup');
await top().locator('button',{hasText:'AI로 컷 나누기'}).click();await wait(1500);await p.evaluate(()=>{toastr.options.hideDuration=0;toastr.remove();});await p.setViewportSize({width:412,height:1157});
await p.locator('.ap2-plus-ep-page summary').nth(1).click();await wait(500);await p.evaluate(()=>document.activeElement?.blur());
await S.shot('whole-plan');
// draw
await p.setViewportSize({width:412,height:860});st.pages=true;await top().locator('button',{hasText:'3장 생성'}).click();
for(let k=0;k<30&&await p.locator('#chat .ap2-figure img').count()<3;k++)await wait(400);await wait(1200);console.log('gens',st.gens.length,'asks',await p.evaluate(()=>window.asks.length),await p.evaluate(()=>toasts));
await p.evaluate(async()=>{const c=SillyTavern.getContext(),v=Object.values(c.chat.at(-1).extra.autopic2.views).at(-1);v.slots.forEach((s,i)=>s.versions.forEach(j=>{j.url=PAGE(i+1);delete j.lettered;}));c.saveChat=async()=>{};});
await p.evaluate(async()=>{const c=SillyTavern.getContext();await c.saveChat();await c.reloadCurrentChat();await w(1200);toastr.remove();document.querySelectorAll('.ch_name,.mes .avatar,.mesAvatarWrapper,.swipe_right,.swipes-counter').forEach(x=>x.style.visibility='');});
await p.setViewportSize({width:412,height:2400});await wait(900);await p.evaluate(()=>{document.querySelector('#chat').scrollTop=0});await wait(300);
console.log(await p.evaluate(()=>JSON.stringify([...document.querySelectorAll('#chat .mes_text, #chat .ap2-figure, #chat .mes_text p')].map(x=>{const r=x.getBoundingClientRect();return[x.tagName,x.className,r.x|0,r.y|0,r.width|0,r.height|0]}))));await S.shot('whole-result',{x:60,y:334,width:322,height:992});await S.shot('whole-result-long',{x:60,y:334,width:322,height:1440});
await S.close();})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
