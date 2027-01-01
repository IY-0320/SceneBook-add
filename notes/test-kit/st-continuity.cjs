// 65차: 실제 실리에서 옷 · 배경 이어 가기. node st-continuity.cjs [story|proof|manual|episode|off] <폴더> [pc]  (가짜 AI · 가짜 그림, 안라스 0)
const {open}=require('./st-lib.cjs');const part=process.argv[2]??'story',out=process.argv[3]??'.',pc=process.argv[4]==='pc';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''?` · ${typeof more==='string'?more:JSON.stringify(more)}`:''}`);};
(async()=>{
 const S=await open(pc?{w:1280,h:860,touch:false}:{}),{p,st}=S,errors=[];p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t),text=x=>JSON.stringify(x?.scene??x??'');
 const host=x=>p.evaluate(async x=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),...x});},x);
 await host({maxScenes:3,automatic:'generate',library:[{id:'a',name:'서연',appearance:'girl, black hair',outfit:'school uniform',negative:'',player:false,profiles:[]},{id:'b',name:'민준',appearance:'boy, brown hair',outfit:'white shirt, jeans',negative:'',player:false,profiles:[]}]});
 await p.evaluate(()=>{window.inject=[];const C=SillyTavern.getContext.bind(SillyTavern);SillyTavern.getContext=()=>{const c=C(),f=c.setExtensionPrompt;c.setExtensionPrompt=(k,v,...a)=>{if(v&&/image_generation/.test(v))window.inject.push(v);return f(k,v,...a);};return c;};});
 const scene=(link,prompt,people,quote='')=>`scene\nlink: ${link}\ncamera: from side, upper body\nprompt: ${prompt}\n${quote?`quote: ${quote}\n`:''}${people.map(([n,extra='',act='girl, smiling'])=>`char: ${n}\n${extra?`${extra}\n`:''}action: ${act}\npos: 0.5, 0.5\n`).join('')}`,plan=(...x)=>`<!--scenebook\n${x.join('')}-->`;
 const reply=async mes=>{const n=st.gens.length;await p.evaluate(m=>reply(m),mes);for(let i=0;i<40&&st.gens.length===n;i++)await wait(100);await wait(350);return st.gens[n];},who=(g,name)=>g?.scene.characters.find(c=>c.name===name)?.prompt??'(없음)';
 await p.evaluate(()=>put('첫 글이다.',[]));await wait(300);
 if(part==='proof'){
  const next=(body,extra)=>reply(`${body}\n\n${plan(scene('same','1girl, rooftop',[['서연',extra]]))}`);
  let g=await reply(`서연은 옥상에 올라왔다.\n\n${plan(scene('move 옥상','1girl, rooftop, sunset',[['서연','outfit: pink pajamas']]))}`);
  ok('첫 그림은 잠옷과 노을',/pink pajamas/.test(who(g,'서연'))&&/sunset/.test(g?.scene.prompt));
  g=await next('서연은 몸에 딱 맞는 남색 정장 차림으로 나왔다.','outfit: navy blazer, dress pants\nchange: replace | navy blazer, dress pants | 남색 정장 차림으로 나왔다');
  const dressed=g=>['navy blazer','dress pants'].every(t=>who(g,'서연').includes(t))&&!/pajamas/.test(who(g,'서연'));
  ok('정장을 풀어 적어도 잠옷이 남지 않음',dressed(g),who(g,'서연'));
  g=await next('서연은 두 손을 장갑에 쑤셔 넣었다.','outfit: white gloves\nchange: replace | white gloves | 두 손을 장갑에 쑤셔 넣었다');
  ok('장갑을 더해도 정장이 사라지지 않음',dressed(g)&&/white gloves/.test(who(g,'서연')),who(g,'서연'));
  g=await next('서연은 원피스로 갈아입을 계획이었다. 별이 하나둘 떴다.','outfit: red dress\nchange: replace | red dress | 원피스로 갈아입을');
  ok('갈아입을 계획은 무시',dressed(g)&&/white gloves/.test(who(g,'서연'))&&!/red dress/.test(who(g,'서연')),who(g,'서연'));
  ok('노을이 남지 않음',/night/.test(g?.scene.prompt)&&!/sunset/.test(g?.scene.prompt),g?.scene.prompt);
 }
 if(part==='story'){
  let g=await reply(`서연이 카페에 들어왔다.\n\n${plan(scene('move 카페','1girl, cafe, sunset, lamp',[['서연','outfit: white shirt, black necktie, black skirt']]))}`);
  g=await reply(`서연은 자리에 앉아 웃었다.\n\n${plan(scene('same','1girl, cafe',[['서연','outfit: blue dress']]))}`);ok('근거 없는 옷은 조용히 앞 옷으로',/black necktie/.test(who(g,'서연'))&&!/blue dress/.test(text(g)),who(g,'서연'));ok('배경이 이어짐',/sunset/.test(text(g))&&/lamp/.test(text(g)));
  ok('알림을 띄우지 않음',!/옷/.test(await p.evaluate(()=>JSON.stringify(window.toasts??[]))));
  g=await reply(`서연은 넥타이를 풀었다.\n\n${plan(scene('same','1girl, cafe',[['서연','change: remove | black necktie | 서연은 넥타이를 풀었다']]))}`);ok('넥타이만',/white shirt, black skirt/.test(who(g,'서연'))&&!/necktie/.test(text(g)),who(g,'서연'));ok('근거 줄이 그림에 안 들어감',!/remove|넥타이를/.test(JSON.stringify([g.scene.prompt,g.scene.characters])));
  g=await reply(`서연은 밖으로 나와 거리를 걸었다. 민준이 기다리고 있었다.\n\n${plan(scene('move 거리','1girl, 1boy, street',[['서연'],['민준','outfit: black coat, gray sweater','boy, waving']]))}`);ok('거리로 나가도 옷은 그대로',/white shirt, black skirt/.test(who(g,'서연'))&&!/lamp|cafe/.test(g.scene.prompt),g.scene.prompt);
  g=await reply(`민준은 자신의 코트를 서연에게 걸쳐 주었다.\n\n${plan(scene('same','1girl, 1boy, street',[['서연'],['민준','','boy, smiling']]))}`);ok('걸쳐 준 코트(AI가 안 적어도)',/black coat/.test(who(g,'서연'))&&!/coat/.test(who(g,'민준')),[who(g,'서연'),who(g,'민준')]);
  g=await reply(`그날 밤, 서연은 잠옷으로 갈아입었다.\n\n${plan(scene('later 침실','1girl, bedroom, night',[['서연','outfit: pink pajamas\nchange: replace | pink pajamas | 서연은 잠옷으로 갈아입었다']]))}`);ok('갈아입음',/pink pajamas/.test(who(g,'서연'))&&!/coat|shirt/.test(who(g,'서연')));
  g=await reply(`다음 날 아침, 서연은 학교에 갔다.\n\n${plan(scene('newday 교실','1girl, classroom, morning',[['서연']]))}`);ok('다음 날',/school uniform/.test(who(g,'서연')));
  ok('지시에 잇는 정보',/PREVIOUS_SCENE=/.test(await p.evaluate(()=>window.inject.at(-1)))&&/change:/.test(await p.evaluate(()=>window.inject.at(-1))));ok('AI 추가 요청 0',await p.evaluate(()=>window.asks.length)===0);
 }
 if(part==='manual'){
  await reply(`서연이 카페에 들어왔다.\n\n${plan(scene('move 카페','1girl, cafe, sunset',[['서연','outfit: black coat, white dress']]))}`);await p.evaluate(()=>reply('서연은 코트를 벗어 의자에 걸었다.\n\n서연이 웃었다.'));await wait(300);
  await p.evaluate(()=>{window.aiReply=JSON.stringify({scenes:[{link:'same',camera:'from side',prompt:'1girl, cafe',after:2,characters:[{name:'서연',action:'girl, smiling',outfit:'red dress',change:[{kind:'remove',tags:'black coat',quote:'서연은 코트를 벗어 의자에 걸었다'}]}]}]});});
  await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('dialog.ap2-manual footer');await p.locator('dialog.ap2-manual .ap2-segment',{hasText:'AI가 장면 쓰기'}).click();const n=st.gens.length;await p.locator('dialog.ap2-manual footer button',{hasText:'생성'}).click();for(let i=0;i<50&&st.gens.length===n;i++)await wait(100);const g=st.gens[n];
  ok('수동도 같은 계산',/white dress/.test(who(g,'서연'))&&!/coat|red dress/.test(who(g,'서연'))&&/sunset/.test(g.scene.prompt),[who(g,'서연'),g?.scene.prompt]);ok('AI 요청 1번',await p.evaluate(()=>window.asks.length)===1);
 }
 if(part==='episode'){
  await host({model:'nai-diffusion-5-full'});
  await reply(`서연이 카페에 들어왔다.\n\n${plan(scene('move 카페','1girl, cafe, sunset',[['서연','outfit: black coat, white dress']]))}`);
  await p.evaluate(()=>{const P=(b,text,ch)=>({blocks:[b],quote:'',beat:text,text:'panel '+text,characters:[{name:'서연',action:'girl, '+text,...ch}]});window.aiReply=JSON.stringify({scenes:[{link:'move 거리',prompt:'street',from:1,to:2,panels:[P(1,'walking',{}),P(2,'stopping',{outfit:'blue dress'})]},{link:'later 방',prompt:'bedroom, night',from:3,to:4,panels:[P(3,'changing',{outfit:'pink pajamas'}),P(4,'lying',{})]}]});});
  await host({automatic:'off'});await p.evaluate(()=>reply('서연은 거리를 걸었다.\n\n서연은 걸음을 멈췄다.\n\n집에 온 서연은 잠옷으로 갈아입었다.\n\n서연은 침대에 누웠다.'));await wait(300);
  const r=await p.evaluate(async()=>{const c=SillyTavern.getContext(),L=await import(X+'src/addon/scene-link.mjs'),H=await import(X+'src/addon/host.mjs'),I=await import(X+'src/injection.mjs'),core=await import(X+'plugin/core.mjs');
   const i=c.chat.length-1,m=c.chat[i],s=H.host.api.visualSettings(),cfg={...s,pageFormat:'webtoon',maxScenes:6,placement:'end',plusLink:L.episodeLink(s,c.chat,i)},E=await import(X+'src/addon/episode.mjs'),B=(await import(X+'src/context.mjs')).illustrationBlocks(m.mes),value=JSON.parse(window.aiReply),pages=I.injectedScenes(value,m.mes,cfg,{onInvalid:e=>{throw new Error(e);}});
   pages.forEach((x,k)=>{x.plusEp={id:'e',no:k+1};x.plusSpan=E.readSpan(JSON.parse(window.aiReply).scenes[k],B);});const worn=pages.map(x=>x.page.panels.map(y=>y.characters[0].prompt));
   const view={source:m.mes,draft:[],slots:[],plusEpisode:{id:'e',pages}};m.extra.autopic2={schema:1,id:'q',views:{[core.sourceKey(m.mes,m.swipe_id??0)]:view}};const none=L.linkBase(c.chat,i+1,s.library);
   const draw=k=>view.slots.push({id:'s'+k,anchor:{index:0},episode:{id:'e',no:k+1},selected:0,versions:[{id:'j'+k,url:'/user/images/a.png',plusLink:pages[k].plusLink,pageScene:pages[k]}]});draw(0);const first=L.linkBase(c.chat,i+1,s.library);view.slots.length=0;draw(1);draw(0);const both=L.linkBase(c.chat,i+1,s.library);return{worn,none:none?.place,first:[first.place,first.worn.서연?.outfit,first.seen],both:[both.place,both.worn.서연?.outfit]};});
  ok('앞 답변의 옷으로 시작, 근거 없는 새 옷은 안 받음',r.worn[0].every(x=>/black coat, white dress/.test(x)&&!/blue dress/.test(x)),r.worn[0]);ok('갈아입은 칸부터',r.worn[1].every(x=>/pink pajamas/.test(x)),r.worn[1]);ok('안 그린 콘티는 기준이 아님',/cafe/.test(r.none??''),r.none);ok('앞 장만 그렸으면 앞 장',/street/.test(r.first[0])&&/black coat/.test(r.first[1])&&r.first[2]===2,r.first);ok('늦게 그린 앞 장이 순서를 안 바꿈',/bedroom/.test(r.both[0])&&/pajamas/.test(r.both[1]),r.both);
 }
 if(part==='off'){
  await p.evaluate(()=>{SillyTavern.getContext().extensionSettings.autopic2_scene_link=false;});await reply(`서연이 앉았다.\n\n${plan(scene('same','1girl, cafe',[['서연','outfit: black coat']]))}`);const g=await reply(`서연이 웃었다.\n\n${plan(scene('same','1girl, cafe',[['서연']]))}`);ok('끄면 예전 그대로',/school uniform/.test(who(g,'서연')));ok('지시에도 없음',!/SCENE CONTINUITY/.test(await p.evaluate(()=>window.inject.at(-1))));
 }
 ok('오류 없음',!errors.length,errors.join(' / ').slice(0,300));await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,600));process.exit(1);});
