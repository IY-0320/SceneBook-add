// 67차: 인물로 저장 미리 나누기 · 이름 겹침 · 콘티 인원수. node notes/test-kit/unit-people.mjs   (AI · 안라스 없음)
globalThis.document={addEventListener(){},createElement:()=>({style:{},classList:{add(){}},append(){},setAttribute(){},dataset:{}}),head:{append(){}},querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null};globalThis.window=globalThis;
globalThis.SillyTavern={getContext:()=>({extensionSettings:{},name1:'나리',chat:[]})};
const R='../../src/addon/';
const P=await import(R+'save-person.mjs'),S=await import(R+'people-store.mjs'),E=await import(R+'episode.mjs'),C=await import(R+'count-tags.mjs');
let bad=0,n=0;const eq=(name,a,b)=>{n++;const x=JSON.stringify(a),y=JSON.stringify(b);if(x!==y){bad++;console.log('FAIL',name,x,'!=',y);}};
// 인물로 저장
const cast=(prompt)=>{const l=P.castOf({scene:{characters:[{name:'A',prompt}]}})[0].looks[0];return[l.appearance,l.outfit,l.rest.length];};
eq('나눔',cast('1girl, short brown hair, ponytail, brown eyes, freckles, glasses, black leather jacket, grey turtleneck sweater, black jeans, smile, holding cup, looking at viewer, mystery thing'),['1girl, short brown hair, ponytail, brown eyes, freckles, glasses','black leather jacket, grey turtleneck sweater, black jeans',13]);
eq('벗은 상태',cast('boy, black hair, nude, towel, wet'),['boy, black hair','',5]);
eq('모두 모름',cast('smile, sitting'),['','',2]);
const sp=P.castOf({scene:{characters:[{name:'A',prompt:'girl, red hair, white dress, smile',plusLook:{look:'girl, red hair',outfit:'white dress'}}]}})[0].looks[0];eq('기록 있으면 그대로',[sp.split,sp.guessed,sp.rest],[true,false,['smile']]);
// 이름 겹침
const d=(id,name,more={})=>({id,name,...more}),names=r=>r.library.map(x=>`${x.id}:${x.name}`).join(),h=r=>r.held.map(x=>`${x.id}>${x.name}|${x.old}|${x.cleared}`).join();
let r=S.plusNamed([d(1,'서연'),d(2,'민준')],[d(1,'서연'),d(2,'민준')]);eq('보통',[names(r),h(r)],['1:서연,2:민준','']);
r=S.plusNamed([d(3,'서연'),d(1,'서연',{outfit:'x'}),d(2,'민준')],[d(1,'서연'),d(2,'민준')]);eq('새 인물 겹침',[names(r),h(r)],['1:서연,2:민준','3>서연||false']);
r=S.plusNamed([d(1,'서연'),d(2,'서연',{outfit:'x'})],[d(1,'서연'),d(2,'민준')]);eq('이름 바꾸다 겹침',[names(r),h(r),r.library[1].outfit],['1:서연,2:민준','2>서연|민준|false','x']);
r=S.plusNamed([d(1,''),d(2,'서연')],[d(1,'서연'),d(2,'민준')]);eq('지운 이름을 다른 인물이',[names(r),h(r)],['1:서연,2:민준','2>서연|민준|true']);
r=S.plusNamed([d(1,'민준'),d(2,'서연')],[d(1,'서연'),d(2,'민준')]);eq('서로 바꿈',[names(r),h(r)],['1:민준,2:서연','']);
r=S.plusNamed([d(1,'민준'),d(2,'민준'),d(3,'서연')],[d(1,'서연'),d(2,'민준')]);eq('이어서 겹침',[names(r),h(r)],['1:서연,2:민준','1>민준|서연|false,3>서연||false']);
r=S.plusNamed([d(5,'새'),d(6,'새'),d(7,'')],[]);eq('새 인물 둘',[names(r),h(r)],['5:새','6>새||false']);
for(let i=0;i<20000;i++){const N=['a','b','c','d',''],s=[1,2,3,4].filter(()=>Math.random()<.7),sv=s.map((id,k)=>d(id,N[k])),dr=[1,2,3,4,5,6].filter(()=>Math.random()<.8).map(id=>d(id,N[Math.random()*5|0])),q=S.plusNamed(dr,sv),nm=q.library.map(x=>x.name);if(new Set(nm).size!==nm.length||nm.some(x=>!x)||sv.some(x=>dr.some(y=>y.id===x.id)&&!q.library.some(y=>y.id===x.id))){bad++;console.log('FAIL 무작위',JSON.stringify([dr,sv,q]));break;}}n++;
// 인원수
const boy=x=>({name:x,prompt:'boy, black hair'}),girl=x=>({name:x,prompt:'girl, brown hair'}),page=(prompt,...c)=>({prompt,characters:[],page:{panels:c.map((l,i)=>({text:'p'+i,characters:l}))},plusSpan:{panels:[]},plusEp:{no:1}});
let g=page('1girl, 2boys, outdoors',[boy('A')],[girl('C'),boy('A')],[boy('B')]);E.dropPanel(g,2);eq('칸 삭제',g.prompt,'1girl, 1boy, outdoors');
g=page('1girl, 3boys, outdoors',[boy('A')],[girl('C')],[boy('B')]);E.dropPanel(g,2);eq('엑스트라 있으면 그대로',g.prompt,'1girl, 3boys, outdoors');
g=page('1girl, 2boys, outdoors',[boy('A')],[girl('C'),boy('A'),boy('B')]);E.dropPerson(g,1,2);eq('인물 빼기',g.prompt,'1girl, 1boy, outdoors');
g=page('2boys, outdoors',[boy('A')],[boy('A'),boy('B')]);g.page.panels[1].text='2boys, hug';E.dropPerson(g,1,1);eq('칸 글도',[g.page.panels[1].text,g.prompt],['1boy, hug','1boy, outdoors']);
const plan={pages:[page('1boy, room',[boy('A')],[boy('A')]),page('1girl, 1boy, room',[girl('C')],[boy('A')],[boy('A')])]};plan.pages[1].plusEp={no:2};E.movePanel(plan,1,-1);eq('앞 장으로',plan.pages.map(x=>x.prompt),['1girl, 1boy, room','1boy, room']);eq('옮긴 칸 글',plan.pages[0].page.panels[2].text,'p0');E.movePanel(plan,0,1);eq('되돌리면 그대로',plan.pages.map(x=>x.prompt),['1boy, room','1girl, 1boy, room']);
eq('모르는 성별',C.refitCount('1girl, 1boy',[{prompt:'tall'},boy('A')],[boy('A')]),'1girl, 1boy');eq('모두 빠짐',C.refitCount('1boy, room',[boy('A')],[]),'room');
console.log(n,'개 · 실패',bad);
