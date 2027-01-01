// 일본어 채팅 회귀 검사. node notes/test-kit/unit-link.mjs --ja [-v]
// 실제 지시문 읽기부터 그림에 보낼 인물 태그까지 같은 경로로 확인한다.
import { aliases } from '../../src/addon/scene-state.mjs';
import { peopleOf } from '../../src/addon/outfit-proof.mjs';
import { illustrationBlocks } from '../../src/context.mjs';
import { spokenIn, sayerOf } from '../../src/addon/dialogue.mjs';
import { pageLines, compilePage } from '../../src/comic.mjs';

export function checkJapanese({room,P,wear,ok}){
 const base='school uniform',library=['美咲','蓮','ハル','蓮子'].map((name,i)=>({
  id:'ja'+i,name,appearance:i===1?'boy, brown hair':'girl, black hair',outfit:base,profiles:[]
 }));
 const start=(initial=base)=>{
  const r=room({library});
  r.reply('美咲は屋上にいた。',P('move 屋上','1girl, rooftop, sunset',[['美咲',{outfit:initial}]]),{name:'美咲'});
  return r;
 };
 // 본문, AI가 주장한 변경, 태그, 앞 옷, 정답, 근거(생략하면 본문), 시간
 const cases=[
  ['美咲は体にぴったり合った紺色のスーツ姿で現れた。','replace','navy blazer, dress pants','pink pajamas','navy blazer, dress pants'],
  ['美咲は紺色のスーツに着替えた。','replace','navy suit','pink pajamas','navy suit'],
  ['美咲は制服の上から白い手袋をはめた。','add','white gloves',base,base+', white gloves'],
  ['美咲は白い手袋をはめた。','add','white gloves',base,base+', white gloves'],
  ['美咲は手袋だけを取り替えた。','replace','white gloves',base+', black gloves',base+', white gloves'],
  ['美咲は白い手袋をはめなかった。','add','white gloves',base,base],
  ['美咲は明日、白い手袋をはめるつもりだった。','add','white gloves',base,base],
  ['美咲は昨日白い手袋をはめていたことを思い出した。','add','white gloves',base,base],
  ['蓮は白い手袋をはめた。美咲は微笑んだ。','add','white gloves',base,base,'蓮は白い手袋をはめた。'],
  ['美咲は空を見上げた。','replace','red dress',base,base,'美咲は赤いドレスに着替えた。'],
  ['美咲はコートを脱いだ。','remove','black coat',base+', black coat',base],
  ['コートを脱いだ。','remove','black coat',base+', black coat',base],
  ['空に星が一つ、また一つと輝き始めた。','','',base,base,null,'night'],
  ['星がぽつぽつと出始めた。','','',base,base,null,'night'],
  ['夜になった。','','',base,base,null,'night'],
  ['星が見えたらいいのに、と美咲は思った。','','',base,base,null,'sunset'],
  ['美咲は白い手袋をはめている。','add','white gloves',base,base+', white gloves'],
  ['美咲は白い手袋をはめていた。','add','white gloves',base,base+', white gloves'],
  ['美咲は白い手袋をはめるかどうか迷ったが、結局はめた。','add','white gloves',base,base+', white gloves'],
  ['美咲はコートを脱いで、昨日のことを思い出した。','remove','black coat',base+', black coat',base],
  ['美咲は白い手袋をはめようとした。','add','white gloves',base,base],
  ['美咲は白い手袋をはめる予定だ。','add','white gloves',base,base],
  ['白い手袋をはめてほしいと蓮は言った。','add','white gloves',base,base],
  ['美咲は手袋をはめずに出かけた。','add','white gloves',base,base],
  ['美咲は手袋をはめて欲しいと頼んだ。','add','white gloves',base,base],
  ['美咲は白い手袋を買った。','add','white gloves',base,base],
  ['美咲は白い手袋を手に持った。','add','white gloves',base,base],
  ['美咲は白い手袋を見つめた。','add','white gloves',base,base],
  ['美咲は白い手袋をはめたいと思った。','add','white gloves',base,base],
  ['美咲は「白い手袋をはめた」と冗談を言った。','add','white gloves',base,base,'白い手袋をはめた'],
  ['美咲はコートを脱ぐつもりだった。','remove','black coat',base+', black coat',base+', black coat'],
  ['美咲はコートを脱いでいない。','remove','black coat',base+', black coat',base+', black coat'],
  ['昨日、コートを脱いだ。','remove','black coat',base+', black coat',base+', black coat'],
  ['美咲はコートを脱ぎました。','remove','black coat',base+', black coat',base],
  ['美咲はパジャマに着替えた。','replace','pink pajamas',base,'pink pajamas'],
  ['美咲は灰色のカーディガンを羽織った。','add','gray cardigan',base,base+', gray cardigan'],
  ['美咲はそっと白い手袋をはめました。','add','white gloves',base,base+', white gloves'],
  ['美咲は手袋を外した。','remove','white gloves',base+', white gloves',base]
 ];
 for(const [body,kind,tag,initial,expected,q,clock] of cases){
  const [s]=start(initial).reply(body,P('same','1girl, rooftop',[['美咲',{outfit:tag,change:kind?[kind+' | '+tag+' | '+(q??body)]:[]}]]),{name:'美咲'});
  const got=wear(s,'美咲').replace(/^girl, black hair, /,'').replace(/, smiling$/,'');
  ok(body,expected===got&&(!clock||s.prompt.includes(clock)&&!s.prompt.includes(clock==='night'?'sunset':'night')),{expected,got,place:s.prompt});
 }
 // AI가 잘못된 change를 붙여도, 변화를 아예 생략해도 실제로 일어나지 않은 일은 그대로 둔다.
 const coat=base+', black coat';
 for(const [text,initial,kind,tag,quote] of [
  ['美咲は白い手袋をはめてはいけない。',base,'add','white gloves','手袋をはめて'],
  ['美咲は白い手袋をはめるかどうか迷った。',base,'add','white gloves','手袋をはめる'],
  ['美咲は白い手袋をはめたふりをした。',base,'add','white gloves','手袋をはめた'],
  ['美咲はコートを脱いだことを思い出した。',coat,'remove','black coat','コートを脱いだ'],
  ['美咲はコートを脱いだわけではない。',coat,'remove','black coat','コートを脱いだ'],
  ['美咲はコートを脱いだわけじゃなかった。',coat,'remove','black coat','コートを脱いだ'],
  ['美咲はコートを脱いだ振りをした。',coat,'remove','black coat','コートを脱いだ'],
  ['美咲はコートを脱ぐかどうか考えた。',coat,'remove','black coat','コートを脱ぐ']
 ]){
  for(const evidence of [null,quote,text]){
   const ask=evidence?{outfit:kind==='remove'?base:tag,change:[kind+' | '+tag+' | '+evidence]}:{};
   const [s]=start(initial).reply(text,P('same','1girl, rooftop',[['美咲',ask]]),{name:'美咲'});
   ok('변경 없음 · '+text+' / '+(evidence||'지시 없음'),s.characters[0].plusLook?.outfit===initial,wear(s,'美咲'));
  }
 }
 // 같은 인물에게만 장갑을 더한다. 다른 사람의 변경 지시는 같은 인용문을 내도 무시한다.
 for(const subject of ['蓮','蓮くん','ハル','蓮子']){
  const name=subject.replace(/くん$/,''),r=room({library}),cast=[name,'美咲'];
  r.reply('二人は屋上にいた。',P('move 屋上','2people, rooftop',cast.map(n=>[n,{outfit:base}])),{name:'美咲'});
  const body=subject+'は白い手袋をはめた。美咲は微笑んだ。';
  const [s]=r.reply(body,P('same','2people, rooftop',cast.map(n=>[n,{outfit:'white gloves',change:['add | white gloves | 白い手袋をはめた']}])) ,{name:'美咲'});
  ok('장갑을 낀 사람 · '+subject,wear(s,name).includes('school uniform, white gloves')&&!wear(s,'美咲').includes('gloves'),cast.map(n=>wear(s,n)));
 }
 // 잘못 짚은 사람의 근거, 주어 생략, 호칭, 이름 겹침
 for(const name of ['蓮','蓮くん','蓮さん','ハル','ハル先輩','蓮子']){
  for(const body of [name+'はコートを脱いだ。',name+'は窓を開けた。コートを脱いだ。']){
   const r=room({library}),who=name.replace(/くん|さん|先輩/,'');
   const cast=[who,'美咲'],outfit=base+', black coat';
   r.reply('二人は屋上にいた。',P('move 屋上','2people, rooftop',cast.map(n=>[n,{outfit}])),{name:'美咲'});
   const [s]=r.reply(body,P('same','2people, rooftop',cast.map(n=>[n,{outfit:base,change:['remove | black coat | コートを脱いだ']}])) ,{name:'美咲'});
   ok('착용자 · '+body,!wear(s,who).includes('coat')&&wear(s,'美咲').includes('black coat'),cast.map(n=>wear(s,n)));
  }
 }
 for(const [time,rows] of [
  ['night',['空に星がぽつぽつと出始めていた。','美咲はベランダに出た。もう夜だ。','もう夜だ。','空に星が輝き始めている。','夜空に星が輝き始めた。','空に星が一つ、また一つと瞬き始めた。','星が出てきた。','星がちらほらと見え始めた。','星がぽつりぽつりと輝きだした。','いつの間にか夜になっていた。']],
  ['sunset',['もう夜だったらいいのに。','星が出始めていたら教えて。','星が出始めていたことを思い出した。','もう夜だと思ったが、まだ夕方だった。','昨日は星が見え始めた。','星が見え始めたら帰ろう。','星が出始めた頃を思い出した。','星が出ていない。','「星が出てきた」と蓮が嘘をついた。','一番星が出たら教えて。','この映画のスターは人気だ。','流れ星が一つ光った。','星が出始めたわけではない。','星が見えてきたらいいな。']]
 ]){
  for(const body of rows){
   const [s]=start().reply(body,P('same','1girl, rooftop',[['美咲']]),{name:'美咲'});
   ok(time+' · '+body,s.prompt.includes(time)&&!s.prompt.includes(time==='night'?'sunset':'night'),s.prompt);
  }
 }
 const people=peopleOf(library.map(x=>({key:x.name,names:aliases(x.name)})));
 for(const [body,answer] of [
  ['「大丈夫？」と蓮は尋ねた。','蓮'],['「大丈夫？」と蓮くんは言った。','蓮'],['「大丈夫？」と蓮子は尋ねた。','蓮子'],
  ['蓮は言った。「行こう。」','蓮'],['「待って！」とハルが叫んだ。','ハル'],['「そうね」と美咲が答えた。','美咲'],
  ['『見たよ』と蓮が言った。','蓮'],['「誰だ？」と木蓮は尋ねた。',''],['蓮：「こっちだよ」','蓮'],['『聞こえる？』とハルが尋ねた。','ハル'],
  ['「まだかな？」と美咲は思った。',''],['「ここだよ」とハルは心の中で言った。',''],
  ['美咲は「もう帰ろう」と思った。',''],['「そうだ」と蓮は心の中で呟いた。',''],['「まだかな？」と美咲は考えた。',''],
  ['「行こう」と書かれたメモを見た。',''],['「出口」と看板に書いてあった。',''],['美咲は手紙を読んだ。「さようなら。」',''],
  ['「何時？」と蓮が尋ねた。「七時だよ」と美咲が答えた。','蓮,美咲']
 ]){
  const blocks=illustrationBlocks(body),got=spokenIn(blocks).filter(t=>t.sure).map(t=>sayerOf(t,blocks.find(b=>b.index===t.block),people).who).filter(Boolean);
  ok('말풍선 화자 · '+body,got.join(',')===answer,{answer,got});
 }
 const cfg={pageFormat:'webtoon',speechBubbles:true,library,bubbleTranslate:true,width:832,height:1216,style:'',negative:'lowres',quality:true};
 const rows=[['蓮','もう着いた？'],['美咲','今着いたよ。'],['ハル','二人とも、こっち！'],['蓮','待って！'],['美咲','いい景色だね。'],['ハル','写真を撮ろう。']];
 const source=rows.map(([name,line])=>'屋上の風が頬を撫で、遠くの街の音がかすかに聞こえた。「'+line+'」と'+name+'が言った。').join('\n\n');
 for(const translated of [false,true]){
  const r=room(cfg),scenes=[0,2,4].map(i=>({prompt:'rooftop',link:'same',after:i+2,panels:rows.slice(i,i+2).map(([name,line],j)=>({
   text:'medium shot',blocks:[i+j+1],characters:[{name,action:'smiling',...(translated?{line:line+' [ko: 번역 '+(i+j+1)+']'}:{})}]
  }))}));
  const pages=r.reply(source,{scenes},{name:'美咲'});
  ok('장문 웹툰 3장 · 번역 '+translated,pages.length===3,pages.length);
  for(const [i,p] of pages.entries()){
   const lines=pageLines(p.page);
   ok('웹툰 칸 수와 대사 수 · '+i,p.page.panels.length===2&&lines.length===2,lines);
   for(const j of [0,1]){
    const index=2*i+j,[name,text]=rows[index],l=lines[j];
    ok('화자와 대사 · '+index,l?.panel===j&&l.name===name&&l.text===text&&(!translated||l.ko==='번역 '+(index+1)),l);
   }
   const {prompt,characters}=compilePage(p,r.config).scene;
   const sent=[prompt,...characters.map(c=>c.prompt)].join(' ');
   ok('요청에는 일본어 원문만 · '+i,!/번역|\[ko:/i.test(sent)&&rows.slice(i*2,i*2+2).every(([,line])=>sent.includes(line)),sent.slice(0,160));
  }
 }
}
