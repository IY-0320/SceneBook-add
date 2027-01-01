// 65차: 만화 · 웹툰 칸 되살리기와 콘티 문단 범위. node notes/test-kit/unit-pages.mjs [-v]   (AI · 안라스 없음)
globalThis.document??={addEventListener(){},createElement:()=>({style:{},classList:{add(){}},append(){},setAttribute(){},dataset:{}}),head:{append(){}},querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null,hidden:false,visibilityState:'visible'};globalThis.window??=globalThis;
globalThis.SillyTavern={getContext:()=>({extensionSettings:{},name1:'나리',chat:[]})};
const I=await import('../../src/injection.mjs'),T=await import('../../src/plan-text.mjs'),X=await import('../../src/context.mjs'),E=await import('../../src/addon/episode.mjs'),R=await import('../../src/addon/page-rescue.mjs');
let bad=0,n=0;const v=process.argv.includes('-v'),ok=(name,pass,more='')=>{n++;if(!pass)bad++;if(!pass||v)console.log(pass?'ok  ':'FAIL',name,more===''?'':typeof more==='string'?more:JSON.stringify(more));},eq=(name,a,b)=>ok(name,JSON.stringify(a)===JSON.stringify(b),[a,b]);
const LIB=[{id:'a',name:'서연',appearance:'girl, black hair',outfit:'school uniform',profiles:[]},{id:'b',name:'민준',appearance:'boy, brown hair',outfit:'white shirt',profiles:[]}],CFG={model:'nai-diffusion-5-full',maxScenes:6,placement:'inline',playerMode:'auto',library:LIB,pageFormat:'webtoon',panelCount:0,fixedScenes:0};
const src=Array.from({length:8},(_,i)=>`${i+1}번째 일이 일어났다.`).join('\n\n'),errs=[];
const read=(value,more={})=>{errs.length=0;try{return I.injectedScenes(typeof value==='string'?T.parsePlanText(value).value:value,src,{...CFG,...more},{onInvalid:e=>errs.push(e)});}catch(e){errs.push(e.message);return[];}},shape=list=>list.map(s=>s.page?.panels.length??0),flat=(prompt,who='서연',o={})=>({camera:'from side',prompt,characters:[{name:who,action:who==='서연'?'girl, walking':'boy, walking'}],...o}),P=(text,o={})=>({text,characters:[{name:'서연',action:'girl, sitting'}],...o});
{ // 칸이 아예 없음
 let r=read({scenes:[flat('cafe'),flat('cafe, window'),flat('street','민준')]});eq('삽화 셋으로 온 답을 한 장 3칸으로',shape(r),[3]);ok('칸 글에 구도와 다른 배경',/from side/.test(r[0].page.panels[0].text)&&/street/.test(r[0].page.panels[2].text)&&!/street/.test(r[0].prompt),[r[0].prompt,r[0].page.panels.map(p=>p.text)]);eq('사람도 칸마다',r[0].page.panels.map(p=>p.characters[0].name),['서연','서연','민준']);
 eq('일곱 개는 4 · 3',shape(read({scenes:Array.from({length:7},()=>flat('cafe'))})),[4,3]);eq('다섯 개는 3 · 2',shape(read({scenes:Array.from({length:5},()=>flat('cafe'))})),[3,2]);eq('고른 칸 수대로',shape(read({scenes:Array.from({length:6},()=>flat('cafe'))},{panelCount:3})),[3,3]);
 r=read({scenes:[flat('cafe')]});ok('하나뿐이면 그리지 않음(삽화로 안 바꿈)',!r.length&&/칸이 없어/.test(errs.join()),errs);r=read({scenes:[flat('cafe')]},{pageFormat:'single'});eq('삽화 설정은 그대로',shape(r),[0]);
 r=read({scenes:[{prompt:'cafe',panels:[P('a'),P('b')]},flat('street')]});ok('칸 있는 장만 그림',r.length===1&&errs.length===1,[shape(r),errs]);r=read({scenes:[{prompt:'cafe',panels:[P('a'),P('b')]},flat('street'),flat('park')]});eq('칸 없는 둘은 묶음',shape(r),[2,2]);
 eq('줄 형식 장면 둘',shape(read('scene\nprompt: cafe\nchar: 서연\naction: girl\nscene\nprompt: street\nchar: 서연\naction: girl')),[2]);
}
{ // 다른 모양
 eq('panel_1 · panel_2',shape(read({scenes:[{prompt:'cafe',panel_1:P('a'),panel_2:P('b'),panel_3:P('c')}]})),[3]);eq('page.panels',shape(read({scenes:[{prompt:'cafe',page:{panels:[P('a'),P('b')]}}]})),[2]);eq('pages 여러 장',shape(read({scenes:[{prompt:'cafe',pages:[{panels:[P('a'),P('b')]},{panels:[P('c'),P('d'),P('e')]}]}]})),[2,3]);
 const r=read({scenes:[{prompt:'cafe, sunset. Panel 1: wide shot, 서연 enters. Panel 2: close-up, 민준 waves. Panel 3: both sit',characters:[{name:'서연',action:'girl'},{name:'민준',action:'boy'}]}]});eq('글 안의 Panel 1:',shape(r),[3]);ok('공통 배경만 남음',!/Panel|wide/.test(r[0].prompt)&&/sunset/.test(r[0].prompt),r[0].prompt);eq('이름 적힌 칸에만',r[0].page.panels.map(p=>p.characters.map(c=>c.name).join()),['서연','민준','']);
 ok('panel 하나 이야기는 안 나눔',!read({scenes:[{prompt:'a wooden panel: brown, cafe',characters:[]}]}).length);
}
{ // 1칸
 eq('1칸짜리 여섯 장은 묶음',shape(read({scenes:Array.from({length:6},(_,i)=>({prompt:'cafe',panels:[P('p'+i)]}))})),[3,3]);eq('정확히 6장이면 6장 그대로',shape(read({scenes:Array.from({length:6},(_,i)=>({prompt:'cafe',panels:[P('p'+i)]}))},{plusEpisode:{count:6,from:1,to:8}})),[1,1,1,1,1,1]);eq('정확히 2장이면 2장',shape(read({scenes:Array.from({length:4},(_,i)=>({prompt:'cafe',panels:[P('p'+i)]}))},{plusEpisode:{count:2,from:1,to:8}})),[2,2]);
 eq('섞여 있으면 AI가 고른 1칸으로',shape(read({scenes:[{prompt:'cafe',panels:[P('a'),P('b'),P('c')]},{prompt:'sky',panels:[P('d')]}]})),[3,1]);eq('1칸 한 장만 오면 그대로',shape(read({scenes:[{prompt:'sky',panels:[P('d')]}]})),[1]);
 const r=read({scenes:[1,2].map(i=>({prompt:i===1?'cafe':'street, night',from:i,to:i,panels:[P('p'+i,{blocks:[i],quote:`${i}번째 일이`})]}))});ok('순서 · 배경 · 글이 그대로',r[0].page.panels[0].text==='1girl, p1'&&/^1girl, street, night, p2$/.test(r[0].page.panels[1].text),r[0].page.panels.map(p=>p.text));
}
{ // 고쳐 쓰기 · 형식 바꾸기는 장면 수를 안 바꿈
 const list=[flat('a'),flat('b')];ok('고쳐 쓰기',R.plusRescue(list,CFG,{existing:[{},{}]}).length===2);ok('형식 바꾸기',R.plusRescue([flat('a')],{...CFG,plusFocus:{after:1}}).length===1);ok('원본은 안 바뀜',!list[0].panels);
}
{ // 콘티 문단 범위
 const B=X.illustrationBlocks(src),page=(raw)=>({page:{panels:raw.panels.map(p=>({...p}))},plusSpan:E.readSpan(raw,B),plusEp:{no:1}}),check=(...pages)=>E.checkEpisode({pages,count:0},B);
 const all=[1,2,3,4,5,6,7,8],same={prompt:'x',from:1,to:8,panels:[P('a',{blocks:all}),P('b',{blocks:all}),P('c',{blocks:all})]};let g=page(same);eq('같은 범위를 칸마다: 다 들어감',[check(g).covered,check(g).unsure.length],[8,0]);E.dropPanel(g,1);eq('칸을 지우면 확인 필요',[check(g).covered,check(g).unsure.length,check(g).missing.length],[0,8,0]);
 g=page({prompt:'x',from:1,to:8,panels:[P('a',{blocks:[1,2]}),P('b'),P('c')]});eq('일부만 번호: 없다고 하지 않음',[check(g).missing.length,check(g).covered],[0,8]);E.dropPanel(g,2);eq('번호 없는 칸을 지우면 그만큼 확인 필요',[check(g).covered,check(g).unsure,check(g).missing],[2,[3,4,5,6,7,8],[]]);
 g=page({prompt:'x',from:1,to:8,panels:[P('a',{blocks:[1,2]}),P('b')]});E.dropPanel(g,0);ok('번호 있는 칸을 지우면 그 문단은 빠짐',check(g).missing.join()==='1,2',check(g));g=page({prompt:'x',panels:[P('a',{blocks:[1]}),P('b')]});eq('범위도 안 적었으면 빠진 것으로',check(g).missing.length,7);
 g=page({prompt:'x',panels:[P('a',{blocks:[3]}),P('b',{blocks:[3]})]});E.dropPanel(g,0);ok('한 문단을 두 칸에 나눈 것은 그대로',!check(g).missing.includes(3));
 ok('고른 칸 수와 다르면 적음',/고른 칸 수 4칸/.test(E.checkEpisode({pages:[g],panelCount:4},B).notes.join()));
}
console.log(bad?`실패 ${bad} / ${n}`:`PASS ${n}`);process.exit(bad?1:0);
