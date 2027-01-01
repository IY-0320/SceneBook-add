// 64차 코덱스 추가 검사에서 나온 것. node st-audit64.cjs [outfit|pencil|span|board] <폴더> [pc]  (가짜 AI · 가짜 NovelAI, 안라스 0)
const {open}=require('./st-lib.cjs');const part=process.argv[2]??'outfit',out=process.argv[3]??'.',pc=process.argv[4]==='pc';
let bad=0;const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'OK':'FAIL'} ${name}${more!==''?` · ${typeof more==='string'?more:JSON.stringify(more)}`:''}`);};
const LINES=['서연이 도서관 문을 열고 들어왔다.','민준이 창가에서 손을 흔들었다.','서연은 웃으며 맞은편에 앉았다.','"이 책 찾았어?" 민준이 물었다.','서연은 가방에서 낡은 책을 꺼냈다.','책갈피가 바닥으로 떨어졌다.','둘은 동시에 손을 뻗었다.','창밖으로 해가 지고 있었다.'],MES=LINES.join('\n\n');
(async()=>{
 const S=await open(pc?{w:1280,h:860,touch:false}:{w:412,h:839}),{p,st}=S,errors=[];p.on('pageerror',e=>errors.push(e.message));const wait=t=>p.waitForTimeout(t),top=()=>p.locator('dialog[open]').last(),btn=t=>top().locator('button',{hasText:t}).first(),shot=n=>p.screenshot({path:`${out}/a64-${n}${pc?'-pc':''}.png`}),asks=()=>p.evaluate(()=>window.asks.length);
 await p.evaluate(async()=>{const m=await import(X+'src/addon/host.mjs');m.host.saveSettings({...m.host.settings(),maxScenes:3,automatic:'generate',library:[{id:'a',name:'서연',appearance:'girl, black hair',outfit:'school uniform',negative:'',player:false,profiles:[]}]});});
 if(part==='outfit'){
  // 계산: 사람이 고친 글 → 다음 장면에 이어질 옷. look=외형, 첫 장면 옷은 black coat(따로 적지 않으면), 동작은 smiling
  const r=await p.evaluate(async()=>{const L=await import(X+'src/addon/scene-link.mjs'),C=await import(X+'src/context.mjs');
   const lib=[{id:'m',name:'미나',appearance:'girl, black hair',outfit:'school uniform',profiles:[{id:'p1',name:'무대',appearance:'girl, blonde wig',outfit:'red dress, tiara'}]},{id:'n',name:'하나',appearance:'girl, short hair, red ribbon',outfit:'',profiles:[]},{id:'d',name:'다나',appearance:'girl, twintails, glasses, beret',outfit:'maid, arm frobs, zorb, black skirt',profiles:[]}];
   const R=await import(X+'src/revision.mjs'),cc2=(x,action)=>C.compileCharacter({name:'미나',action:`girl, ${action}`,...x},lib),mk=(outfit,action)=>{const rd=L.linkReader({library:lib,plusLink:{base:null}}),o=rd.open({link:'new 카페'}),scene={prompt:'1girl, cafe',after:1,characters:[cc2(o.wear({name:'미나',action:`girl, ${action}`,outfit}),action)]};o.close(scene);return scene;},wornOf=scene=>L.stateOf(scene,lib)?.worn?.미나?.outfit??'(기본)';
   /* index.js가 하는 것과 같은 순서 */const fix=(first,_,scope,action,outfit)=>{const scene={...structuredClone(first),characters:[cc2({outfit},action)]};if(L.plusRedo)scene.plusLink=L.plusRedo(first.plusLink,scene);const merged=R.mergeRevision(first,scene,scope);return L.plusRevised?L.plusRevised(merged,scene,scope):merged;};
   const go=({name='미나',outfit='black coat',profileId='',action='smiling'},edit,redo=null)=>{const rd=L.linkReader({library:lib,plusLink:{base:null}}),o=rd.open({link:'new 카페'}),cc=x=>C.compileCharacter({name,action:`girl, ${action}`,...x},lib),scene={prompt:'1girl, cafe',after:1,characters:[cc(o.wear({name,action:`girl, ${action}`,...(outfit?{outfit}:{}),...(profileId?{profileId}:{})}))]};o.close(scene);
    const c=scene.characters[0];if(redo){scene.characters=[cc({outfit:redo})];if(L.plusRedo)scene.plusLink=L.plusRedo(scene.plusLink,scene);}
    const now=scene.characters[0],before=now.prompt;now.prompt=typeof edit==='function'?edit(before):before.split(edit[0]).join(edit[1]);if(now.prompt===before&&!redo&&edit[0]!==edit[1])throw new Error('안 바뀜 '+before);
    const w=L.stateOf(scene,lib)?.worn?.[name];return w?`${w.outfit??''}${w.profileId?'@'+w.profileId:''}`:'(기본)';};
   /* 칸이 있는 장면: 칸마다 같은 사람 */
   const page=(...panels)=>{const rd=L.linkReader({library:lib,plusLink:{base:null}}),o=rd.open({link:'new 카페'}),scene={prompt:'1girl, cafe',after:1,characters:[],pageFormat:'webtoon',page:{panels:panels.map(([outfit,action],i)=>({text:'t'+i,characters:[cc2(o.wear({name:'미나',action:`girl, ${action}`,outfit}),action)]}))}};o.close(scene);return scene;};
   const pages=()=>{const edit=(x,a,b)=>{for(const p of x.page.panels)for(const c of p.characters)c.prompt=c.prompt.replace(a,b);return x;},x=edit(page(['black coat','smiling'],['black coat','waving']),'black coat','blue dress'),before=wornOf(x),re=L.plusRevised(R.mergeRevision(x,{...x,characters:[],plusLink:L.plusRedo(x.plusLink,structuredClone(x))},'characters'),x,'characters');
    const two=page(['black coat','smiling'],['pink pajamas','sleeping']);two.page.panels.pop();const left=wornOf(two);edit(two,'black coat','blue dress');const wet=page(['black coat','wet clothes, crying'],['black coat','smiling']);wet.page.panels.pop();
    return[['칸마다 고친 옷','blue dress',before],["칸을 고친 뒤 '인물만' 고쳐 쓰기",'blue dress',wornOf(re)],['뒤 칸을 지우면 남은 칸의 옷','black coat',left],['뒤 칸을 지우고 남은 칸을 고침','blue dress',wornOf(two)],['뒤 칸을 지워도 동작은 안 따라감','black coat',wornOf(wet)]];};
   const t=(label,want,...a)=>{let got;try{got=go(...a);}catch(e){got='ERR '+e.message;}return[label,want,got];},B={};
   return[
    t('옷만 바꿈','blue dress',B,['black coat','blue dress']),
    t('옷과 표정을 함께','blue dress',B,['black coat, smiling','blue dress, waving']),
    t('옷을 더함','black coat, red scarf',B,['black coat','black coat, red scarf']),
    t('옷을 맨 뒤에 더함','black coat, red scarf',B,['smiling','smiling, red scarf']),
    t('옷을 더하고 표정도 바꿈','black coat, red scarf',B,['black coat, smiling','black coat, red scarf, crying, closed eyes']),
    t('표정만 바꿈','black coat',B,['smiling','waving, closed eyes, hand on own hip']),
    t('표정만 더함','black coat',B,['smiling','looking back, arms up, smiling, tears']),
    t('옷 앞에 자세','black coat',B,['black coat','leaning forward, black coat']),
    t('옷을 잡는 동작은 옷이 아님','black coat',B,['smiling','holding umbrella, adjusting hat, hands in pockets, skirt lift, smiling']),
    t('옷 둘 가운데 하나만','black coat, white boots',{outfit:'black coat, black boots'},['black boots, smiling','white boots, sitting']),
    t('옷 하나 벗음','black boots',{outfit:'black coat, black boots'},['black coat, ','']),
    t('옷 벗고 표정 바꿈','black boots',{outfit:'black coat, black boots'},['black coat, black boots, smiling','black boots, lying, on back']),
    t('낯선 옷 이름 + 표정','ao dai',B,['black coat, smiling','ao dai, waving']),
    t('낯선 옷 이름','ao dai',B,['black coat','ao dai']),
    t('옷을 지우고 동작만','(기본)',B,['black coat, smiling','waving, sitting']),
    t('옷을 지움','(기본)',B,['black coat, ','']),
    t('기본 복장으로 고침','(기본)',B,['black coat, smiling','school uniform, waving']),
    t('기본 복장에 더함','school uniform, red scarf',{outfit:''},['school uniform','school uniform, red scarf']),
    t('기본 복장 · 표정만','(기본)',{outfit:''},['smiling','waving']),
    t('머리 모양 묶음','black coat, ponytail',B,['black coat','black coat, ponytail']),
    t('머리 색 · 눈은 옷이 아님','black coat',B,['black hair','blue hair, green eyes, freckles']),
    t('머리 길이 고치고 옷도','blue dress',B,['black hair, black coat, smiling','short hair, blue dress, waving']),
    t('문장으로 쓴 옷','wearing a blue dress',B,['black coat, smiling','wearing a blue dress, she waves']),
    t('한 태그에 옷과 동작','blue dress',B,['black coat, smiling','blue dress and waving']),
    t('무게 · 밑줄','{blue_dress}, 1.2::red scarf::',B,['black coat, smiling','{blue_dress}, 1.2::red scarf::, waving']),
    t('결혼식 옷','wedding dress, running shoes',B,['black coat, smiling','wedding dress, running shoes, running']),
    t('대사 속 옷은 옷이 아님','black coat',B,['smiling','smiling, speech bubble, Text: nice dress, red scarf']),
    t('외형의 리본 색만 바꿈','(기본)',{name:'하나',outfit:''},['red ribbon','blue ribbon']),
    t('복장 없는 인물에 옷을 더함','white shirt',{name:'하나',outfit:''},['smiling','white shirt, waving']),
    t('다른 외형은 그대로','red dress@p1',{outfit:'',profileId:'p1'},[', tiara','']),
    t('다른 외형 + 표정만','@p1',{outfit:'',profileId:'p1'},['smiling','waving']),
    t('다른 외형에 더함','red dress, tiara, white gloves@p1',{outfit:'',profileId:'p1'},['tiara','tiara, white gloves']),
    ...['spring dress','shimmering dress','figure-hugging dress','sling bikini','shooting jacket','reading glasses, white shirt','white tank top, denim shorts, leg warmers','arm warmers, white shirt','white shirt, ring','g-string','black bodystocking','one-shoulder top, jeans','wrist cuffs, maid','v-neck, tunic','off-shoulder sweater and leg warmers','jacket on shoulders, jeans','dress with matching gloves','long flowing skirt, black running shoes'].map(x=>t('옷: '+x,x,B,['black coat',x])),
    ...['fedora','handbag','fishnets','sweatpants','wetsuit','pinafore','thong','rash guard','kilt','earring','ring','leg warmers','sunglasses'].map(x=>t('더함: '+x,'black coat, '+x,B,['black coat','black coat, '+x])),
    ...['hat in hand','shoes in hand','jacket over arm','scarf fluttering','dress billowing','skirt blown by wind','watches the sunset','she looks down at her ring','she hides her face with her sleeves','she grips the hem of her dress','panties aside','bow to viewer','looking at watch','scarf fluttering in the wind','adjusting glasses','tying her shoes'].map(x=>t('동작: '+x,'black coat',B,['smiling',x])),
    ...[['black coat','white dress reaching her knees, white gloves','white dress, white gloves'],['black coat','red dress fluttering in the wind, brown boots','red dress, brown boots']].map(([a,b,want])=>t('바꾼 옷: '+b,want,B,[a,b])),
    t('치마에 움직임을 덧붙임','white shirt, black skirt',{outfit:'white shirt, black skirt'},['black skirt','black skirt blowing in the wind']),
    ...pages(),
    t('서 있는 자세와 옷','blue dress',B,['black coat, smiling','standing in a blue dress, waving']),t('날리는 옷만 적음','red dress',B,['black coat, smiling','red dress fluttering in the wind, waving']),
    t('몸매는 옷이 아님','blue dress',B,['black coat','thick thighs, cleavage, blue dress']),t('머리 자른 것도','pinafore',B,['black hair, black coat','bob cut, pinafore']),
    t('외형의 머리 묶음만 바꿈','(기본)',{name:'다나',outfit:''},['twintails','ponytail']),t('외형의 안경만 바꿈','(기본)',{name:'다나',outfit:''},['glasses','sunglasses']),t('외형의 모자를 다른 모자로','(기본)',{name:'다나',outfit:''},['beret','cap']),
    t('기본 복장을 그대로 다시 적음','(기본)',{name:'다나'},['black coat','maid, arm frobs, zorb, black skirt']),
    ...['characters','all'].flatMap(scope=>[['hat in hand, looking down','black coat'],['jacket over arm','black coat'],['red scarf, smiling','black coat']].map(([action,want])=>{const first=mk('black coat','smiling'),next=R.mergeRevision(first,{...first,characters:[cc2({outfit:'black coat'},action)],plusLink:undefined},scope);return[`AI가 동작만 고쳐 씀(${scope}) ${action}`,want,wornOf(fix(first,next,scope,action,'black coat'))];})),
    ...['characters','all'].map(scope=>{const first=mk('black coat','smiling'),next=R.mergeRevision(first,{...first,characters:[cc2({outfit:'pink pajamas'},'smiling')],plusLink:undefined},scope);return[`AI가 옷을 고쳐 씀(${scope})`,'pink pajamas',wornOf(fix(first,next,scope,'smiling','pink pajamas'))];}),
    t('AI가 고쳐 쓴 옷','pajamas, slippers',B,x=>x,'pajamas, slippers'),
    t('AI가 고쳐 쓴 뒤 사람이 더함','pajamas, red scarf',B,['pajamas, smiling','pajamas, red scarf, waving'],'pajamas'),
    t('AI가 고쳐 쓴 뒤 사람이 바꿈','blue dress',B,['pajamas, smiling','blue dress, waving'],'pajamas'),
   ];});
  for(const [label,want,got]of r)ok(label,want===got,want===got?got:{want,got});
 }
 if(part==='pencil'){
  // 실제 연필 창에서 고쳐 다시 그린 뒤 다음 답변으로
  const plan=(link,outfit='')=>`<!--scenebook\nscene\nlink: ${link}\ncamera: from side, upper body\nprompt: 1girl, cafe, rain\nchar: 서연\n${outfit?`outfit: ${outfit}\n`:''}action: girl, smiling\npos: 0.5, 0.5\n-->`,text=g=>g?.scene?.characters?.[0]?.prompt??'';
  const run=async(from,to)=>{await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());return put('첫 글이다.',[]);});let n=st.gens.length;await p.evaluate(m=>reply(m),`카페에 들어왔다.\n\n${plan('new 카페','black coat')}`);for(let i=0;i<15&&st.gens.length===n;i++)await wait(300);await wait(900);
   await p.evaluate(()=>{document.querySelector('#toast-container')?.remove();const m=[...document.querySelectorAll('#chat .mes')].at(-1);[...m.querySelectorAll('figure button')].find(b=>/수정|고치기/.test((b.title??'')+(b.getAttribute('aria-label')??''))).click();});await p.waitForSelector('dialog.ap2-quick-edit[open]');await wait(300);
   await p.evaluate(()=>document.querySelectorAll('dialog.ap2-quick-edit[open] details').forEach(d=>{d.open=true;}));const areas=p.locator('dialog.ap2-quick-edit[open] textarea'),all=await areas.evaluateAll(a=>a.map(x=>x.value)),at=all.findIndex(x=>x.includes(from));if(at<0)throw new Error('칸 없음 '+JSON.stringify(all));await areas.nth(at).fill(all[at].replace(from,to));await shot('pencil');
   n=st.gens.length;await p.locator('dialog.ap2-quick-edit[open] footer button').last().click();for(let i=0;i<15&&st.gens.length===n;i++)await wait(300);await wait(900);const edited=text(st.gens.at(-1));
   n=st.gens.length;await p.evaluate(m=>reply(m),`창밖을 보았다.\n\n${plan('same')}`);for(let i=0;i<15&&st.gens.length===n;i++)await wait(300);await wait(500);return{edited,next:text(st.gens.at(-1)),one:st.gens.length===n+1};};
  const a=await asks();let r=await run('black coat, smiling','blue dress, waving');ok('옷과 동작을 함께 고침 → 다음 장면도 새 옷',/blue dress, waving/.test(r.edited)&&/blue dress/.test(r.next)&&!/school uniform|waving|black coat/.test(r.next)&&r.one,r);
  r=await run('black coat','black coat, red scarf');ok('더한 목도리 → 다음 장면에도',/black coat, red scarf/.test(r.next)&&r.one,r);r=await run('black coat','blue dress');ok('옷만 고침',/blue dress, smiling/.test(r.next),r);r=await run('smiling','crying, closed eyes');ok('표정만 고치면 옷 그대로, 표정은 안 따라감',/black coat, smiling/.test(r.next)&&!/crying|closed eyes/.test(r.next),r);r=await run('black coat','school uniform');ok('기본 복장으로 되돌림',/school uniform/.test(r.next)&&!/black coat/.test(r.next),r);
  ok('AI를 따로 부르지 않음',await asks()===a,await asks()-a);
  // 연필의 'AI로 고쳐 쓰기' 뒤에 사람이 또 고침
  const redo=async(outfit,action,from='',to='')=>{await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());return put('첫 글이다.',[]);});let n=st.gens.length;await p.evaluate(m=>reply(m),`카페에 들어왔다.\n\n${plan('new 카페','black coat')}`);for(let i=0;i<15&&st.gens.length===n;i++)await wait(300);await wait(900);
   await p.evaluate(x=>{window.aiReply=x;document.querySelector('#toast-container')?.remove();const m=[...document.querySelectorAll('#chat .mes')].at(-1);[...m.querySelectorAll('figure button')].find(b=>/수정|고치기/.test((b.title??'')+(b.getAttribute('aria-label')??''))).click();},JSON.stringify({scenes:[{camera:'from side',prompt:'1girl, cafe',after:1,characters:[{name:'서연',outfit,action:`girl, ${action}`,x:.5,y:.5}]}]}));await p.waitForSelector('dialog.ap2-quick-edit[open]');await wait(300);
   await p.evaluate(()=>document.querySelectorAll('dialog.ap2-quick-edit[open] details').forEach(d=>{d.open=true;}));const d=p.locator('dialog.ap2-quick-edit[open]'),box=d.locator('textarea[placeholder]').first(),q=await asks();await box.fill('고쳐 줘');await d.locator('button',{hasText:/고쳐 쓰기|다시 쓰기/}).first().click();await wait(1500);if(await asks()!==q+1)throw new Error('AI 고쳐 쓰기를 못 누름');
   if(from){const areas=d.locator('textarea'),all=await areas.evaluateAll(a=>a.map(x=>x.value)),at=all.findIndex(x=>x.includes(from));if(at<0)throw new Error('고쳐 쓴 글이 창에 없음 '+JSON.stringify(all));await areas.nth(at).fill(all[at].replace(from,to));}
   n=st.gens.length;await d.locator('footer button').last().click();for(let i=0;i<15&&st.gens.length===n;i++)await wait(300);await wait(900);n=st.gens.length;await p.evaluate(m=>reply(m),`창밖을 보았다.\n\n${plan('same')}`);for(let i=0;i<15&&st.gens.length===n;i++)await wait(300);await wait(500);return text(st.gens.at(-1));};
  let x=await redo('pink pajamas','sitting','pink pajamas','blue dress');ok('AI로 고쳐 쓴 뒤 사람이 옷을 바꿈',/blue dress/.test(x)&&!/pajamas|school uniform|sitting/.test(x),x);x=await redo('black coat','wet clothes, crying');ok('AI가 동작만 고쳐 쓰면 옷은 그대로',/black coat, smiling/.test(x)&&!/wet clothes/.test(x),x);
 }
 if(part==='span'){
  // 계산: AI가 장의 범위만 적었을 때
  const r=await p.evaluate(async()=>{const E=await import(X+'src/addon/episode.mjs'),blocks=Array.from({length:8},(_,i)=>({index:i+1,content:'문단'+(i+1)})),raw=(from,to,n,f=()=>({}))=>({from,to,panels:Array.from({length:n},(_,i)=>({text:`칸${from}-${i+1}`,...f(i)}))});
   const plan=(...raws)=>({id:'e',pages:raws.map((x,i)=>({prompt:'library',negative:'',plusEp:{id:'e',no:i+1},page:{panels:x.panels.slice(0,6).map(y=>({text:y.text,characters:[]}))},plusSpan:E.readSpan(x,blocks)}))});
   const say=q=>{const c=E.checkEpisode(q,blocks);return{all:c.covered,missing:c.missing,unsure:c.unsure??[],order:c.notes.filter(x=>/앞 장보다/.test(x)).length,spans:q.pages.map(x=>E.spanText(E.spanOf(x),x))};},three=()=>plan(raw(1,3,3),raw(4,6,3),raw(7,8,2)),act=f=>{const q=three();f(q);return say(q);};
   const four=()=>plan(raw(1,4,4),raw(5,8,2)),known=()=>plan(raw(1,3,3,i=>({blocks:[i+1]})),raw(4,8,2,i=>({blocks:i?[6,7,8]:[4,5]})));
   const out={base:act(()=>{}),last:act(q=>E.dropPanel(q.pages[0],2)),first:act(q=>E.dropPanel(q.pages[0],0)),middle:act(q=>E.dropPanel(q.pages[0],1)),move:act(q=>E.movePanel(q,0,1)),moveBack:act(q=>E.movePanel(q,1,-1)),moveDrop:act(q=>{E.movePanel(q,0,1);E.dropPanel(q.pages[1],0);})};
   let q=four();E.splitPage(q,0);out.split=say(q);E.dropPanel(q.pages[1],1);out.splitDrop=say(q);q=four();E.splitPage(q,0);E.joinPage(q,1);out.splitJoin=say(q);q=plan(raw(1,4,2),raw(5,8,2));E.joinPage(q,1);out.join=say(q);E.dropPanel(q.pages[0],3);out.joinDrop=say(q);
   q=known();E.dropPanel(q.pages[0],2);out.known=say(q);q=known();E.movePanel(q,0,1);out.knownMove=say(q);q=plan(raw(1,1,2),raw(2,8,1));E.dropPanel(q.pages[0],0);out.one=say(q);q=plan(raw(1,4,8),raw(5,8,2));out.cut=say(q);
   q=three();const after=[{index:1,content:'새'},...blocks.map(b=>({index:b.index+1,content:b.content}))];E.moveEpisode(q,blocks,after);const c=E.checkEpisode(q,after);out.shift={all:c.covered,missing:c.missing};E.dropPanel(q.pages[0],0);const d=E.checkEpisode(q,after);out.shiftDrop={missing:d.missing,unsure:d.unsure??[]};
   q=four();E.splitPage(q,0);E.insertPages(q,plan(raw(4,4,2)).pages);out.insert=q.pages.map(x=>x.page.panels[0].text);out.saved=say(JSON.parse(JSON.stringify(four())));
   const mv=(words,to)=>{const was=words.map((content,i)=>({index:i+1,content})),now=to.map((content,i)=>({index:i+1,content})),x=plan(raw(1,3,3),raw(4,5,2),raw(6,8,3));E.moveEpisode(x,was,now);const a=E.checkEpisode(x,now),spans=x.pages.map(y=>E.spanText(E.spanOf(y),y));E.dropPanel(x.pages[1],0);const b=E.checkEpisode(x,now);return{spans:spans.join(),order:a.notes.filter(n=>/앞 장보다/.test(n)).length,missing:a.missing,all:a.covered,drop:b.unsure.join()};},D=['가','……','다','라','마','바','……','아'];
   out.dup2=mv(D,D.filter((_,i)=>i!==1));out.dup7=mv(D,D.filter((_,i)=>i!==6));const E2=['가','나','다','라','마','바','사','아'];out.mid=mv(E2,['가','나','새로 끼운 문단','다','라','마','바','사','아']);out.same=mv(E2,E2.map((x,i)=>i===1?'고친 나':x));
   /* 같은 글이 두 번 · 넣고 빼기가 함께 */
   const F=(dup,ranges,change)=>{const words=Array.from({length:8},(_,i)=>dup.includes(i+1)?'「……」':'글'+(i+1)),next=change([...words]),was=words.map((content,i)=>({index:i+1,content})),now=next.map((content,i)=>({index:i+1,content})),x=plan(...ranges.map(([a,b])=>raw(a,b,Math.min(4,b-a+1))));E.moveEpisode(x,was,now);const c=E.checkEpisode(x,now);return[x.pages.map(y=>E.spanText(E.spanOf(y),y).replace('문단','')).join(),x.pages.map(y=>E.placeOf(y)).join(),c.missing.join()+(c.unsure.length?'?':''),c.notes.filter(n=>/앞 장보다/.test(n)).length].join('/');};
   out.twins=[F([],[[1,4],[5,8]],w=>{w.splice(6,1);w.splice(2,0,'새 글');return w;}),F([4,7],[[1,2],[3,5],[6,8]],w=>w.slice(2)),F([2,5],[[1,3],[4,6],[7,8]],w=>['새1','새2',...w]),F([2,5],[[1,3],[4,5],[6,8]],w=>{w.splice(4,1);return w;}),F([2,7],[[1,3],[4,6],[7,8]],w=>{w[1]='고침';return[...w,'덧1','덧2','덧3'];})];
   {const x=plan(raw(1,3,3),raw(4,6,3),raw(7,8,2));E.movePanel(x,0,1);out.before=E.pageBefore(x,2)===x.pages[0];}
   const old=()=>{const x=plan(raw(1,4,4),raw(5,6,2),raw(7,8,2));for(const y of x.pages){const l=y.plusSpan.panels,[a,b]=l[0].range;l.forEach(z=>{delete z.part;delete z.range;});l[0].blocks=[a];l.at(-1).blocks=[b];l[0].range=[a,b];}return x;};q=old();out.old=say(q);E.settleSpans(q);out.oldOk=say(q);E.dropPanel(q.pages[0],3);out.oldDrop=say(q);return out;});
  const is=(x,all,missing,unsure)=>x.all===all&&x.missing.join()===missing&&x.unsure.join()===unsure;
  ok('안 고쳤으면 8문단 모두',is(r.base,8,'','')&&r.base.spans.join()==='1~3문단,4~6문단,7~8문단',r.base);for(const [k,label]of[['last','마지막'],['first','첫'],['middle','가운데']])ok(`${label} 칸을 지우면 확인 필요`,is(r[k],5,'','1,2,3'),r[k]);
  ok('칸을 옮기기만 하면 모두 반영',is(r.move,8,'','')&&is(r.moveBack,8,'',''),[r.move,r.moveBack]);ok('옮긴 칸은 어느 문단인지 단정하지 않음',/중 일부/.test(r.move.spans[0]),r.move.spans);ok('옮긴 칸을 지우면 확인 필요',is(r.moveDrop,5,'','1,2,3'),r.moveDrop);
  ok('장 나누기: 모두 반영, 순서 경고 없음',is(r.split,8,'','')&&!r.split.order&&r.split.spans.slice(0,2).every(x=>/중 일부/.test(x)),r.split);ok('나눈 장의 칸을 지우면 확인 필요',is(r.splitDrop,4,'','1,2,3,4'),r.splitDrop);ok('나눴다 합치면 원래대로',is(r.splitJoin,8,'','')&&r.splitJoin.spans[0]==='1~4문단',r.splitJoin);
  ok('장 합치기',is(r.join,8,'',''),r.join);ok('합친 장의 칸을 지우면 그 범위만 확인 필요',is(r.joinDrop,4,'','5,6,7,8'),r.joinDrop);ok('칸마다 번호가 있으면 전처럼',is(r.known,7,'3','')&&is(r.knownMove,8,'','')&&r.knownMove.spans.join()==='1~2문단,3~8문단',[r.known,r.knownMove]);
  ok('한 문단짜리 장 · 한 칸짜리 장은 확실함',is(r.one,8,'',''),r.one);ok('칸이 너무 많아 잘린 장도 확인 필요',is(r.cut,4,'','1,2,3,4'),r.cut);ok('답변을 고쳐 문단이 밀려도',r.shift.all===8&&r.shift.missing.join()==='1'&&r.shiftDrop.unsure.join()==='2,3,4',[r.shift,r.shiftDrop]);ok('나눈 장 사이에 넣는 자리',r.insert.join()==='칸1-1,칸1-3,칸4-1,칸5-1',r.insert);ok('같은 글이 먼 곳에 또 있어도 범위가 안 늘어남',r.dup2.spans==='1~2문단,3~4문단,5~7문단'&&r.dup7.spans==='1~3문단,4~5문단,6~7문단'&&!r.dup2.order&&!r.dup7.order&&r.dup2.drop==='3,4',[r.dup2,r.dup7]);ok('사이에 새로 쓴 문단은 빠진 문단',r.mid.missing.join()==='3'&&r.mid.all===8&&r.same.all===8&&!r.same.missing.length,[r.mid,r.same]);ok('예전 콘티: 확인 전에는 모름, 확인 뒤 지우면 다시 모름',r.old.unsure.join()==='2,3'&&r.old.spans.join()==='1~4문단,5~6문단,7~8문단'&&r.oldOk.all===8&&r.oldDrop.unsure.join()==='1,2,3,4',[r.old,r.oldOk,r.oldDrop]);ok('넣고 빼기 · 되풀이되는 글',r.twins[0]==='1~5,6~8/5,8/3/0'&&/^[^,]*,1~3,4~6\/[^,]*,3,6\/\/0$/.test(r.twins[1])&&r.twins[2]==='3~5,6~8,9~10/5,8,10/1,2/0'&&r.twins[3]==='1~3,4,5~7/3,4,7//0'&&/^1~3,4~6,7~8\/3,6,8\//.test(r.twins[4])&&/\/0$/.test(r.twins[4]),r.twins);ok('빠진 문단만 더할 때 앞 장은 넣을 자리의 앞 장',r.before);ok('저장했다 열어도',is(r.saved,8,'',''),r.saved);
 }
 if(part==='board'){
  // 실제 콘티 창: 8문단 3장 8칸, 칸마다 번호 없이 장의 from · to만
  const reply=JSON.stringify({scenes:[[1,3,3],[4,6,3],[7,8,2]].map(([from,to,n])=>({prompt:'library, sunset',after:1,from,to,characters:[],panels:Array.from({length:n},(_,i)=>({text:`medium shot, moment ${from}-${i+1}`,height:'medium',characters:[{name:'서연',outfit:'school uniform',action:'girl, smiling',x:.5,y:.5}]}))}))});
  await p.evaluate(x=>{window.aiReply=x;},reply);await p.evaluate(m=>put(m,[]),MES);await wait(300);
  const openIt=async()=>{await p.evaluate(()=>{document.querySelector('#toast-container')?.remove();document.querySelectorAll('#ap2-wand .list-group-item')[1].click();});await p.waitForSelector('dialog.ap2-manual footer');await wait(300);await p.locator('dialog.ap2-manual button',{hasText:'답변 전체 그리기'}).first().click();await wait(600);},page=i=>p.locator('.ap2-plus-ep-page').nth(i),body=async()=>(await top().innerText()).replace(/\s+/g,' ');
  await openIt();await btn('AI로 컷 나누기').click();await wait(1500);let t=await body();ok('처음에는 8문단 모두',/8문단 중 8문단 반영/.test(t)&&!/확인이 필요/.test(t),t.slice(0,200));
  await page(0).locator('summary').first().click();await wait(200);ok('칸 머리에 어느 범위의 칸인지',/1~3문단 중 일부/.test(await page(0).innerText()));await page(0).locator('button',{hasText:'칸 삭제'}).last().click();await wait(300);await btn(/^삭제$/).click();await wait(400);t=await body();
  ok('지우면 8문단이라고 하지 않고 확인 안내',!/8문단 중 8문단/.test(t)&&/8문단 중 5문단 반영/.test(t)&&/1~3문단/.test(t)&&/확인이 필요/.test(t),t.slice(0,420));await shot('board');
  await btn('초안 저장').click();await wait(600);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await openIt();ok('다시 열어도 안내가 남음',/확인이 필요/.test(await body()));const was=await asks();await btn('확인했어요').click();await wait(300);t=await body();ok('원문과 견줘 보고 확인하면 안내가 사라짐',/8문단 중 8문단 반영/.test(t)&&!/확인이 필요/.test(t)&&await asks()===was,t.slice(0,200));
  await page(0).evaluate(x=>{if(!x.open)x.querySelector('summary').click();});await wait(200);await page(0).locator('button',{hasText:'칸 삭제'}).last().click();await wait(300);await btn(/^삭제$/).click();await wait(400);ok('확인한 뒤 또 지우면 다시 안내',/확인이 필요/.test(await body()));ok('그림 요청 0 · AI 요청 1',st.gens.length===0&&await asks()===1,[st.gens.length,await asks()]);
 }
 ok('오류 없음',!errors.length,errors.join(' / ').slice(0,300));await S.close();console.log(bad?`실패 ${bad}`:'모두 통과');process.exit(bad?1:0);
})().catch(e=>{console.log('ERR',e.message.slice(0,600));process.exit(1);});
