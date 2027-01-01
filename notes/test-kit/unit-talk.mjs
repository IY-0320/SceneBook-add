// 65차: 말풍선 대사(읽기 · 원문 찾기 · 조용히 채우기). node notes/test-kit/unit-talk.mjs [-v]   (AI · 안라스 없음)
globalThis.document??={addEventListener(){},createElement:()=>({style:{},classList:{add(){}},append(){},setAttribute(){},dataset:{}}),head:{append(){}},querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null,hidden:false,visibilityState:'visible'};globalThis.window??=globalThis;
globalThis.SillyTavern={getContext:()=>({extensionSettings:{},name1:'나리',chat:[]})};
const D=await import('../../src/addon/dialogue.mjs'),I=await import('../../src/injection.mjs'),M=await import('../../src/comic.mjs'),T=await import('../../src/plan-text.mjs'),X=await import('../../src/context.mjs'),F=await import('../../src/addon/dialogue-fill.mjs'),E=await import('../../src/addon/episode.mjs');
let bad=0,n=0;const v=process.argv.includes('-v'),ok=(name,pass,more='')=>{n++;if(!pass)bad++;if(!pass||v)console.log(pass?'ok  ':'FAIL',name,more===''?'':typeof more==='string'?more:JSON.stringify(more));},eq=(name,a,b)=>ok(name,JSON.stringify(a)===JSON.stringify(b),[a,b]);
const LIB=[{id:'a',name:'서연',appearance:'girl, black hair',outfit:'school uniform',profiles:[]},{id:'b',name:'민준',appearance:'boy, brown hair',outfit:'white shirt',profiles:[]}];
const CFG={model:'nai-diffusion-5-full',maxScenes:6,placement:'inline',playerMode:'auto',library:LIB,pageFormat:'comic',speechBubbles:true,width:832,height:1216,style:'',negative:'lowres',quality:true};
const read=(value,source,more={})=>I.injectedScenes(typeof value==='string'?T.parsePlanText(value).value:value,source,{...CFG,...more},{onInvalid:e=>console.log('  읽기 오류',e)}),lines=s=>M.pageLines(s.page).map(x=>`${x.panel+1}:${x.name}:${x.text}`),sent=(s,more={})=>M.compilePage(s,{...CFG,...more}).scene;
const P=(...c)=>({text:'medium shot',characters:c}),page=(...panels)=>({scenes:[{prompt:'cafe',panels}]}),S=(line,o={})=>({name:'서연',action:'girl, smiling',...(line===undefined?{}:{line}),...o}),J=(line,o={})=>({name:'민준',action:'boy, standing',...(line===undefined?{}:{line}),...o});
const src='서연이 웃었다. "응, 여기 있어."\n\n"이 책 찾았어?" 민준이 물었다.';

