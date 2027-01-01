// 65차 후속: 기준을 바꿔 맞춘 만화 · 콘티가, 그 기준에서 새로 읽은 것과 같은지. 칸 옮기기 · 지우기 · 나누기 · 합치기, 기준 두 번 바꾸기, 글 고치기 포함.
// node unit-rebase.mjs [시드=1] [무작위 횟수=250] [links]
import {room,show,sc,pn,E,L,C,RB,LIB,read} from './rebase-kit.mjs';
import { twinGuard } from '../../src/addon/scene-count.mjs';
import { adoptEditedView } from '../../src/edited-view.mjs';
let n=0,fail=0;const ok=(name,good,more='')=>{n++;if(!good){fail++;console.log('FAIL',name,more);}};
const RED={서연:{outfit:'red hoodie, black skirt'}},COAT={서연:{outfit:'red hoodie, black skirt, white coat'}},wears=(list,name='서연')=>list.flatMap(p=>L.castOf(p).filter(c=>c.name===name).map(c=>c.plusLook.outfit));
const first=(r,outfit)=>r.reply('서연이 카페에 들어왔다.',[{link:'move 카페',prompt:'cafe',characters:[sc('서연',outfit)]}],true,true);
const same=(name,got,want)=>ok(name,JSON.stringify(got)===JSON.stringify(want),JSON.stringify(got));
const again=(r,at,scenes,o={})=>{const v=r.chat[at].view;return v.draft=read({...L.plusLinked(r.config,r.chat,at)},r.chat[at].mes,scenes,{existing:v.draft,...o});};
{ // 만화를 지시로 고쳐 쓴 옷은 기준을 바꿔도 그대로, 지시 없이 다시 쓴 것은 새 기준을 따름
 const mes='서연은 카페에 앉았다.\n\n서연은 커피를 마셨다.',pg=(o='')=>[{link:'same',prompt:'cafe',after:2,panels:[pn(1,sc('서연',o)),pn(2,sc('서연',o))]}];
 let r=room();first(r,'blue dress');r.reply(mes,pg(),false);again(r,1,pg('green kimono'),{direction:'초록 기모노로'});r.pin(1,RED);same('지시한 옷 유지(만화)',wears(r.stored(1)),['green kimono','green kimono']);
 r=room();first(r,'blue dress');r.reply(mes,pg(),false);again(r,1,pg());r.pin(1,RED);same('지시 없이 다시 쓴 만화는 새 기준',wears(r.stored(1)),['red hoodie, black skirt','red hoodie, black skirt']);
}
{ // 뒤 칸에서 갈아입은 만화를 다시 써도 첫 칸은 앞 옷
 const mes='서연은 앉았다.\n\n서연은 분홍 잠옷으로 갈아입었다.',pj={change:[{kind:'replace',tags:'pink pajamas',quote:'서연은 분홍 잠옷으로 갈아입었다'}]},pg=()=>[{link:'same',prompt:'cafe',after:2,panels:[pn(1,sc('서연')),pn(2,sc('서연','pink pajamas',pj))]}];
 const r=room();first(r,'blue dress');r.reply(mes,pg(),false);same('다시 쓴 만화의 첫 칸',wears(again(r,1,pg())),['blue dress','pink pajamas']);
}
{ // 기준을 두 번 바꿔도, 새 기준에 없는 사람은 원래 옷으로
 const r=room();r.add('첫 답변');const p=r.episode('서연과 민준이 앉았다.\n\n둘은 웃었다.',[{link:'same',prompt:'cafe',panels:[pn(1,sc('서연','blue dress'),sc('민준','gray suit')),pn(2,sc('서연'),sc('민준'))]}]);
 r.pin(1,{서연:{outfit:'red hoodie'},민준:{outfit:'black tuxedo'}});r.open(1);same('기준 1',wears(p.pages,'민준'),['black tuxedo','black tuxedo']);r.pin(1,{서연:{outfit:'white shirt, jeans'}});r.open(1);same('기준 2에 없는 사람',wears(p.pages,'민준'),['gray suit','gray suit']);same('기준 2에 있는 사람',wears(p.pages),['white shirt, jeans','white shirt, jeans']);
 r.auto(1);r.open(1);same('자동으로 되돌리기',wears(p.pages),['blue dress','blue dress']);
}
{ // 범위만 적은 칸, 대사만 고친 칸, 앞 문단을 지운 글
 const mes='서연은 카페에 앉았다.\n\n서연은 커피를 마셨다.\n\n서연은 창밖을 보았다.\n\n서연은 코트를 벗었다.',pages=()=>[{link:'same',prompt:'cafe',panels:[pn(1,sc('서연','',{line:'안녕'})),pn(3,sc('서연')),pn(4,sc('서연','',{change:[{kind:'remove',tags:'black coat',quote:'서연은 코트를 벗었다'}]}))]}];
 const r=room();first(r,'blue dress, black coat');const p=r.episode(mes,pages());const ch=p.pages[0].page.panels[0].characters[0];ch.prompt=ch.prompt.replace('안녕','고친 대사');
 r.pin(1,COAT);r.open(1);same('벗는 칸 전까지 코트',wears(p.pages),['red hoodie, black skirt, white coat','red hoodie, black skirt, white coat','red hoodie, black skirt']);ok('고친 대사 유지',p.pages[0].page.panels[0].characters[0].prompt.includes('고친 대사'));
}
for(const pf of ['single','comic']){
 const mes='비가 그쳤다.\n\n바람이 불었다.\n\n서연은 카페에 앉았다.\n\n서연은 코트를 벗었다.\n\n서연은 웃었다.',r=room({pageFormat:pf});first(r,'blue dress, black coat');
 r.reply(mes,pf==='single'?[{link:'same',prompt:'1girl, cafe',after:3,characters:[sc('서연')]}]:[{link:'same',prompt:'cafe',after:3,panels:[pn(2,sc('서연')),pn(3,sc('서연'))]}],false);
 const m=r.chat[1];m.mes=mes.split('\n\n').slice(2).join('\n\n');adoptEditedView(m.extra.autopic2,m);r.pin(1,COAT);ok('앞 문단을 지운 뒤에도 벗기 전('+pf+')',wears(r.stored(1)).every(x=>x.includes('white coat')),wears(r.stored(1)).join(' / '));
}
{ // 이어 그리기 기록이 달라도 똑같이 보내는 그림은 한 번만
 const guard=twinGuard(),config={seed:7,width:1,height:1,model:'nai-diffusion-5-full'},page=p=>({page:{panels:[{text:'a',characters:[{name:'서연',prompt:'girl',plusLook:{ask:{s:'x',p}}}]}]}});ok('첫 장',!guard({prompt:'a'},config,page(0)));ok('겹친 장을 가려냄',guard({prompt:'a'},config,page(1)));
}
{ // 편집 창에서 앞 장면을 지워도, 뒤 장면은 거기서 갈아입은 옷을 지킴
 const r=room({pageFormat:'single'});first(r,'blue dress');const q='서연은 분홍색 잠옷으로 갈아입었다';
 r.reply('서연은 분홍색 잠옷으로 갈아입었다.\n\n서연은 침대에 누웠다.',[{link:'same',prompt:'bedroom',after:1,characters:[sc('서연','light pink frilled pajamas',{change:[{kind:'replace',tags:'light pink frilled pajamas',quote:q}]})]},{link:'same',prompt:'bedroom',after:2,characters:[sc('서연')]}],false);
 const d=r.chat[1].view.draft;RB.plusHandOver(d,0);d.splice(0,1);r.pin(1,RED);same('지운 장면의 옷',wears(r.stored(1)),['light pink frilled pajamas']);
}
const old=list=>{for(const s of list){delete s.plusLink.raw;for(const c of L.castOf(s))delete c.plusLook.ask;}};
{ // 기록이 없던 초안: 다음 날 옷 전체 · 둘로 나눈 장
 let r=room({pageFormat:'single'});first(r,'white shirt, blue jeans');r.reply('다음 날 아침, 서연은 역으로 향했다.',[{link:'newday 역',prompt:'station',after:1,characters:[sc('서연','white shirt, gray skirt')]}],false);old(r.chat[1].view.draft);r.pin(1,RED);same('옛 초안의 다음 날 옷',wears(r.stored(1)),['white shirt, gray skirt']);
 r=room();r.add('첫 답변');const p=r.episode('서연은 앉았다.\n\n서연은 웃었다.\n\n서연은 노란 원피스로 갈아입었다.\n\n서연은 걸었다.',[{link:'same',prompt:'cafe',panels:[pn(1,sc('서연','blue dress')),pn(2,sc('서연')),pn(3,sc('서연','yellow sundress',{change:[{kind:'replace',tags:'yellow sundress',quote:'서연은 노란 원피스로 갈아입었다'}]})),pn(4,sc('서연'))]}]);
 old(p.pages);E.splitPage(p,0);r.pin(1,RED);r.open(1);same('옛 콘티를 둘로 나눔',wears(p.pages).slice(2),['yellow sundress','yellow sundress']);
}
{ // 장면의 문단을 통째로 고쳐 씀: 앞에서 벗은 코트가 돌아오지 않음
 const r=room({pageFormat:'single'});first(r,'blue dress, black coat');r.reply('서연은 카페에 들어갔다.\n\n서연은 코트를 벗었다.\n\n서연은 창가 자리에 앉았다.\n\n점원이 웃었다.',[{link:'same',prompt:'cafe',after:3,characters:[sc('서연')]}],false);
 const m=r.chat[1];m.mes=m.mes.replace('서연은 창가 자리에 앉았다.','그녀는 카운터에서 카푸치노를 주문했다.');adoptEditedView(m.extra.autopic2,m);r.pin(1,COAT);same('문단을 고쳐 쓴 뒤',wears(r.stored(1)),['red hoodie, black skirt']);
}
let seed=Number(process.argv[2]??1);const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;},pick=a=>a[Math.floor(rnd()*a.length)];
const EV=[
 ['서연은 웃었다.',null],['민준은 창밖을 보았다.',null],['서연은 커피를 마셨다.',null],['민준이 고개를 끄덕였다.',null],
 ['서연은 코트를 벗었다.',['서연','remove','black coat']],['서연은 회색 가디건을 걸쳤다.',['서연','add','gray cardigan']],
 ['민준은 안경을 벗었다.',['민준','remove','glasses']],['민준은 검은 정장으로 갈아입었다.',['민준','replace','black suit, blue necktie']],
 ['서연은 하얀 원피스로 갈아입었다.',['서연','replace','white sundress, straw hat']],['서연은 빨간 목도리를 둘렀다.',['서연','add','red scarf']],
 ['민준은 재킷을 벗었다.',['민준','remove','black jacket']]];
