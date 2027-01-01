// 65차: 장면 이어 가기 계산(옷 · 배경 · 여러 명 · 기준 그림). node notes/test-kit/unit-link.mjs [--ja] [-v]   (AI · 안라스 없음)
globalThis.document??={addEventListener(){},createElement:()=>({style:{},classList:{add(){}},append(){},setAttribute(){},dataset:{}}),head:{append(){}},querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null,hidden:false,visibilityState:'visible'};globalThis.window??=globalThis;
const X={autopic2_scene_link:true};globalThis.SillyTavern={getContext:()=>({extensionSettings:X,name1:'나리',chat:[]})};
const L=await import('../../src/addon/scene-link.mjs'),I=await import('../../src/injection.mjs'),C=await import('../../src/context.mjs'),K=await import('../../plugin/core.mjs'),T=await import('../../src/plan-text.mjs');
let bad=0,n=0;const v=process.argv.includes('-v'),ok=(name,pass,more='')=>{n++;if(!pass)bad++;if(!pass||v)console.log(pass?'ok  ':'FAIL',name,more===''?'':typeof more==='string'?more:JSON.stringify(more));};
const LIB=[{id:'a',name:'서연',appearance:'girl, black hair',outfit:'school uniform',profiles:[{id:'p1',name:'무대',outfit:'red stage dress',appearance:''}]},{id:'b',name:'민준',appearance:'boy, brown hair, glasses',outfit:'white shirt, jeans',profiles:[]},{id:'c',name:'유진',appearance:'girl, silver hair',outfit:'',profiles:[]}];
// 채팅 하나를 흉내냄. reply(글, 지시) → 읽은 장면들, 그 장면들을 그린 것으로 적어 둠(draw:false면 안 그림)
function room(o={}){
    const chat=[],config={model:'nai-diffusion-4-5-full',maxScenes:8,placement:'inline',playerMode:'auto',library:LIB,pageFormat:'single',...(o.pageFormat?{model:'nai-diffusion-5-full'}:{}),...o};
    return{chat,config,me(t){chat.push({is_user:true,name:'나리',mes:t,extra:{}});},
        reply(mes,plan='',{draw=true,name='서연'}={}){
            const m={is_user:false,name,mes,swipe_id:0,extra:{}};chat.push(m);if(!plan)return[];
            const index=chat.length-1,cfg=L.plusLinked(config,chat,index),scenes=I.injectedScenes(typeof plan==='string'?T.parsePlanText(plan).value:plan,mes,cfg,{onInvalid:e=>console.log('  읽기 오류',e)});
            const view={source:mes,draft:scenes,slots:[]};m.extra.autopic2={views:{[K.sourceKey(mes,0)]:view}};
            scenes.forEach((s,i)=>{if(draw===true||Array.isArray(draw)&&draw.includes(i))this.draw(view,s);});m.view=view;rebaseSame(this,mes,plan);if(process.env.DBG)console.log(mes.slice(0,30),JSON.stringify(scenes.at(-1)?.plusLink?.worn));return scenes;
        },
        draw(view,s,o={}){const slot={id:crypto.randomUUID(),anchor:{index:s.after??0},versions:[{id:crypto.randomUUID(),url:'/user/images/x.png',plusLink:structuredClone(s.plusLink),plainScene:structuredClone({...s,plusLink:undefined}),...(s.page?{pageScene:structuredClone({...s,plusLink:undefined})}:{}),...o.job}],selected:0,...o.slot};view.slots.push(slot);return slot;},
        rule(f='text'){return L.linkRule(L.plusLinked(config,chat,chat.length),f);},base(){return L.linkBase(chat,chat.length,LIB);}};
}
// 65차 후속: 모든 답변에서, 기준을 직접 정한 뒤 '저장된 장면을 맞춘 것'과 '같은 지시를 새 기준에서 처음부터 읽은 것'의 옷이 같은지
const R=await import('../../src/addon/link-rebase.mjs'),BASES=[['red hoodie, black skirt','black suit, blue necktie'],['white shirt, gray cardigan, black coat, white gloves, red scarf','black jacket, white shirt, jeans, glasses'],null];let same=0;const differ=[];
function rebaseSame(r,mes,plan){
    const at=r.chat.length-1,own=structuredClone(r.chat[at].view.draft),people=[...new Set(own.flatMap(s=>L.castOf(s).map(c=>c.name)).concat(own.flatMap(s=>s.plusLink?.known??[])))];if(!own.some(s=>s.plusLink))return;
    if(process.env.LEGACY)for(const s of own){if(s.plusLink)for(const k of ['raw','from'])delete s.plusLink[k];for(const c of L.castOf(s))delete c.plusLook?.ask;}
    for(const [k,pair] of BASES.entries()){
        const chat=structuredClone(r.chat);chat[at].extra.autopic2.plusBase={id:'same'+k,...(pair?{state:{label:'기준',place:'park, bench',people,worn:Object.fromEntries(people.map((name,i)=>[name,{outfit:pair[i%2],...(LIB.some(x=>x.name===name)?{}:{look:L.castOf(own[0]).find(c=>c.name===name)?.plusLook?.look??''})}]))}}:{off:true})};
        const cfg=L.plusLinked(r.config,chat,at);let fresh;try{fresh=I.injectedScenes(typeof plan==='string'?T.parsePlanText(plan).value:structuredClone(plan),mes,cfg,{onInvalid(){}});}catch{continue;}
        const made=R.plusRebase(own,cfg.plusLink,r.config.library,{chat,index:at}),hold=new Set(own.flatMap(s=>[s.characters??[],...(s.page?.panels??[]).map(p=>p.characters??[])].flatMap(list=>list.map(c=>c.name).filter((name,i,all)=>all.indexOf(name)!==i||!pair&&!LIB.some(x=>x.name===name))))),
            worn=list=>list.map(s=>L.castOf(s).filter(c=>!hold.has(c.name)&&(pair||LIB.some(x=>x.name===c.name))).map(c=>`${c.name}: ${c.plusLook?.outfit??''}`)); /* 같은 이름이 둘이거나, 끊었을 때 등록 안 된 사람은 일부러 그대로 둠 */
        
        const sort=x=>Object.fromEntries(Object.entries(x??{}).filter(([name,w])=>!hold.has(name)&&(pair||LIB.some(x=>x.name===name))&&(w.outfit||w.profileId||w.spare)).sort(([a],[b])=>a<b?-1:1).map(([name,w])=>[name,{outfit:w.outfit,profileId:w.profileId,spare:w.spare}])),state=list=>list.map(s=>({worn:sort(s.plusLink?.worn),hold:sort(s.plusLink?.hold?.worn),pin:s.plusLink?.pin}));
        if(JSON.stringify(worn(made))===JSON.stringify(worn(fresh))&&JSON.stringify(state(made))===JSON.stringify(state(fresh)))same++;else differ.push({k,mes:mes.slice(0,60),was:worn(own),made:worn(made),fresh:worn(fresh),ms:state(made),fs:state(fresh)});
    }
}
const P=(link,prompt,people,quote='')=>`scene\n${link?`link: ${link}\n`:''}camera: from side\nprompt: ${prompt}\n${quote?`quote: ${quote}\n`:''}${people.map(([name,o={}])=>`char: ${name}\n${o.look?`appearance: ${o.look}\n`:''}${o.outfit?`outfit: ${o.outfit}\n`:''}${o.profile?`profile: ${o.profile}\n`:''}${(o.change??[]).map(c=>`change: ${c}\n`).join('')}action: ${o.action??'girl, smiling'}\n`).join('')}`;
const wear=(s,name)=>s.characters.find(c=>c.name===name)?.prompt??'(없음)',has=(s,name,...x)=>x.every(t=>wear(s,name).includes(t)),hasnt=(s,name,...x)=>!x.some(t=>wear(s,name).includes(t));

