// 씻는 장면의 옷 (이어 그리기). node unit-bath.mjs [-v]   AI · 안라스 없음
import {room,sc,pn} from './rebase-kit.mjs';
import { bathScenes, bathWear } from '../../src/addon/bath.mjs';
import { peopleOf } from '../../src/addon/outfit-proof.mjs';
let n=0,bad=0;const v=process.argv.includes('-v'),ok=(name,good,more='')=>{n++;if(!good)bad++;if(!good||v)console.log(good?'ok  ':'FAIL',name,more);};
// 1. 글 읽기: in = 씻는 중, out = 씻고 나옴, '' = 아님
const people=peopleOf([{key:'서연',names:['서연','美咲','Anna'],kind:'girl'},{key:'민준',names:['민준','健太','Mark'],kind:'boy'}]),last=t=>{const x=bathScenes(t,people).filter(x=>!x.who||x.who.includes('서연')).at(-1);return x?x.done?'out':'in':'';};
for(const [want,list] of Object.entries({
 in:['집에 돌아온 서연은 욕실에서 샤워를 하고 있었다.','서연은 씻고 있었다.','서연은 욕조에 몸을 담그고 눈을 감았다.','서연은 따뜻한 물로 온몸을 씻었다.','뜨거운 샤워기 아래에 서연이 서 있었다.','서연은 샤워 중이었다.','서연은 온천에 들어가 앉아 있었다.','서연과 민준은 함께 목욕을 했다.','외출에서 돌아와 욕실에서 씻고 있다.','서연은 목욕을 즐겼다.','서연은 샤워기를 틀고 쏟아지는 물을 맞았다.',
  '帰宅した美咲は浴室でシャワーを浴びていた。','美咲は服を脱いで風呂に入った。','美咲は湯船に浸かって息を吐いた。','美咲は体を洗っていた。','美咲は入浴中だった。','美咲はお風呂に入っている。','美咲と健太は温泉に浸かっていた。',
  'Anna was taking a hot shower.','Anna stood under the shower.','Anna soaked in the bathtub.','Anna is showering.','Anna took a long bath.','Anna washed herself slowly.'],
 out:['서연은 샤워를 마치고 거실로 나왔다.','서연은 씻고 나와 소파에 앉았다.','서연은 욕실에서 나왔다.','서연은 샤워를 했다. 그리고 몸을 닦았다.','美咲は風呂から上がった。','風呂上がりの美咲は髪を乾かした。','美咲はシャワーを浴び終えた。','Anna stepped out of the shower.','After her shower, Anna sat down.'],
 '':['서연은 손을 씻고 있었다.','서연은 얼굴을 씻었다.','서연은 그릇을 깨끗이 씻고 있었다.','서연은 샤워를 하고 싶었다.','서연은 씻으러 갈까 망설였다.','서연은 샤워하지 않았다.','“샤워하고 올게.” 서연이 말했다.','서연은 어제 목욕을 했다.','민준은 샤워를 하고 있었다. 서연은 책을 읽었다.','서연은 욕실 청소를 했다.','서연은 강아지를 목욕시켰다.','서연은 샤워실 문을 열었다.','서연은 샤워 가운을 샀다.','서연은 비를 맞으며 서 있었다.','서연은 쌀을 씻고 있었다.','서연은 욕조에 물을 받았다.','서연은 온천 마을에 도착했다.',
  '美咲は手を洗った。','美咲は風呂に入りたかった。','美咲は風呂掃除をした。','美咲は風呂場に入った。','美咲は皿を洗っていた。','「シャワーを浴びてくる」と美咲は言った。','美咲はまだ風呂に入っていない。','健太がシャワーを浴びている間、美咲は本を読んだ。','美咲は温泉街を歩いた。',
  'Anna washed her hands.','Anna wanted to take a shower.','Anna never took a bath.','The room was bathed in moonlight.','Anna watched the meteor shower.','Anna went to the baby shower.','Anna held a bath towel.','Mark was taking a shower while Anna read.'],
}))for(const t of list)ok(`${want||'아님'}: ${t}`,last(t)===want,`→ ${last(t)||'아님'}`);
ok('씻을 때 차림',['nude','completely nude, wet hair','towel','bathrobe','white bikini','bath towel, barefoot'].every(bathWear));ok('평소 옷은 아님',!['blue dress','white shirt, towel','wet shirt','','black coat, nude'].some(bathWear));
// 2. 이어 그리기: 외출 → 씻기 → 나와서 입기
const START=r=>r.reply('서연은 외투를 걸치고 거리로 외출했다.',[{link:'move 거리',prompt:'street',characters:[sc('서연','blue dress, black coat')]}],true,true);
const go=(r,mes,link,scene,prompt='bathroom')=>r.reply(mes,[{link,prompt,after:1,characters:[scene]}],true,true)[0].characters[0].plusLook.outfit,q=(tags,quote)=>({change:[{kind:'replace',tags,quote}]});
const WASH='집에 돌아온 서연은 욕실에서 샤워를 하고 있었다.';
for(const [name,scene,want] of [['옷 줄',sc('서연','nude, wet'),'nude, wet'],['바뀐 기록까지',sc('서연','nude',q('nude',WASH)),'nude'],['수건',sc('서연','towel'),'towel'],['기록만',sc('서연','',q('nude','샤워를 하고 있었다')),'nude'],['AI가 빠뜨림',sc('서연',''),'bath towel'],['AI가 입던 옷을 적음',sc('서연','blue dress, black coat'),'bath towel']]){const r=room({pageFormat:'single'});START(r);const got=go(r,WASH,'move 욕실',scene);ok(`씻는 장면 · ${name}`,got===want,got);}
{const r=room({pageFormat:'single'});START(r);go(r,WASH,'move 욕실',sc('서연','nude'));ok('계속 씻는 중이면 그대로',go(r,'서연은 콧노래를 불렀다.','same',sc('서연',''))==='nude');ok('씻고 나와 입은 옷',go(r,'서연은 머리를 말리며 침대에 앉았다.','move 침실',sc('서연','white t-shirt, gray shorts'),'bedroom')==='white t-shirt, gray shorts');ok('그 옷이 이어짐',go(r,'서연은 웃었다.','same',sc('서연','red dress'),'bedroom')==='white t-shirt, gray shorts');}
{const r=room({pageFormat:'single'});START(r);go(r,WASH,'move 욕실',sc('서연','nude'));const got=go(r,'서연은 카페에서 커피를 마셨다.','move 카페',sc('서연',''),'cafe');ok('옷 이야기 없이 다른 곳이면 씻기 전 옷',got==='blue dress, black coat',got);}
{const r=room({pageFormat:'single'});START(r);const got=go(r,'서연은 씻고 나와 소파에 앉았다.','move 거실',sc('서연','white t-shirt, shorts'),'living room');ok('한 답변에서 씻고 나옴',got==='white t-shirt, shorts',got);}
{const r=room({pageFormat:'single'});START(r);const got=go(r,'서연은 손을 씻고 있었다.','same',sc('서연','nude'));ok('손만 씻으면 옷 유지',got==='blue dress, black coat',got);}
{const r=room({pageFormat:'single'});START(r);const got=go(r,'민준은 샤워를 하고 있었다. 서연은 거실에서 책을 읽었다.','move 거실',sc('서연','nude'),'living room');ok('다른 사람이 씻으면 옷 유지',got==='blue dress, black coat',got);}
{const r=room();START(r);const s=r.reply('서연은 집에 돌아왔다.\n\n서연은 샤워를 했다.\n\n서연은 씻고 나와 머리를 말렸다.',[{link:'move 집',prompt:'house',panels:[pn(1,sc('서연','')),pn(2,sc('서연','nude')),pn(3,sc('서연','pink pajamas'))]}])[0].page.panels.map(p=>p.characters[0].plusLook.outfit);ok('칸마다: 외출복 → 씻는 차림 → 잠옷',JSON.stringify(s)===JSON.stringify(['blue dress, black coat','nude','pink pajamas']),JSON.stringify(s));
 r.pin(1,{서연:{outfit:'red hoodie, black skirt'}});const m=r.stored(1)[0].page.panels.map(p=>p.characters[0].plusLook.outfit);ok('기준을 바꿔도 씻는 차림 유지',JSON.stringify(m)===JSON.stringify(['red hoodie, black skirt','nude','pink pajamas']),JSON.stringify(m));}
console.log(bad?`실패 ${bad} / ${n}`:`PASS ${n}`);process.exit(bad?1:0);