const moved=process.argv[4]==='links';
const BASES=[{서연:{outfit:'red hoodie, black skirt'},민준:{outfit:'black jacket, white shirt, jeans'}},{서연:{outfit:'white blouse, black coat, plaid skirt'},민준:{outfit:'green sweater, slacks'}},{서연:{outfit:'yellow dress, red scarf'},민준:{}}];
const sig=p=>p.page.panels.map(x=>[x.text,...x.characters.map(c=>`${c.name}|${c.plusLook.outfit}|${c.prompt}`)]);
let bad=0,runs=0;const kinds={};
for(let it=0;it<Number(process.argv[3]??300);it++){
 const len=6+Math.floor(rnd()*5),evs=Array.from({length:len},()=>pick(EV)),mes=evs.map(e=>e[0]).join('\n\n');
 const pages=[];let i=0;while(i<len){const k=Math.min(len-i,2+Math.floor(rnd()*3));const panels=[];for(let j=i;j<i+k;j++){const [,ch]=evs[j];const cast=rnd()<.7?['서연','민준']:[pick(['서연','민준'])];if(ch&&!cast.includes(ch[0]))cast.push(ch[0]);
   panels.push({text:`panel-${j+1} view`,blocks:[j+1],characters:cast.map(name=>sc(name,rnd()<.15?pick(['blue dress','pink sweater, shorts']):ch&&ch[0]===name&&ch[1]==='replace'?ch[2]:'',{...(rnd()<.3?{line:`대사 ${j}, 정말`}:{}),...(ch&&ch[0]===name?{change:[{kind:ch[1],tags:ch[2],quote:evs[j][0].replace('.','')}]}:{})}))});}
  pages.push({link:moved&&pages.length?pick(['same','move 거리','later 카페']):'same',prompt:pick(['cafe, lamp','street']),panels});i+=k;}
 const mk=()=>{const r=room();r.reply('서연과 민준이 카페에 들어왔다.',[{link:'move 카페',prompt:'cafe',characters:[sc('서연','blue dress, black coat'),sc('민준','gray suit, glasses')]}],true,true);return r;};
 const ops=Array.from({length:Math.floor(rnd()*4)},()=>[pick(['move','drop','split','join']),rnd(),rnd()<.5?-1:1]);
 const apply=p=>{for(const [o,x,d] of ops){const at=Math.floor(x*p.pages.length);if(o==='move')E.movePanel(p,at,d);if(o==='drop')E.dropPanel(p.pages[at],0);if(o==='split')E.splitPage(p,at);if(o==='join')E.joinPage(p,at);}};
 const base=pick(BASES),base0=pick(BASES);
 const r=mk(),p=r.episode(mes,structuredClone(pages));if(!p.pages.length)continue;apply(p);const auto0=structuredClone(p.pages);
 r.pin(1,base0);r.open(1);r.pin(1,base);r.open(1);
 const q=mk();q.reply(mes,[],false);q.pin(1,base);const f=q.episode(mes,structuredClone(pages),1);apply(f);
 runs++;const A=JSON.stringify(p.pages.map(sig)),B=JSON.stringify(f.pages.map(sig));
 const strip=(a)=>JSON.stringify(a.map(x=>[x.prompt,x.negative,x.plusSpan,x.plusEp?.no,x.page.panels.map(y=>[y.text,y.plusHome,y.characters.map(c=>[c.name,c.prompt.replace(/^.*?smiling/,'')])])]));
 if(strip(auto0)!==strip(p.pages)){kinds.text=(kinds.text??0)+1;if(kinds.text<3)console.log('글 바뀜',strip(auto0),strip(p.pages));}
 r.auto(1);r.open(1);if(JSON.stringify(auto0.map(sig))!==JSON.stringify(p.pages.map(sig))){kinds.back=(kinds.back??0)+1;if(kinds.back<=2){console.log('--되돌림 다름',mes.replaceAll('\n\n',' / '),JSON.stringify(ops));show(auto0,'처음');show(p.pages,'되돌림');}}
 if(A!==B){bad++;if(bad<=Number(process.argv[5]??3)){console.log('## 다름',it,mes.replaceAll('\n\n',' / '),JSON.stringify(ops),JSON.stringify(base));console.log(JSON.stringify(pages.map(x=>[x.link,x.panels.map(y=>y.characters.map(c=>[c.name,c.outfit,c.change?.[0]?.tags].join(':')))])));const a=JSON.parse(A),b=JSON.parse(B);a.forEach((x,i)=>x.forEach((y,k)=>{if(JSON.stringify(y)!==JSON.stringify(b[i]?.[k]))console.log(`${i+1}장${k+1}칸\n  맞춤 ${y}\n  새로 ${b[i]?.[k]}`);}));}}
}
ok(`무작위 콘티 편집 ${runs}번: 맞춘 것 = 새로 읽은 것`,runs>0&&!bad&&!Object.keys(kinds).length,JSON.stringify({bad,kinds}));
console.log(fail?`실패 ${fail} / ${n}`:`PASS ${n}`);process.exit(fail?1:0);