{ // 저장된 글은 예전과 똑같이 나뉘고 붙음
 const old=/,?\s*speech bubble,?\s*Text:\s*([\s\S]*?)\s*$/i;for(const t of ['girl, smiling, speech bubble, Text: 응, 여기 있어.','girl, speech bubble Text: 大丈夫 [ko: 괜찮아]','girl, smiling','speech bubble, Text: hi, sitting']){const m=t.match(old),r=D.splitTalk(t);eq('예전과 같음: '+t,[r.tags,r.line],[m?t.slice(0,m.index).trim():t,m?.[1]??'']);if(m&&r.tags)eq('다시 붙여도 같음',D.joinTalk(r.tags,r.line),t.replace('bubble Text','bubble, Text'));}
 eq('생각 풍선',D.splitTalk('girl, thought bubble, Text: 왜지?'),{tags:'girl',line:'왜지?',voice:'thought'});
}
{ // AI가 적는 여러 모양
 const go=(name,p,want)=>{const [s]=read(page(...[].concat(p)),'글이다.');eq(name,lines(s),want);const made=sent(s);ok(name+' · 맨 끝',made.characters.every(c=>!/Text:/.test(c.prompt)||/(?:speech|thought) bubble, Text: [^\n]+$/.test(c.prompt))&&!/Text:/.test(made.prompt),[made.prompt.slice(0,200),made.characters.map(c=>c.prompt)]);return[s,made];};
 go('line 칸',P(S('응, 여기 있어.')),['1:서연:응, 여기 있어.']);go('dialogue 칸',P(S(undefined,{dialogue:'여기 있어'})),['1:서연:여기 있어']);go('speech {text}',P(S(undefined,{speech:{text:'여기'}})),['1:서연:여기']);
 go('예전처럼 action 끝',P(S(undefined,{action:'girl, smiling, speech bubble, Text: 응, 여기 있어.'})),['1:서연:응, 여기 있어.']);
 const [,m]=go('대사 뒤에 태그',P(S(undefined,{action:'girl, speech bubble, Text: 응, 여기 있어., sitting, smiling, looking at another'})),['1:서연:응, 여기 있어.']);ok('태그가 그림 쪽으로',/sitting, smiling, looking at another, speech bubble, Text:/.test(m.characters[0].prompt),m.characters[0].prompt);
 go('따옴표 대사 뒤 태그',P(S(undefined,{action:'girl, speech bubble, Text: "Yes, here.", sitting'})),['1:서연:Yes, here.']);go('말풍선 with text',P(S(undefined,{action:'girl, smiling, speech bubble with text: 여기'})),['1:서연:여기']);go('Text만',P(S(undefined,{action:'girl, smiling, Text: 여기 있어'})),['1:서연:여기 있어']);
 go('괄호 친 말풍선',P(S(undefined,{action:'girl, {{speech bubble}}, Text: 여기'})),['1:서연:여기']);go('쉼표 든 대사는 안 자름',P(S('그래, OK')),['1:서연:그래, OK']);go('action 속 쉼표 대사',P(S(undefined,{action:'girl, speech bubble, Text: 그래, OK'})),['1:서연:그래, OK']);
 go('대문자 낱말이 든 대사',P(S(undefined,{action:'girl, speech bubble, Text: 오늘은 LP, CD 둘 다 샀어'})),['1:서연:오늘은 LP, CD 둘 다 샀어']);go('태그 같은 영어 대사',P(S('no text, smiling, 1girl')),['1:서연:no text, smiling, 1girl']);
 go('한 사람이 두 마디',P(S(undefined,{action:'girl, speech bubble, Text: 응. speech bubble, Text: 여기 있어.'})),['1:서연:응. 여기 있어.']);go('두 마디 목록',P(S(['응.','여기 있어.'])),['1:서연:응. 여기 있어.']);
 go('칸 글에 적은 대사',{text:'close-up, speech bubble, Text: 여기',characters:[S()]},['1:서연:여기']);go('칸 글이 없어도 두 번 안 보냄',{characters:[S(undefined,{action:'girl, smiling, speech bubble, Text: 여기 있어'})]},['1:서연:여기 있어']);
 go('panel.dialogue 이름',{...P(S(),J()),dialogue:[{speaker:'민준',line:'찾았어?'},{speaker:'서연',text:'응.'}]},['1:서연:응.','1:민준:찾았어?']);go('panel.dialogue 글',{...P(S(),J()),dialogue:['민준: 찾았어?']},['1:민준:찾았어?']);go('주인 모르는 대사는 안 지음',{...P(S(),J()),dialogue:'누구지?'},[]);
 go('없음이라고 적음',P(S('none'),J('없음')),[]);go('말줄임표는 말풍선으로',P(S('…')),['1:서연:…']);go('특수문자',P(S('{{가자}} | 1.2::빨리:: [응]')),['1:서연:가자 1.2:빨리: (응)']);go('줄바꿈',P(S('응,\n여기')),['1:서연:응, 여기']);go('따옴표 안 따옴표',P(S('"그가 \'운명\'이래"')),["1:서연:그가 '운명'이래"]);
 const [k,km]=go('한국어 번역',P(S('大丈夫？ [ko: 괜찮아?]')),['1:서연:大丈夫？']);eq('번역 짝',M.pageLines(k.page)[0].ko,'괜찮아?');ok('번역은 안 보냄',!/ko:|괜찮아/.test(JSON.stringify([km.prompt,km.characters])),[km.prompt,km.characters]);go('번역 뒤 태그',P(S(undefined,{action:'girl, speech bubble, Text: 大丈夫 [ko: 괜찮아], blushing'})),['1:서연:大丈夫']);
 const [,th]=go('생각',P(S('왜지?',{voice:'thought'})),['1:서연:왜지?']);ok('생각 풍선으로',/thought bubble, Text: 왜지\?$/.test(th.characters[0].prompt));
 const [,male]=go('남자 대사의 낱말을 안 지움',P(J('You look cute, feminine, right?')),['1:민준:You look cute, feminine, right?']);
 const t=read('scene\nprompt: cafe\npanel: medium shot\nchar: 서연\naction: girl, smiling\npos: 0.3, 0.5\nline: 응, 여기 있어.\nchar: 민준\naction: boy\ndialogue: 찾았어?\npanel: close-up\nchar: 서연\naction: girl, thinking\nvoice: thought\nline: 왜지?\npanel: wide\ndialogue: 민준: 가자\nchar: 민준\naction: boy, walking','글이다.');eq('줄 형식',lines(t[0]),['1:서연:응, 여기 있어.','1:민준:찾았어?','2:서연:왜지?','3:민준:가자']);
 const q=read(page(P(S('응.'))),'글이다.',{speechBubbles:false});ok('꺼도 AI가 쓴 대사는 안 지움',lines(q[0]).length===1&&!/speech bubble|(?:^|, )text\b/i.test(sent(q[0],{speechBubbles:false}).negative));
}
{ // 지시문
 const a=M.pageRules(CFG),b=M.pageRules(CFG,'json'),c=M.pageRules({...CFG,speechBubbles:false}),d=M.pageRules({...CFG,bubbleTranslate:true});ok('꼭 넣으라는 말',/DIALOGUE IS PART/.test(a)&&/"line:" line/.test(a)&&!/may carry/.test(a));ok('JSON 모양',/"line":"what/.test(b)&&/"line" field/.test(b));ok('끄면 예전 글',/Plan no dialogue/.test(c)&&!/DIALOGUE/.test(c)&&!/"line"/.test(M.pageRules({...CFG,speechBubbles:false},'json')));ok('번역 부탁',/\[ko: <Korean line>\]/.test(d));
}
{ // 원문 대사 찾기
 const B=X.illustrationBlocks,sure=s=>D.spokenIn(B(s)).filter(x=>x.sure).length;
 for(const [s,w]of [['"이 책 찾았어?" 민준이 물었다.',1],['“응.” 서연이 웃었다.',1],['그는 "안녕"이라고 말했다.',1],['"괜찮아"라고 말했다.',1],['「大丈夫？」と彼は言った。',1],['"Are you okay?" he asked.',1],['"I know," she said.',1],['«Bonjour.» dit-il.',1],['“你还好吗？”他问。',1],['민준: "가자"',1],
  ['그는 "운명"이라는 말을 싫어했다.',0],['"검은 늑대"의 깃발이 걸려 있었다.',0],['그녀는 "영웅"이 되고 싶었다.',0],['책장에는 『설국』이 꽂혀 있었다.',0],['비가 온다. 서연은 걸었다.',0],['*그녀가 웃으며 걸어온다.*',0],["'이상하네.' 서연은 생각했다.",0],["It's fine and he doesn't care.",0],['간판에는 "영업 중"이라고 적혀 있었다.',0],['편지에는 "미안해."라고 적혀 있었다.',0],['"이상하네." 서연은 속으로 생각했다.',0],['글이다.\n\n```\n기분: "좋음!"\n```',0]])eq('말인지: '+s.slice(0,26),sure(s),w);
 const people=[{key:'서연',names:['서연']},{key:'민준',names:['민준']},{key:'Kael',names:['Kael']},{key:'Mina',names:['Mina']},{key:'ハル',names:['ハル']}],who=s=>{const b=B(s),x=D.spokenIn(b)[0];return D.speakerOf(x,b.find(y=>y.index===x.block),people);};
 for(const [s,w]of [['"이 책 찾았어?" 민준이 물었다.','민준'],['서연이 고개를 들었다. "응, 여기."','서연'],['"민준아, 여기야."',''],['"여기야." 서연이 민준을 보며 말했다.','서연'],['"여기야." 그녀가 민준을 보며 말했다.',''],['"여기야." 민준의 말에 서연이 놀랐다.',''],['"야!" 서연이 돌아보았다.',''],['서연과 민준은 마주 보았다. "가자."','민준'],['민준: "가자."','민준'],['"Are you okay?" Kael asked Mina.','Kael'],['"Hey," said Mina.','Mina'],['"Hey." Kael\'s hand shook.',''],['「行こう。」ハルは言った。','ハル'],['"가자." 민준이 말했다. 서연이 웃었다.','민준'],['"안녕."\n서연이 웃었다.','']])if(!/마주/.test(s))eq('누가: '+s.slice(0,30),who(s),w);
 eq('긴 말은 문장 하나만',D.shortLine('정말이지 너는 왜 항상 이렇게 늦게 오는 거야? 내가 얼마나 기다렸는지 알아? 배고파 죽겠어.'),'정말이지 너는 왜 항상 이렇게 늦게 오는 거야?');eq('짧은 말은 그대로',D.shortLine('응, 여기.'),'응, 여기.');
}
{ // 빠진 대사 채우기
 let [s]=read(page(P(S(),J()),P(S(),J())),src);eq('누가 말했는지 분명하면 채움',lines(s),['1:서연:응, 여기 있어.','2:민준:이 책 찾았어?']);ok('채운 것도 맨 끝',sent(s).characters.filter(c=>/speech bubble, Text: [^\n]+$/.test(c.prompt)).length===2);
 [s]=read(page(P(S('응.'),J()),P(S(),J())),src);eq('AI가 하나라도 넣었으면 손대지 않음',lines(s),['1:서연:응.']);
 [s]=read(page(P(S(),J()),P(S(),J())),'"가자."\n\n"그래."');eq('누구 말인지 모르면 안 넣음',lines(s),[]);[s]=read(page(P(S()),P(S())),'"가자." 민준이 말했다.');eq('그림에 없는 사람의 말은 안 넣음',lines(s),[]);
 [s]=read(page(P(S(),J())),src,{speechBubbles:false});eq('꺼 두면 안 넣음',lines(s),[]);[s]=read(page(P(S(),J())),'서연은 "운명"이라는 말을 좋아했다.');eq('강조한 낱말은 안 넣음',lines(s),[]);
 [s]=read(page(P(S('이 책 찾았어?'),J()),P(S(),J())),src);eq('남의 말을 준 것은 주인에게',lines(s),['1:민준:이 책 찾았어?']);[s]=read(page(P(S('책 찾았니?'),J())),src);eq('바꿔 쓴 말은 안 옮김',lines(s),['1:서연:책 찾았니?']);
 const B=(b,...c)=>({...P(...c),blocks:[b]}),two={scenes:[{prompt:'cafe',after:1,panels:[B(1,S(),J()),B(1,S())]},{prompt:'street',after:3,panels:[B(2,J(),S()),B(3,S('가자.'))]}]},long='서연이 웃었다. "응, 여기 있어."\n\n"이 책 찾았어?" 민준이 물었다.\n\n"가자." 서연이 말했다.';const r=read(two,long);eq('한 장만 대사가 없으면 그 장만',r.map(lines),[['1:서연:응, 여기 있어.'],['2:서연:가자.']]);
 const dup=read({scenes:[{prompt:'a',panels:[B(1,S()),B(2,S())]},{prompt:'b',panels:[B(1,S('응, 여기 있어.')),B(2,S())]}]},long);eq('다른 장에 이미 쓴 말은 다시 안 씀',dup.map(lines),[[],['1:서연:응, 여기 있어.']]);
 [s]=read({scenes:[{prompt:'cafe',panels:[B(2,S(),J()),B(1,S())]}]},long);ok('칸의 문단에 있는 말만',lines(s).every(x=>x==='1:민준:이 책 찾았어?'||x==='2:서연:응, 여기 있어.'),lines(s));
 const multi='"하나." 서연이 말했다.\n\n"둘." 민준이 말했다.\n\n"셋." 서연이 말했다.\n\n"넷." 민준이 말했다.';[s]=read(page(P(S(),J()),P(S(),J()),P(S(),J()),P(S(),J())),multi);eq('여러 마디는 이야기 순서대로',lines(s),['1:서연:하나.','2:민준:둘.','3:서연:셋.','4:민준:넷.']);
 const t=F.talkFiller({...CFG},X.illustrationBlocks(src),[{}],{direction:'대사 없이 그려 줘'}),z=read(page(P(S(),J())),'글.')[0];t(z,page(P(S(),J())).scenes[0]);eq('대사 없이 부탁하면 안 채움',lines(z),[]);
 const again=F.talkFiller({...CFG},X.illustrationBlocks(src),[{}],{existing:[{page:{panels:[{}]}}]});again(z,{});eq('이미 있는 만화를 고칠 때는 안 채움',lines(z),[]);
 const plan={bubbles:true,format:'comic',pages:read({scenes:[{prompt:'a',panels:[B(1,S('응.')),B(1,S())]},{prompt:'b',panels:[B(2,S()),B(2,S())]}]},long)};plan.pages.forEach((x,i)=>x.plusSpan={panels:[{blocks:[i+1],quote:'',beat:''}]});ok('콘티의 한 줄',/대사 1개\(원문 대사 약 3개\)\. 2장은/.test(F.talkNote(plan,X.illustrationBlocks(long))),F.talkNote(plan,X.illustrationBlocks(long)));eq('끄면 없음',F.talkNote({...plan,bubbles:false},X.illustrationBlocks(long)),'');
}
{ // 삽화는 그대로
 const [s]=I.injectedScenes({scenes:[{prompt:'1girl, cafe',characters:[{name:'서연',action:'girl, smiling, speech bubble, Text: 응, 여기.'}]}]},src,{...CFG,pageFormat:'single'},{onInvalid(){}});ok('삽화의 글은 건드리지 않음',/smiling, speech bubble, Text: 응, 여기\.$/.test(s.characters[0].prompt),s.characters[0].prompt);
}
console.log(bad?`실패 ${bad} / ${n}`:`PASS ${n}`);process.exit(bad?1:0);
