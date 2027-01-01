// 65차: 실제 실리에서 빠진 대사 채우기 · 칸 되살리기. node st-talk-panels.cjs [auto|separate|episode] <폴더> [pc]  (가짜 AI · 가짜 그림, 안라스 0)
const {open}=require('./st-lib.cjs');const part=process.argv[2]??'auto',out=process.argv[3]??'.',pc=process.argv[4]==='pc';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''?` · ${typeof more==='string'?more:JSON.stringify(more)}`:''}`);};
(async()=>{
 const S=await open(pc?{w:1280,h:860,touch:false}:{}),{p,st}=S,errors=[];p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t);
 const host=x=>p.evaluate(async x=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),...x});},x),asks=()=>p.evaluate(()=>window.asks?.length??0),auto=()=>p.evaluate(()=>Object.values(SillyTavern.getContext().chat.at(-1).extra.autopic2?.views??{}).at(-1)?.automatic);
 await host({model:'nai-diffusion-5-full',maxScenes:3,automatic:'generate',pageFormat:'comic',speechBubbles:true,library:[{id:'a',name:'서연',appearance:'girl, black hair',outfit:'school uniform',negative:'',player:false,profiles:[]},{id:'b',name:'민준',appearance:'boy, brown hair',outfit:'white shirt',negative:'',player:false,profiles:[]}]});
 const src='서연이 웃었다. "응, 여기 있어."\n\n"이 책 찾았어?" 민준이 물었다.',who='char: 서연\naction: girl, smiling\npos: 0.3, 0.5\nchar: 민준\naction: boy, standing\npos: 0.7, 0.5\n';
 // 이전 그림의 말풍선 작업이 끝나야 다음 요청을 보냅니다. 요청이 오거나 해당 답변이 실패할 때까지 기다립니다.
 const reply=async(plan,mes=src)=>{const n=st.gens.length;await p.evaluate(m=>reply(m),`${mes}${plan?`\n\n<!--scenebook\n${plan}-->`:''}`);
  for(let i=0;i<120&&st.gens.length===n;i++){if((await auto())?.status==='failed')break;await wait(100);}
  await wait(500);return st.gens.slice(n);};
 const said=g=>(g?.scene.characters??[]).map(c=>c.prompt.match(/speech bubble, Text: (.*)$/)?.[1]).filter(Boolean);
 await p.evaluate(()=>put('첫 글이다.',[]));await wait(300);
 if(part==='auto'){
  let g=await reply(`scene\nlink: move 카페\nprompt: cafe\npanel: medium shot\n${who}panel: close-up\n${who}`);ok('대사가 빠졌으면 원문 대사를 채워 바로 그림',g.length===1&&said(g[0]).join('|')==='응, 여기 있어.|이 책 찾았어?',said(g[0]));ok('멈추거나 묻지 않음',!/대사/.test(await p.evaluate(()=>JSON.stringify(window.toasts??[])))&&await asks()===0);ok('말풍선을 막는 태그 없음',!/speech bubble|no text|(?:^|, )text(?:,|$)/.test(g[0]?.scene.negative??''),g[0]?.scene.negative);
  g=await reply(`scene\nlink: same\nprompt: cafe\npanel: medium shot\nchar: 서연\naction: girl, smiling\nline: 응!\npanel: close-up\n${who}`);ok('AI가 넣은 대사는 그대로',said(g[0]).join()==='응!',said(g[0]));
  g=await reply(`scene\nlink: same\nprompt: cafe\n${who}scene\nlink: same\nprompt: cafe, window\n${who}`);ok('칸 없이 온 장면 둘을 만화 한 장으로',g.length===1&&/two-panel full color comic page/.test(g[0].scene.prompt),g.map(x=>x.scene.prompt.slice(0,80)));
  g=await reply(`scene\nlink: same\nprompt: cafe\n${who}`);const a=await auto();ok('되살릴 수 없으면 삽화로 안 그림(안라스 0)',g.length===0&&a?.status==='failed'&&/칸이 없어/.test(a.error),[g.length,a]);ok('AI에 다시 묻지 않음',await asks()===0);
  await host({pageFormat:'single'});g=await reply(`scene\nlink: same\nprompt: cafe\n${who}`);ok('삽화 설정은 그대로 그림',g.length===1&&!said(g[0]).length&&!/panel/.test(g[0].scene.prompt));
 }
 if(part==='separate'){
  await host({planSource:'separate',pageFormat:'webtoon'});await p.evaluate(()=>{window.aiReply=JSON.stringify({scenes:[{prompt:'cafe',after:1,characters:[{name:'서연',action:'girl, smiling'}]}]});});let g=await reply('');await wait(600);ok('따로 분석도 칸이 없으면 삽화로 안 그림',g.length===0&&await asks()===1,[g.length,await asks(),await auto()]);
  await p.evaluate(()=>{const c=[{name:'서연',action:'girl, smiling',x:.3,y:.5},{name:'민준',action:'boy',x:.7,y:.5}];window.aiReply=JSON.stringify({scenes:[{prompt:'cafe',after:1,panels:[{text:'medium shot',characters:c},{text:'close-up',characters:c}]}]});});g=await reply('',src+'\n\n둘은 웃었다.');await wait(600);ok('따로 분석도 대사를 채움',g.length===1&&said(g[0]).length===2&&await asks()===2,[said(g[0]),await asks()]);
 }
 if(part==='episode'){
  await host({automatic:'off'});await p.evaluate(()=>{const c=[{name:'서연',action:'girl, smiling',x:.3,y:.5}];const P=b=>({text:'medium shot '+b,blocks:[b],quote:'',beat:'칸 '+b,characters:c});window.aiReply=JSON.stringify({scenes:[{prompt:'cafe',from:1,to:2,panels:[P(1),P(2)]},{prompt:'street',from:3,to:4,panels:[P(3),P(4)]}]});});
  await p.evaluate(()=>reply('서연이 웃었다. "응, 여기 있어."\n\n비가 왔다.\n\n"이 책 찾았어?" 민준이 물었다.\n\n서연은 걸었다.'));await wait(400);
  await p.evaluate(()=>document.querySelectorAll('#ap2-wand .list-group-item')[1].click());await p.waitForSelector('dialog.ap2-manual footer');await p.locator('dialog.ap2-manual button',{hasText:'답변 전체'}).first().click();await p.waitForTimeout(400);await p.locator('dialog button',{hasText:'AI로 컷 나누기'}).click();await p.waitForSelector('dialog.ap2-plus-episode');await wait(400);
  const t=await p.locator('dialog.ap2-plus-episode').innerText();ok('콘티에 대사 한 줄만',/말풍선 대사 1개\(원문 대사 약 2개\)\. 2장은/.test(t),t.match(/말풍선 대사[^\n]*/)?.[0]);ok('생성을 막지 않음',await p.locator('dialog.ap2-plus-episode footer button',{hasText:'2장 생성'}).isEnabled());ok('AI 1번',await asks()===1);
  await p.locator('dialog.ap2-plus-episode').screenshot({path:`${out}/talk-episode${pc?'-pc':''}.png`});
  const n=st.gens.length;await p.locator('dialog.ap2-plus-episode footer button',{hasText:'2장 생성'}).click();for(let i=0;i<60&&st.gens.length<n+2;i++)await wait(100);ok('채운 대사가 그림에',said(st.gens[n]).join()==='응, 여기 있어.'&&!said(st.gens[n+1]).length,st.gens.slice(n).map(said));
 }
 ok('오류 없음',!errors.length,errors.join(' / ').slice(0,300));await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,600));process.exit(1);});