// --ja는 일본어 추가 검사만 실행한다. 기본 실행에는 두 묶음이 모두 포함된다.
if(!process.argv.includes('--ja')){
{ // 2 · 3번: 근거 없는 옷, 근거 있는 변화
 const r=room();let [s]=r.reply('서연이 카페에 들어왔다.',P('move 카페','1girl, cafe, sunset, window seat, lamp',[['서연',{outfit:'white shirt, black necktie, black skirt'}]]));ok('첫 그림은 AI가 쓴 옷',has(s,'서연','black necktie'));
 [s]=r.reply('서연은 자리에 앉아 웃었다.',P('same','1girl, cafe',[['서연',{outfit:'blue dress'}]]));ok('앉기만 하면 옷 유지',has(s,'서연','white shirt, black necktie, black skirt')&&hasnt(s,'서연','blue dress'),wear(s,'서연'));ok('빠진 배경을 채움',/sunset/.test(s.prompt)&&/window seat/.test(s.prompt)&&/lamp/.test(s.prompt),s.prompt);
 [s]=r.reply('서연은 넥타이를 풀었다.',P('same','1girl, cafe',[['서연',{change:['remove | black necktie | 서연은 넥타이를 풀었다']}]]));ok('넥타이만 빠짐',has(s,'서연','white shirt, black skirt')&&hasnt(s,'서연','necktie'),wear(s,'서연'));ok('근거 줄이 그림 글에 안 샘',!/change|넥타이|\|/.test(JSON.stringify(s.characters.map(c=>c.prompt))));
 [s]=r.reply('서연은 셔츠 위에 회색 가디건을 걸쳤다.',P('same','1girl, cafe',[['서연',{change:['add | gray cardigan | 회색 가디건을 걸쳤다']}]]));ok('카디건만 더함',has(s,'서연','white shirt, black skirt, gray cardigan'),wear(s,'서연'));
 [s]=r.reply('서연은 밖으로 나와 거리를 걸었다.',P('move 거리','1girl, street',[['서연']]));ok('카페 → 거리: 옷은 그대로',has(s,'서연','white shirt, black skirt, gray cardigan'),wear(s,'서연'));ok('실내 가구는 안 따라옴',!/window seat|lamp|cafe/.test(s.prompt),s.prompt);ok('하루의 때는 이어짐',/sunset/.test(s.prompt),s.prompt);
 [s]=r.reply('서연은 집으로 가는 택시에 올랐다.',P('move 택시','1girl, taxi, night',[['서연',{outfit:'red dress'}]]));ok('거리 → 택시: AI가 지은 옷을 안 받음',has(s,'서연','gray cardigan')&&hasnt(s,'서연','red dress'));
 [s]=r.reply('몇 시간이 지났다. 서연은 소파에 앉아 있었다.',P('later 거실','1girl, living room, midnight',[['서연']]));ok('몇 시간 뒤에도 옷 유지',has(s,'서연','gray cardigan'));
 [s]=r.reply('서연은 잠옷으로 갈아입었다.',P('same','1girl, living room',[['서연',{outfit:'pink pajamas, slippers',change:['replace | pink pajamas, slippers | 잠옷으로 갈아입었다']}]]));ok('갈아입음',has(s,'서연','pink pajamas')&&hasnt(s,'서연','cardigan','shirt'),wear(s,'서연'));
 [s]=r.reply('다음 날 아침, 서연은 학교에 갔다.',P('newday 교실','1girl, classroom, morning',[['서연']]));ok('다음 날이면 등록된 옷',has(s,'서연','school uniform')&&hasnt(s,'서연','pajamas'),wear(s,'서연'));
 [s]=r.reply('서연은 웃었다.',P('unsure','1girl, dim light',[['서연']]));ok('새 옷으로 시작한 뒤에는 그 옷',has(s,'서연','school uniform')&&hasnt(s,'서연','pajamas'),wear(s,'서연'));
 [s]=r.reply('이튿날, 서연은 공원에 나왔다.',P('newday 공원','1girl, park, day',[['서연',{outfit:'yellow sundress'}]]));ok('다음 날 AI가 고른 옷',has(s,'서연','yellow sundress'));
 [s]=r.reply('서연은 원피스를 입은 채 잠들었다.\n\n아침이 밝았다. 서연은 눈을 떴다.',P('newday 침실','1girl, bedroom, morning',[['서연']],'서연은 눈을 떴다'));ok('옷을 입은 채 잤으면 그대로',has(s,'서연','yellow sundress'),wear(s,'서연'));
 [s]=r.reply('5년 뒤, 서연은 회사원이 되었다.',P('newday 사무실','1girl, office',[['서연',{outfit:'gray suit'}]]));ok('몇 년 뒤는 새로',has(s,'서연','gray suit'));
}
{ // link를 빠뜨리거나 잘못 씀
 const r=room();r.reply('서연이 카페에 들어왔다.',P('move 카페','1girl, cafe, sunset, lamp',[['서연',{outfit:'black coat, white dress'}]]));let [s]=r.reply('서연은 웃었다.',P('','1girl, cafe',[['서연',{outfit:'blue dress'}]]));ok('link가 없어도 이어짐',has(s,'서연','black coat')&&/lamp/.test(s.prompt),[wear(s,'서연'),s.prompt]);
 [s]=r.reply('서연은 골목으로 들어섰다.',P('same','1girl, alley',[['서연']]));ok('same이라 써도 장소가 다르면 배경을 안 섞음',!/cafe|lamp/.test(s.prompt)&&has(s,'서연','black coat'),s.prompt);
 [s]=r.reply('서연은 걸었다.',P('newday 골목','1girl, alley, sunset',[['서연',{outfit:'pink pajamas'}]]));ok('근거 없는 다음 날은 안 믿음',has(s,'서연','black coat'),wear(s,'서연'));
 [s]=r.reply('서연은 걸었다.',P('new 골목 끝','1girl, alley, sunset',[['서연']]));ok('예전 낱말 new도 읽음',has(s,'서연','black coat'));[s]=r.reply('서연은 걸었다.',P('모르겠음','1girl, dim light',[['서연']]));ok('엉뚱한 값',has(s,'서연','black coat'));[s]=r.reply('서연은 걸었다.',P('unsure','1girl, alley',[['서연']]));ok('unsure도 옷은 유지',has(s,'서연','black coat'));
}
{ // 회상 · 꿈
 const r=room();r.reply('서연이 카페에 앉았다.',P('move 카페','1girl, cafe, rain, window seat',[['서연',{outfit:'black coat'}]]));let [s]=r.reply('서연은 어린 시절을 떠올렸다.',P('past 어린 시절','1girl, playground, sunset',[['서연',{outfit:'yellow raincoat'}]]));ok('회상은 따로',has(s,'서연','yellow raincoat')&&!/rain,|window seat/.test(s.prompt),[wear(s,'서연'),s.prompt]);
 [s]=r.reply('그네가 흔들렸다.',P('same','1girl, playground',[['서연']]));ok('회상이 이어지면 회상의 옷',has(s,'서연','yellow raincoat')&&/sunset/.test(s.prompt));
 [s]=r.reply('서연은 현실로 돌아왔다.',P('back 카페','1girl, cafe',[['서연']]));ok('현재로 오면 현재의 옷',has(s,'서연','black coat')&&hasnt(s,'서연','yellow raincoat'),wear(s,'서연'));
}
{ // 여러 명
 const r=room();let [s]=r.reply('서연과 민준이 거리를 걸었다.',P('move 거리','1girl, 1boy, street, winter',[['서연',{outfit:'white blouse, black skirt'}],['민준',{outfit:'black coat, gray sweater, jeans',action:'boy, walking'}]]));
 [s]=r.reply('민준이 코트를 벗었다. 서연은 그 모습을 바라보았다.',P('same','1girl, 1boy, street',[['서연'],['민준',{change:['remove | black coat | 민준이 코트를 벗었다']}]]));ok('민준의 코트만',hasnt(s,'민준','coat')&&has(s,'민준','gray sweater')&&has(s,'서연','white blouse, black skirt'));
 r.reply('민준은 다시 코트를 걸쳤다.',P('same','1girl, 1boy, street',[['서연'],['민준']]));[s]=r.reply('서연은 민준의 코트를 벗겨 주었다.',P('same','1girl, 1boy, street',[['서연',{outfit:'white blouse',change:['remove | black skirt | 서연은 민준의 코트를 벗겨 주었다']}],['민준']]));ok('벗겨 준 사람은 그대로, 벗은 사람만',hasnt(s,'민준','coat')&&has(s,'서연','white blouse, black skirt'),[wear(s,'서연'),wear(s,'민준')]);
 r.reply('민준은 다시 코트를 걸쳤다.',P('same','1girl, 1boy, street',[['서연'],['민준']]));[s]=r.reply('민준은 자신의 코트를 서연에게 걸쳐 주었다.',P('same','1girl, 1boy, street',[['서연'],['민준']]));ok('걸쳐 준 코트가 옮겨 감',hasnt(s,'민준','coat')&&has(s,'서연','black coat','white blouse'),[wear(s,'서연'),wear(s,'민준')]);
 [s]=r.reply('서연은 혼자 카페에 들어갔다.',P('move 카페','1girl, cafe',[['서연']]));[s]=r.reply('민준이 뒤따라 들어왔다.',P('same','1girl, 1boy, cafe',[['서연'],['민준',{outfit:'blue hoodie'}]]));ok('안 나왔다가 돌아와도 입던 옷',has(s,'민준','gray sweater')&&hasnt(s,'민준','hoodie')&&has(s,'서연','black coat'),wear(s,'민준'));ok('앞 장면 사람을 멋대로 안 넣음',s.characters.length===2);
}
{ // 이름
 const r=room();r.reply('서연이 앉았다.',P('move 카페','1girl, cafe',[['서연',{outfit:'black coat'}],['경비원 박씨',{look:'man, gray hair, mustache',outfit:'navy guard uniform'}]]));let [s]=r.reply('서연이 웃었다.',P('same','1girl, cafe',[['이서연',{outfit:'blue dress'}],['박씨',{look:'man, black hair, beard',outfit:'brown suit'}]]));ok('이름을 길게 써도 같은 사람',has(s,'서연','black coat')&&s.characters[0].name==='서연',s.characters.map(c=>c.name));
 const npc=s.characters[1];ok('등록 안 한 인물의 외형 · 옷 유지',/gray hair/.test(npc.prompt)&&!/black hair/.test(npc.prompt)&&/navy guard uniform/.test(npc.prompt),[npc.name,npc.prompt]);
 [s]=r.reply('점원 둘이 다가왔다.',P('same','1girl, cafe',[['점원',{look:'girl, red hair',outfit:'apron'}],['점원',{look:'boy, blond hair',outfit:'black vest'}]]));ok('같은 이름 둘은 안 묶음',/red hair/.test(s.characters[0].prompt)&&/blond hair/.test(s.characters[1].prompt)&&/black vest/.test(s.characters[1].prompt));
 const lib=[...LIB,{id:'x',name:'이지은',outfit:'a dress'},{id:'y',name:'박지은',outfit:'b coat'}],R=await import('../../src/addon/scene-state.mjs');ok('비슷한 이름이 둘이면 안 묶음',R.personOf(lib,[],{name:'지은'})?.entry===null);ok('직함을 붙여도',R.personOf(lib,[],{name:'김민준 대리'})?.key==='민준'&&R.personOf(lib,[],{name:'민준 선배'})?.key==='민준');
 ok('같은 이름 둘은 id로',R.personOf([{id:'1',name:'민준'},{id:'2',name:'민준'}],[],{name:'민준',id:'2'})?.entry.id==='2'&&R.personOf([{id:'1',name:'민준'},{id:'2',name:'민준'}],[],{name:'민준'})===null);
}
{ // 안경 · 우산
 const r=room();r.reply('민준이 걸었다.',P('move 거리','1boy, street, rain',[['민준',{action:'boy, holding red umbrella, walking'}]]),{name:'민준'});let [s]=r.reply('민준은 안경을 벗었다.',P('same','1boy, street',[['민준',{action:'boy, smile'}]]),{name:'민준'});ok('외형에 적힌 안경도 벗음',hasnt(s,'민준','glasses')&&has(s,'민준','brown hair'),wear(s,'민준'));ok('든 우산은 계속',has(s,'민준','holding red umbrella'),wear(s,'민준'));
 [s]=r.reply('민준은 다시 안경을 썼다. 우산을 접어 현관에 두고 들어왔다.',P('move 현관','1boy, entrance',[['민준',{action:'boy, smile'}]]),{name:'민준'});ok('다시 쓴 안경 · 두고 온 우산',has(s,'민준','glasses')&&hasnt(s,'민준','umbrella'),wear(s,'민준'));
}
{ // 7번: 기준은 그려진 그림
 const r=room(),plan=[P('move 카페','1girl, cafe',[['서연',{outfit:'black coat, white dress'}]],'서연이 카페에 들어왔다'),P('move 거리','1girl, street',[['서연']],'서연은 거리로 나왔다'),P('move 방','1girl, bedroom',[['서연',{outfit:'pink pajamas',change:['replace | pink pajamas | 잠옷으로 갈아입었다']}]],'잠옷으로 갈아입었다')].join(''),text='서연이 카페에 들어왔다.\n\n서연은 거리로 나왔다.\n\n집에 돌아온 서연은 잠옷으로 갈아입었다.';
 r.reply(text,plan,{draw:[1]});ok('가운데 장만 그림: 그 장이 기준',/street/.test(r.base().place)&&r.base().seen===2,r.base());let [s]=r.reply('서연은 침대에 누웠다.',P('move 방','1girl, bedroom',[['서연',{outfit:'pink pajamas',change:['replace | pink pajamas | 잠옷으로 갈아입었다']}]]));ok('안 그린 뒤 이야기도 본문으로 반영',has(s,'서연','pink pajamas'),wear(s,'서연'));
 const q=room();q.reply(text,plan,{draw:false});ok('하나도 안 그렸으면 기준 없음',q.base()===null);const m=q.chat.at(-1),d=m.view.draft;q.draw(m.view,d[2]);ok('마지막 장만',/bedroom/.test(q.base().place));q.draw(m.view,d[0]);ok('앞 장을 나중에 그려도 이야기 순서',/bedroom/.test(q.base().place));m.view.slots[0].deleted=true;ok('지운 그림은 기준이 아님',/cafe/.test(q.base().place));m.view.slots[1].versions=[];ok('못 그린 자리는 기준이 아님',q.base()===null);
 const w=room();w.reply('서연이 카페에 앉았다.',P('move 카페','1girl, cafe',[['서연',{outfit:'black coat'}]]));const slot=w.chat[0].view.slots[0],second=structuredClone(slot.versions[0]);second.id='v2';second.plainScene.characters[0].prompt=second.plainScene.characters[0].prompt.replace('black coat','blue yukata');delete second.plusLink;slot.versions.push(second);slot.selected=1;ok('사람이 고친 그림의 옷',w.base().worn.서연?.outfit==='blue yukata',w.base().worn);slot.selected=0;ok('예전 버전을 고르면 그 버전',w.base().worn.서연?.outfit==='black coat');
 slot.selected=1;[s]=w.reply('서연은 웃었다.',P('same','1girl, cafe',[['서연',{outfit:'red dress'}]]));ok('직접 고친 옷이 다음에도',has(s,'서연','blue yukata'));[s]=w.reply('서연은 잠옷으로 갈아입었다.',P('same','1girl, cafe',[['서연',{outfit:'pink pajamas'}]]));ok('그 뒤 이야기에서 갈아입으면 갈아입음',has(s,'서연','pink pajamas'));
 w.chat.at(-1).mes='서연은 잠옷으로 갈아입었다. (고침)';ok('글이 바뀌어 안 보이는 그림은 건너뜀',/yukata/.test(JSON.stringify(w.base().worn)),w.base().worn);
}
{ // 그림 없이 지나간 답변 · 내 메시지
 const r=room();r.reply('서연이 카페에 앉았다.',P('move 카페','1girl, cafe',[['서연',{outfit:'black coat, white dress'}]]));r.reply('서연은 코트를 벗어 의자에 걸었다.');r.me('나는 커피를 마셨다.');let [s]=r.reply('서연이 웃었다.',P('same','1girl, cafe',[['서연']]));ok('그림 없는 답변에서 벗은 코트',hasnt(s,'서연','coat')&&has(s,'서연','white dress'),wear(s,'서연'));
 const q=room({library:[...LIB,{id:'me',name:'나리',appearance:'girl, blue hair',outfit:'green jacket, jeans',player:true}]});q.reply('나리와 서연이 만났다.',P('move 공원','2girls, park',[['서연',{outfit:'black coat'}],['나리']]));q.me('나는 재킷을 벗었다.');[s]=q.reply('서연이 웃었다.',P('same','2girls, park',[['서연'],['나리']]));ok('내 메시지의 나는 나',hasnt(s,'나리','jacket')&&has(s,'나리','jeans')&&has(s,'서연','black coat'),[wear(s,'나리'),wear(s,'서연')]);
}
{ // 만화 한 장 안
 const r=room({pageFormat:'comic'}),page=(link,people)=>({scenes:[{link,prompt:'cafe, rain',panels:people.map(([text,ch,blocks])=>({text,blocks,characters:ch}))}]});
 let [s]=r.reply('서연이 앉았다.\n\n서연은 코트를 벗었다.\n\n서연이 웃었다.',page('move 카페',[['a',[{name:'서연',outfit:'black coat, white blouse, skirt',action:'girl, sitting'}],[1]],['b',[{name:'서연',action:'girl'}],[2]],['c',[{name:'서연',outfit:'blue dress',action:'girl, smiling'}],[3]]]));const w=s.page.panels.map(p=>p.characters[0].prompt);ok('칸 순서대로 옷이 바뀜',/black coat/.test(w[0])&&!/coat/.test(w[1])&&/white blouse/.test(w[1])&&/white blouse/.test(w[2])&&!/blue dress/.test(w[2]),w);
 X.autopic2_scene_link=false;const q=room({pageFormat:'comic'});[s]=q.reply('서연이 앉았다.\n\n서연이 웃었다.',page('',[['a',[{name:'서연',outfit:'black coat',action:'girl, sitting'}],[1]],['b',[{name:'서연',action:'girl'}],[2]]]));const u=s.page.panels.map(p=>p.characters[0].prompt);ok('이어 그리기를 꺼도 한 장 안은 이어짐',/black coat/.test(u[1])&&!s.plusLink,u);[s]=q.reply('서연이 또 웃었다.',page('same',[['a',[{name:'서연',action:'girl'}],[1]]]));ok('꺼 두면 앞 답변은 안 가져옴',!/black coat/.test(s.page.panels[0].characters[0].prompt));
 const z=room();[s]=z.reply('서연이 앉았다.',P('','1girl, cafe',[['서연',{outfit:'black coat'}]]));[s]=z.reply('서연이 웃었다.',P('','1girl, cafe',[['서연']]));ok('꺼 두면 삽화는 예전 그대로',has(s,'서연','school uniform')&&s.prompt==='1girl, cafe');X.autopic2_scene_link=true;
}
{ // 한 답변에 장면 여럿: 자리를 안 적음
 const r=room({placement:'end'});r.reply('서연이 앉았다.',P('move 방','1girl, bedroom',[['서연',{outfit:'black coat, white dress'}]]));const s=r.reply('서연이 창밖을 보았다.\n\n서연이 일어났다.\n\n서연은 코트를 벗었다.\n\n서연이 누웠다.',[P('same','1girl, bedroom',[['서연']]),P('same','1girl, bedroom',[['서연']])].join(''));ok('뒤에서 벗은 코트가 앞 그림에는 아직',has(s[0],'서연','black coat')&&hasnt(s[1],'서연','coat'),s.map(x=>wear(x,'서연')));
}
{ // 프로필
 const r=room();r.reply('서연이 앉았다.',P('move 방','1girl, bedroom',[['서연']]));let [s]=r.reply('서연이 웃었다.',P('same','1girl, bedroom',[['서연',{profile:'p1'}]]));ok('근거 없는 다른 외형',has(s,'서연','school uniform'),wear(s,'서연'));[s]=r.reply('서연은 무대 의상으로 갈아입었다.',P('same','1girl, backstage',[['서연',{profile:'p1'}]]));ok('근거 있는 다른 외형',has(s,'서연','red stage dress'),wear(s,'서연'));[s]=r.reply('서연이 웃었다.',P('same','1girl, backstage',[['서연']]));ok('다른 외형도 이어짐',has(s,'서연','red stage dress'));
}
{ // 지시문
 const r=room();ok('앞 그림이 없으면 기준 없음',!/PREVIOUS_SCENE=/.test(r.rule())&&/SCENE CONTINUITY/.test(r.rule()));r.reply('서연이 앉았다.',P('move 방','1girl, bedroom, from side, sitting',[['서연',{outfit:'black coat'}]]));const t=r.rule();ok('배경에 자세 · 인원이 없음',/"place":"bedroom"/.test(t)&&/"clothes":\{"서연":"black coat"\}\}/.test(t),t.slice(0,300));ok('JSON 모양',/"change":\[/.test(r.rule('json')));ok('길이',t.length<4200,t.length);
}
{ // 연필로 고쳐 쓰기: 지금 그림의 옷이 기본
 const r=room();const [s]=r.reply('서연이 앉았다.',P('move 방','1girl, bedroom',[['서연',{outfit:'black coat'}]]));const cfg=L.plusLinked(r.config,r.chat,0),go=(direction,ch)=>{const o=L.linkReader(cfg,{existing:[s],direction}).open({prompt:'1girl, bedroom'});return C.compileCharacter(o.wear({name:'서연',action:'girl',...ch}),LIB).prompt;};
 ok('옷을 안 적으면 지금 옷',/black coat/.test(go('웃게',{})),go('웃게',{}));ok('지시로 바꾼 옷',/red dress/.test(go('빨간 드레스로',{outfit:'red dress'})));ok('지시 없이 바꾼 옷은 안 받음',/black coat/.test(go('',{outfit:'red dress'})));
}
{ // 장소 · 시간 (재검토): 날이 바뀜, 회상에서 돌아옴, 다른 이름의 같은 장소
 const start=(prompt='1girl, cafe, evening, window seat',outfit='black coat')=>{const r=room();r.reply('서연이 있었다.',P('move 그곳',prompt,[['서연',{outfit}]]));return r;},go=(r,text,link,prompt,o={})=>r.reply(text,P(link,prompt,[['서연',o]]))[0],tags=(s,want,not=[])=>{const t=s.prompt.split(', ');return want.every(x=>t.includes(x))&&!not.some(x=>t.includes(x));};
 for(const link of ['move 학교','later 학교','same','','newday 학교']){const s=go(start('1girl, bedroom, night, bed','pink pajamas'),'다음 날 아침, 서연은 학교에 갔다.',link,'1girl, classroom, morning',{outfit:'school uniform'});ok(`다음 날 · link ${link||'없음'}`,has(s,'서연','school uniform')&&hasnt(s,'서연','pajamas')&&tags(s,['morning'],['night','bed']),[s.prompt,wear(s,'서연')]);}
 for(const link of ['move 사무실','later 사무실',''])ok(`5년 뒤 · link ${link||'없음'}`,has(go(start('1girl, classroom, day','gym uniform'),'5년 뒤, 서연은 회사원이 되었다.',link,'1girl, office',{outfit:'gray suit'}),'서연','gray suit'));
 {const s=go(start('1girl, bedroom, night, bed','pink pajamas'),'잠에서 깬 서연은 거실로 나갔다.','move 거실','1girl, living room, night',{outfit:'blue dress'});ok('자다 깬 것만으로는 안 갈아입음',has(s,'서연','pink pajamas'),wear(s,'서연'));}
 for(const text of ['두 사람은 이틀 뒤에 있을 축제 이야기를 했다.','서연은 다음 주 시험을 걱정했다.','서연은 일주일 뒤면 떠난다는 사실을 떠올렸다.'])for(const link of ['','newday']){const s=go(start(),text,link,'1girl, cafe');ok(`앞날 이야기 · ${text} ${link}`,has(s,'서연','black coat')&&tags(s,['evening','window seat']),[s.prompt,wear(s,'서연')]);}
 {const r=start('1girl, cafe, rain, window seat, lamp, evening');go(r,'서연은 어린 시절을 떠올렸다.','past 어린 시절','1girl, playground, daytime',{outfit:'yellow raincoat'});const s=go(r,'서연은 현실로 돌아왔다. 창밖을 보았다.','back 카페','1girl, cafe');ok('현재로 오면 현재의 배경도',has(s,'서연','black coat')&&tags(s,['rain','evening','window seat','lamp'],['daytime','playground']),s.prompt);}
 for(const link of ['','same','unsure']){const r=start();go(r,'서연은 어린 시절을 떠올렸다.','past 어린 시절','1girl, playground, daytime',{outfit:'yellow raincoat'});let s=go(r,'서연은 고개를 저으며 식은 커피를 마셨다.',link,'1girl, cafe');ok(`back을 빠뜨려도 현재로 · ${link||'없음'}`,has(s,'서연','black coat')&&tags(s,['evening','window seat'],['daytime']),[s.prompt,wear(s,'서연')]);s=go(r,'서연은 웃었다.','same','1girl, cafe');ok('그 뒤에도 현재',has(s,'서연','black coat')&&tags(s,['evening']));}
 {const r=start();go(r,'서연은 꿈을 꾸었다.','past 꿈','1girl, playground, daytime',{outfit:'yellow raincoat'});let s=go(r,'꿈속의 서연은 감았던 눈을 뜨고 그네를 바라보았다.','same','1girl, playground');ok('꿈에서 눈만 뜸',has(s,'서연','yellow raincoat')&&tags(s,['daytime'],['evening']),[s.prompt,wear(s,'서연')]);s=go(r,'서연은 꿈에서 깨어났다.','','1girl, cafe');ok('꿈에서 깸',has(s,'서연','black coat')&&tags(s,['evening']),[s.prompt,wear(s,'서연')]);}
 {const r=start('1girl, cafe, daytime, sunlight, window seat');let s=go(r,'어느새 해가 졌다. 서연은 창밖을 보았다.','same','1girl, cafe, night, night sky, window seat');ok('해가 짐',tags(s,['night','night sky'],['daytime','sunlight']),s.prompt);s=go(r,'서연은 커피를 마셨다.','same','1girl, cafe');ok('그 뒤에도 밤',tags(s,['night'],['daytime','sunlight']),s.prompt);}
 {const r=start('1girl, street, rain, puddles');for(const t of ['비가 그친 거리를 서연은 걸었다.','서연은 하늘을 올려다보았다.'])ok(`비가 다시 안 옴 · ${t}`,tags(go(r,t,'same','1girl, street, puddles'),['puddles'],['rain']));}
 {const s=go(start('1girl, 1boy, cafe, evening, low angle, lying on bed, customers in background, waitress, multiple views, window seat'),'서연은 혼자 일어섰다. 카페에는 아무도 없었다.','same','1girl, solo, cafe, from above');ok('앞 그림의 구도 · 사람이 안 따라옴',s.prompt==='1girl, solo, cafe, from above, evening, window seat',s.prompt);}
 {const s=go(start('1girl, hallway, school, lockers, evening'),'서연은 웃었다.','same','1girl, corridor');ok('다른 이름의 같은 장소',tags(s,['corridor','lockers','evening']),s.prompt);}
 {const r=start('1girl, street, snow, night'),s=go(r,'서연은 택시에 올랐다.','move 택시','1girl, taxi, back seat');ok('택시 안에는 눈이 안 옴',tags(s,['night'],['snow']),s.prompt);}
 {const s=go(start('1girl, street, sunset'),'밤이 되자 서연은 공원으로 갔다.','move 공원','1girl, park');ok('옮기는 사이 밤이 됨',tags(s,['night'],['sunset']),s.prompt);}
 {const r=room();r.reply('서연이 우산을 썼다.',P('move 거리','1girl, street, rain',[['서연',{action:'girl, holding red umbrella, walking'}]]));let [s]=r.reply('서연은 우산을 쓴 채 가방을 바닥에 내려놓았다.',P('same','1girl, street',[['서연',{action:'girl, standing'}]]));ok('가방만 내려놓음',has(s,'서연','holding red umbrella'),wear(s,'서연'));[s]=r.reply('서연은 우산을 우산꽂이에 꽂고 자리에 앉았다.',P('move 카페','1girl, cafe',[['서연',{action:'girl, sitting, smile'}]]));ok('우산꽂이에 꽂음',hasnt(s,'서연','umbrella'),wear(s,'서연'));}
}
{ // 옷 (재검토): 한 번 빠뜨린 갈아입음, 모르는 사람, 2인칭, 못 쓴 일의 저장
 const O='white blouse, black coat, plaid skirt',b='1girl, living room',B2='1girl, 1boy, living room',srt=x=>String(x).split(', ').sort().join(', '),out=(s,k='서연')=>s.plusLink.worn[k]?.outfit??'(등록)',is=(name,s,want,k)=>ok(name,srt(out(s,k))===srt(want),`${out(s,k)} ← ${want}`);
 const start=(o=O,o2=null,cfg={})=>{const r=room(cfg);r.reply('모두 앉았다.',P('move 집',b,[['서연',o?{outfit:o}:{}],...(o2?[['민준',{outfit:o2}]]:[])]));return r;},go=(r,t,o={},link='same',pr=b)=>r.reply(t,P(link,pr,[['서연',o],...(o.m?[['민준',o.m]]:[])])).at(-1),pj={outfit:'pink pajamas'},line='replace | pink pajamas | 잠옷으로 갈아입었다';
 is('들어가 갈아입음',go(start(),'서연은 방으로 들어가 잠옷으로 갈아입었다.',{...pj,change:[line]}),'pink pajamas');is('add로 적은 갈아입음',go(start(),'서연은 잠옷으로 갈아입었다.',{...pj,change:['add | pink pajamas | 잠옷으로 갈아입었다']}),'pink pajamas');
 {const r=start();let s=go(r,'서연은 잠옷으로 갈아입었다.');is('AI가 옷을 빠뜨려도 본문대로',s,'pajamas');const due=s.plusLink.worn.서연.due;ok('못 쓴 일을 작게 저장',due?.list?.length===1&&JSON.stringify(due).length<400,due);ok('AI에게는 안 보냄',!/"due"|갈아입/.test(r.rule()),r.rule().slice(0,300));s=go(r,'서연은 웃었다.',{outfit:'blue dress'});is('이야기와 어긋난 옷은 안 받음',s,'pajamas');s=go(r,'서연은 누웠다.',pj);is('다음 그림에서 자세한 옷을 받음',s,'pink pajamas');ok('쓰고 나면 비움',!s.plusLink.worn.서연.due);is('그 뒤로는 그대로',go(r,'서연은 웃었다.',{outfit:'green pajamas'}),'pink pajamas');}
 {const r=start();go(r,'서연은 잠옷으로 갈아입었다.');is('지난 답변의 근거 문장',go(r,'서연은 누웠다.',{...pj,change:[line]}),'pink pajamas');}
 {const r=start(O,'white shirt');r.reply('서연은 방에 들어가 분홍색 잠옷으로 갈아입었다. 민준은 거실에서 기다렸다.',P('same','1boy, living room',[['민준',{action:'boy'}]]));is('그 그림에 없던 사람도',go(r,'서연이 거실로 나왔다.',pj),'pink pajamas');}
 {const r=start();is('옷을 벗음: 겉옷은 벗음',go(r,'서연은 옷을 벗고 침대에 누웠다.'),'white blouse, plaid skirt');}
 {const r=start();is('옷을 벗고 욕조에: 입던 옷이 안 남음',go(r,'서연은 옷을 벗고 욕조에 들어갔다.'),'bath towel');is('다음 그림에서 알몸',go(r,'서연은 물에 몸을 담갔다.',{outfit:'nude'}),'nude');}
 {const r=start();go(r,'서연은 회색 가디건을 걸쳤다.');is('빠뜨린 입음',go(r,'서연은 창밖을 보았다.',{outfit:O+', gray cardigan'}),O+', gray cardigan');}
 {const r=start('');go(r,'서연은 옷을 갈아입었다.');is('등록된 옷에서 갈아입음',go(r,'서연은 웃었다.',{outfit:'blue dress'}),'blue dress');}
 {const r=room();let s=go(r,'서연은 잠옷으로 갈아입었다.',pj);ok('첫 그림에 쓴 일은 안 남김',!s.plusLink.worn.서연.due,s.plusLink.worn);is('첫 그림 뒤에도 근거 없는 옷은 안 받음',go(r,'서연은 웃었다.',{outfit:'green pajamas'}),'pink pajamas');}
 is('등록된 옷으로 갈아입음',go(start(),'서연은 교복으로 갈아입었다.'),'(등록)');
 {const r=start();go(r,'서연은 회색 가디건을 걸쳤다.');go(r,'다음 날 아침, 서연은 학교에 갔다.',{outfit:'navy uniform'},'newday 학교','1girl, classroom, morning');is('다음 날이면 비움',go(r,'서연은 웃었다.',{outfit:'navy uniform, gray cardigan'},'same','1girl, classroom'),'navy uniform');}
 {const r=start();go(r,'서연은 회색 가디건을 걸쳤다.');go(r,'서연은 가디건을 벗었다.');is('뒤집힌 일은 비움',go(r,'서연은 웃었다.',{outfit:O+', gray cardigan'}),O);}
 {const r=start();go(r,'서연은 회색 가디건을 걸쳤다.');go(r,'서연은 어린 시절을 떠올렸다.',{outfit:'yellow raincoat'},'past 어린 시절','1girl, playground');is('회상을 지나도 남음',go(r,'서연은 현실로 돌아왔다.',{outfit:O+', gray cardigan'},'back 집'),O+', gray cardigan');}
 {const r=start();go(r,'서연은 잠옷으로 갈아입었다.');const slot=r.chat.at(-1).view.slots[0],c=structuredClone(slot.versions[0]);c.id='v2';c.plainScene.characters[0].prompt=c.plainScene.characters[0].prompt.replace('pajamas','blue yukata');delete c.plusLink;slot.versions.push(c);slot.selected=1;is('사람이 고친 옷이 먼저',go(r,'서연은 웃었다.',pj),'blue yukata');}
 {const r=start();go(r,'서연은 잠옷으로 갈아입었다.');const own=r.chat.at(-1).view.slots[0].versions[0].plusLink.worn.서연;for(const x of [undefined,1,'x',{list:5},{at:'pajamas',list:[null,1,{k:'zz'}]}]){own.due=x;is(`예전 · 깨진 저장 ${JSON.stringify(x)}`,go(r,'서연은 웃었다.',pj),'pajamas');r.chat.pop();}}
 {const s=start();const all=s.reply('서연은 잠옷으로 갈아입었다.\n\n서연은 누웠다.',P('same',b,[['서연']],'잠옷으로 갈아입었다')+P('same',b,[['서연',pj]],'서연은 누웠다'));ok('한 답변의 뒷장에서 받음',out(all[0])==='pajamas'&&out(all[1])==='pink pajamas',all.map(x=>out(x)));}
 // 모르는 사람 · 2인칭 · 1인칭
 const M='white shirt, navy necktie, gray jacket, jeans';for(const t of ['서연의 친구가 코트를 벗었다. 서연은 웃었다.','지우는 코트를 벗었다. 서연은 웃었다.','지우가 들어왔다.\n\n코트를 벗었다.\n\n서연은 웃었다.','서연과 민준은 앉았다. 한 여자가 코트를 벗으며 들어섰다.','서연과 민준은 앉았다. 맞은편에 앉은 남자가 재킷을 벗었다.','의사는 넥타이를 풀고 재킷을 벗었다.','김 과장이 재킷을 벗어 의자에 걸었다.','당신은 코트를 벗어 걸었다. 서연이 당신을 바라보았다.','Mr. Park took off his jacket.','The waiter took off his jacket.']){const s=go(start(O,M),t,{m:{}},'same',B2);ok(`남이 벗음 · ${t}`,srt(out(s))===srt(O)&&srt(out(s,'민준'))===srt(M),[out(s),out(s,'민준')]);}
 is('당신이 갈아입음',go(start(),'당신은 정장으로 갈아입었다. 서연이 바라보았다.',{outfit:'blue dress'}),O);
 {const s=go(start(O,'white shirt, brown coat'),'서연은 민준의 시선을 느끼며 코트를 벗었다. 민준은 말이 없었다.',{m:{}},'same',B2);is('시선의 주인이 아니라 벗은 사람',s,'white blouse, plaid skirt');is('상대는 그대로',s,'white shirt, brown coat','민준');}
 {const r=room({library:[...LIB,{id:'k',name:'Kael',appearance:'boy',outfit:'white shirt',profiles:[]}]});r.reply('카엘이 앉았다.',P('move 집',b,[['서연',{outfit:O}],['Kael',{outfit:'navy coat, white shirt'}]]));const [s]=r.reply('카엘이 코트를 벗었다.',P('same',b,[['서연',{}],['Kael',{change:['remove | navy coat | 카엘이 코트를 벗었다']}]]));is('글자가 다른 이름은 AI가 짚으면',s,'(등록)','Kael');is('그래도 남의 옷은 그대로',s,O);}
 // 만화 칸: 앞 칸에서 빠뜨려도 뒤 칸에서 받음
 {const r=room({pageFormat:'comic'}),[s]=r.reply('서연이 앉았다.\n\n서연은 잠옷으로 갈아입었다.\n\n서연이 누웠다.',{scenes:[{link:'move 집',prompt:'bedroom',panels:[['a',{outfit:O},1],['b',{},2],['c',{outfit:'pink pajamas'},3]].map(([text,o,n])=>({text,blocks:[n],characters:[{name:'서연',action:'girl',...o}]}))}]});const w=s.page.panels.map(p=>p.characters[0].prompt);ok('칸에서도',/black coat/.test(w[0])&&/pajamas/.test(w[1])&&!/coat/.test(w[1])&&/pink pajamas/.test(w[2]),w);}
}
{ // 담당 사이에 걸친 것
 {const r=room();r.reply('유진이 있었다.',P('move 카페','1girl, cafe, evening',[['유진',{outfit:'black coat, white dress'}],['점원',{look:'boy, red hair',outfit:'green apron'}]]));const [s]=r.reply('다음 날, 유진은 거리를 걸었다.',P('newday 거리','1girl, street, morning',[['유진'],['점원']]));ok('다음 날: 정해 둔 옷이 없으면 입던 옷',has(s,'유진','black coat, white dress')&&has(s,'점원','green apron'),s.characters.map(c=>c.prompt));
  const [t]=r.reply('다음 날, 유진은 공원에 갔다.',P('newday 공원','1girl, park, day',[['유진',{outfit:'blue dress'}]]));ok('적은 옷이 있으면 그 옷',has(t,'유진','blue dress')&&hasnt(t,'유진','coat'),wear(t,'유진'));}
 {const r=room({pageFormat:'webtoon',maxScenes:1}),S=(link,prompt,outfit)=>({link,prompt,characters:[{name:'서연',action:'girl',outfit}]});
  const [s]=r.reply('밤이 깊었다. 서연은 거리를 걸었다.\n\n다음 날 아침, 서연은 교실에 앉았다.',{scenes:[S('move 거리','1girl, street, night','black coat'),S('newday 교실','1girl, classroom, morning','')]});const w=s.page.panels.map(p=>p.characters[0].prompt);ok('한 장이 된 다음 날 칸',/black coat/.test(w[0])&&/school uniform/.test(w[1])&&!/coat/.test(w[1])&&!/plus(?:Day|Own)/.test(JSON.stringify(s)),w);
  r.config.pageFormat='single';const [t]=r.reply('서연은 창밖을 보았다.',P('same','1girl, classroom',[['서연']]));ok('그 옷이 다음 답변에도',has(t,'서연','school uniform')&&hasnt(t,'서연','coat'),wear(t,'서연'));}
 {const r=room({pageFormat:'webtoon',maxScenes:1}),S=(link,prompt,outfit)=>({link,prompt,characters:[{name:'서연',action:'girl',outfit}]});
  const [s]=r.reply('서연은 카페에 앉았다.\n\n어린 시절, 서연은 노란 우비를 입고 놀이터를 뛰어다녔다.',{scenes:[S('move 카페','1girl, cafe','black coat'),S('past 어린 시절','1girl, playground','yellow raincoat')]});ok('회상 칸만 우비',/yellow raincoat/.test(s.page.panels[1].characters[0].prompt),s.page.panels.map(p=>p.characters[0].prompt));
  r.config.pageFormat='single';const [t]=r.reply('서연은 커피를 마셨다.',P('back 카페','1girl, cafe',[['서연']]));ok('회상 옷은 안 이어짐',has(t,'서연','black coat')&&hasnt(t,'서연','raincoat'),wear(t,'서연'));}
 {const r=room(),[s]=r.reply('서연의 엄마가 들어왔다. 서연이 웃었다.',P('move 집','2girls, room',[['서연'],['서연 엄마',{look:'woman, gray hair',outfit:'brown apron'}],["서연 선배",{outfit:''}]]));ok('서연 엄마는 서연이 아님',has(s,'서연 엄마','gray hair','brown apron')&&hasnt(s,'서연 엄마','black hair'),s.characters);}
 for(const [x,y] of [['서연 엄마',1],['서연의 친구',1],["Mina's mother",1],['friend of Mina',1],['美咲の母',1],['서연 선배',0],['이서연',0],['Kael Vance',0],['카엘 공작',0],['엄마',0],['서연 언니',0],['의사',0]])ok(`누구의 누구: ${x}`,(await import('../../src/addon/dialogue.mjs')).ofSomeone(x)===!!y);
}
{ // 인용한 문장과 그 앞뒤를 함께 확인합니다.
 const rooftop=(r,body,outfit,kind,quote=body)=>r.reply(body,P('same','1girl, rooftop',[['서연',{outfit,change:kind?[`${kind} | ${outfit} | ${quote}`]:[]}]]))[0];
 const start=(outfit='school uniform')=>{const r=room();r.reply('서연은 옥상에 나왔다.',P('move 옥상','1girl, rooftop, sunset',[['서연',{outfit}]]));return r;};
 const r=start('pink pajamas');
 const suit=rooftop(r,'서연은 몸에 딱 맞는 남색 정장 차림으로 나왔다.','navy blazer, dress pants','replace');
 ok('정장을 재킷과 바지로 풀어 적어도 반영',has(suit,'서연','navy blazer','dress pants')&&hasnt(suit,'서연','pajamas'),wear(suit,'서연'));
 const stars=rooftop(r,'별이 하나둘 떴다.','red dress','replace','서연은 원피스를 입었다');
 ok('없는 문장을 지어내도 앞 정장 유지',has(stars,'서연','navy blazer','dress pants')&&hasnt(stars,'서연','red dress'),wear(stars,'서연'));
 ok('별이 떴으면 노을 대신 밤',/night/.test(stars.prompt)&&!/sunset/.test(stars.prompt),stars.prompt);
 const still=rooftop(start(),'별이 하나둘 떴다면 좋았을 텐데.');
 ok('별이 뜨길 바라기만 하면 아직 노을',/sunset/.test(still.prompt)&&!/night/.test(still.prompt),still.prompt);
 for(const body of ['서연은 장갑만 갈아입었다.','서연은 벌써 벙어리장갑을 손에 끼운 상태였다.','서연은 두 손을 장갑에 쑤셔 넣었다.','서연은 교복 위에 흰 장갑을 끼웠다.']){
  const s=rooftop(start(),body,'white gloves','replace');
  ok('장갑만 바꿈 · '+body,has(s,'서연','school uniform','white gloves'),wear(s,'서연'));
 }
 const first=rooftop(room(),'서연은 교복 위에 장갑을 꼈다.','white gloves','add');
 ok('처음부터 장갑만 적어도 교복 유지',has(first,'서연','school uniform','white gloves'),wear(first,'서연'));
 for(const body of ['서연은 장갑을 착용하지 않았다.','서연은 장갑을 쓰다듬었다.','민준은 털장갑을 끼워 넣었다.','서연은 장갑을 손에 들었다.','서연은 장갑을 낄 계획이었다.','서연은 장갑을 꼈던 날을 떠올렸다.']){
  const s=rooftop(start(),body,'white gloves','add','장갑을');
  ok('짧게 인용한 부분 밖의 문맥 확인 · '+body,has(s,'서연','school uniform')&&hasnt(s,'서연','gloves'),wear(s,'서연'));
 }
 const poncho=rooftop(start(),'서연은 민트색 판초를 뒤집어쓰고 마당을 나섰다.','mint poncho','add');
 ok('생소한 옷도 실제 문장으로 확인',has(poncho,'서연','school uniform','mint poncho'),wear(poncho,'서연'));
}
{ // 65차 후속: 직접 정한 기준 · 저장된 장면 맞추기
 const choose=(r,state,at=r.chat.length-1)=>{r.chat[at].extra.autopic2.plusBase={id:'p'+Math.random(),...state};},redo=(r,i=r.chat.length-1)=>R.plusRebase(r.chat[i].view.draft,L.plusLinked(r.config,r.chat,i).plusLink,LIB,{chat:r.chat,index:i}),red={state:{label:'카페',place:'cafe',people:['서연'],worn:{서연:{outfit:'red hoodie, black skirt'}}}};
 const wrong=(mes,plan)=>{const r=room();r.reply('서연이 들어왔다.',P('move 카페','1girl, cafe',[['서연',{outfit:'blue dress, white ribbon'}]]));const s=r.reply(mes,plan);return[r,s];};
 let [r,s]=wrong('서연은 웃었다.',P('same','1girl, cafe',[['서연']]));ok('기준을 안 정했으면 저장된 장면 그대로',redo(r)===r.chat.at(-1).view.draft);choose(r,red);let m=redo(r);ok('이어받은 옷만 새 기준으로',wear(m[0],'서연')==='girl, black hair, red hoodie, black skirt, smiling',wear(m[0],'서연'));ok('저장된 초안은 안 바뀜',has(s[0],'서연','blue dress'));ok('맞춘 장면에서도 사람이 고친 것을 알아봄',L.stateOf(m[0],LIB).worn.서연.outfit==='red hoodie, black skirt');
 choose(r,{off:true});m=redo(r);ok('연결을 끊으면 등록된 옷',has(m[0],'서연','school uniform')&&hasnt(m[0],'서연','blue dress'));
 s[0].characters[0].prompt='girl, black hair, green kimono, smiling';choose(r,red);ok('사람이 고친 인물은 그대로',has(redo(r)[0],'서연','green kimono'));
 [r,s]=wrong('서연은 하얀 리본을 풀었다.\n\n서연은 잠옷으로 갈아입었다.\n\n서연은 누웠다.',P('same','1girl, cafe',[['서연',{change:['remove | white ribbon | 하얀 리본을 풀었다']}]],'하얀 리본을 풀었다.')+P('same','1girl, cafe',[['서연',{outfit:'pink pajamas',change:['replace | pink pajamas | 잠옷으로 갈아입었다']}]],'잠옷으로 갈아입었다.')+P('same','1girl, cafe',[['서연']],'서연은 누웠다.'));choose(r,{state:{...red.state,worn:{서연:{outfit:'red hoodie, white ribbon'}}}});m=redo(r);ok('글에서 푼 리본은 새 옷에서도 빠지고, 갈아입은 뒤는 갈아입은 옷',has(m[0],'서연','red hoodie')&&hasnt(m[0],'서연','ribbon')&&has(m[1],'서연','pink pajamas')&&hasnt(m[1],'서연','red hoodie')&&has(m[2],'서연','pink pajamas'),m.map(x=>wear(x,'서연')));
 [r,s]=wrong('다음 날 아침, 서연은 학교에 갔다.',P('newday 교실','1girl, classroom',[['서연']]));choose(r,red);ok('다음 날로 쓴 장면은 그대로',has(redo(r)[0],'서연','school uniform'));
 // 재검토에서 나온 경우
 {const r=room();r.reply('서연과 민준이 카페에 들어왔다.',P('move 카페','1girl, 1boy, cafe',[['서연',{outfit:'blue dress'}],['민준',{outfit:'green jacket, jeans'}]]));r.reply('서연은 차를 마셨다.',P('same','1girl, cafe',[['서연']]),{draw:false});choose(r,{state:{label:'카페',place:'cafe',people:['서연','민준'],worn:{서연:{outfit:'red hoodie'},민준:{outfit:'black suit'}}}});const view=r.chat.at(-1).view;r.draw(view,redo(r)[0]);const [x]=r.reply('민준이 웃었다.',P('same','1boy, cafe',[['민준']]));ok('그림에 안 나온 사람도 다음 답변에서 기준의 옷',has(x,'민준','black suit')&&hasnt(x,'민준','green jacket'),wear(x,'민준'));}
 {const r=room();r.reply('서연이 앉았다.',P('move 카페','1girl, cafe',[['서연',{outfit:'blue dress'}]]));r.reply('서연은 하얀 원피스로 갈아입었다.',P('same','1girl, cafe',[['서연',{outfit:'white sundress',change:['replace | white sundress | 하얀 원피스로 갈아입었다']}]]),{draw:false});choose(r,red);const made=redo(r);ok('옷이 그대로여도 기준 표시는 적힘(콘티)',!made.plusChanged&&made.plusPinned&&!!made[0].plusLink.pin);r.draw(r.chat.at(-1).view,made[0]);const [x]=r.reply('서연이 웃었다.',P('same','1girl, cafe',[['서연']]));ok('갈아입은 뒤의 다음 답변',has(x,'서연','white sundress'),wear(x,'서연'));}
 {const r=room();r.reply('서연이 앉았다.',P('move 카페','1girl, cafe',[['서연',{outfit:'blue dress'}]]));r.reply('서연은 웃었다.',P('same','1girl, cafe',[['서연']]));choose(r,red);const at=r.chat.length-1;ok('스와이프: AI에게 말한 기준 = 읽는 기준',L.plusLinked(r.config,r.chat,L.upcomingIndex(r.chat,'swipe'),false).plusLink.pin===L.plusLinked(r.config,r.chat,at).plusLink.pin);ok('재생성(답변이 지워짐)은 적힌 기준을 안 봄',!L.plusLinked(r.config,r.chat,L.upcomingIndex(r.chat,'regenerate'),true).plusLink.chosen);}
 // 그 기준으로 그린 그림이 생기면 그다음은 그 그림에서
 [r,s]=wrong('서연은 웃었다.',P('same','1girl, cafe',[['서연']]));choose(r,red);m=redo(r);ok('그리기 전에는 직접 정한 기준',r.base().pinned===true);const slot=r.draw(r.chat.at(-1).view,m[0]);ok('그린 뒤에는 그 그림에서 자동',!r.base().pinned&&r.base().worn.서연.outfit==='red hoodie, black skirt');slot.deleted=true;ok('그 그림을 지우면 다시 직접 정한 기준',r.base().pinned===true);
 s=r.reply('서연은 걸었다.',P('same','1girl, cafe',[['서연']]))[0];ok('다음 답변도 직접 정한 옷',has(s,'서연','red hoodie'));delete r.chat[1].extra.autopic2.plusBase;ok('자동으로 되돌리면 저장된 장면도 자동 기준으로',has(redo(r)[0],'서연','blue dress'),wear(redo(r)[0],'서연'));
}
(await import('./outfit-cases.mjs')).checkOutfitStories({room,P,ok});
}
(await import('./japanese-cases.mjs')).checkJapanese({room,P,wear,ok});
if(v||process.env.DIFF)for(const d of differ)console.log('다름',JSON.stringify(d));ok(`기준을 바꿔 맞춘 옷 = 새로 읽은 옷 (${same}/${same+differ.length})`,!differ.length);
console.log(bad?`실패 ${bad} / ${n}`:`PASS ${n}`);process.exit(bad?1:0);
