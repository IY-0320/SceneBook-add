// 65차: 장면 이어 가기 계산(옷 · 배경 · 여러 명 · 기준 그림). node notes/test-kit/unit-link.mjs [-v]   (AI · 안라스 없음)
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
            scenes.forEach((s,i)=>{if(draw===true||Array.isArray(draw)&&draw.includes(i))this.draw(view,s);});m.view=view;if(process.env.DBG)console.log(mes.slice(0,30),JSON.stringify(scenes.at(-1)?.plusLink?.worn));return scenes;
        },
        draw(view,s,o={}){const slot={id:crypto.randomUUID(),anchor:{index:s.after??0},versions:[{id:crypto.randomUUID(),url:'/user/images/x.png',plusLink:structuredClone(s.plusLink),plainScene:structuredClone({...s,plusLink:undefined}),...(s.page?{pageScene:structuredClone({...s,plusLink:undefined})}:{}),...o.job}],selected:0,...o.slot};view.slots.push(slot);return slot;},
        rule(f='text'){return L.linkRule(L.plusLinked(config,chat,chat.length),f);},base(){return L.linkBase(chat,chat.length,LIB);}};
}
const P=(link,prompt,people,quote='')=>`scene\n${link?`link: ${link}\n`:''}camera: from side\nprompt: ${prompt}\n${quote?`quote: ${quote}\n`:''}${people.map(([name,o={}])=>`char: ${name}\n${o.look?`appearance: ${o.look}\n`:''}${o.outfit?`outfit: ${o.outfit}\n`:''}${o.profile?`profile: ${o.profile}\n`:''}${(o.change??[]).map(c=>`change: ${c}\n`).join('')}action: ${o.action??'girl, smiling'}\n`).join('')}`;
const wear=(s,name)=>s.characters.find(c=>c.name===name)?.prompt??'(없음)',has=(s,name,...x)=>x.every(t=>wear(s,name).includes(t)),hasnt=(s,name,...x)=>!x.some(t=>wear(s,name).includes(t));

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
console.log(bad?`실패 ${bad} / ${n}`:`PASS ${n}`);process.exit(bad?1:0);
