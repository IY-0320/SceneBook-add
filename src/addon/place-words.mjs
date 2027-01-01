// 씬북+ · 배경 이어 가기 (65차): 배경 태그만 골라내기, 장소 · 시간 판단, 빠진 배경 채우기, 끝난 것(비가 그침 · 우산을 두고 옴) 빼기.
// AI를 부르지 않습니다. 장소 · 가구 · 소품 · 시간 · 날씨 · 빛이라고 아는 것만 배경으로 봅니다 → 인원 · 자세 · 행위 · 구도는 다음 그림으로 넘어가지 않습니다.
// 합친 뒤에는 시간 · 날씨 · 불빛이 하나씩만 남습니다. 본문이 분명히 말한 것 > 근거 있는 AI의 것 > 앞 장면의 것.
import { tagKind } from './outfit-words.mjs';
import { narration } from './outfit-proof.mjs';
import { splitTags } from '../prompt-order.mjs';

const r=x=>new RegExp(`(?:^|[^a-z])(?:${x})(?![a-z])`,'i'),low=x=>String(x??'').toLowerCase(),words=t=>t.split(' ').length;
const plain=tag=>low(tag).replace(/_/g,' ').replace(/[{}[\]]/g,'').replace(/-?\d*\.?\d+::|::/g,'').replace(/\s+/g,' ').trim();
const sentences=value=>value.split(/(?<=[.!?。！？…])\s*|\n+/).filter(x=>x.trim());
function lastOf(text,re){let at=-1;for(const m of text.matchAll(new RegExp(re.source,'gi')))at=m.index;return at;}

// ---- 시간 · 날씨 · 빛 태그 ----
// [값, 태그, 본문에서 그 시간 · 날씨를 말하는 낱말(AI가 바꿔 쓴 것의 근거)]
const TIME=[['dawn','dawn|sunrise|early morning|daybreak','새벽|동이 트|동틀|해가 (?:뜨|떴|떠)|夜明け|明け方|\\b(?:dawn|sunrise|daybreak)\\b'],['day','day|daytime|morning|noon|midday|(?:late |early )?afternoon','아침|한낮|대낮|정오|오후|점심|날이 밝|햇살|햇빛|朝|昼|午後|\\b(?:morning|noon|midday|afternoon|daylight|sunlight)\\b'],['dusk','sunset|dusk|twilight|(?:late |early )?evening|golden hour|setting sun|(?:orange|pink|purple|red) sky','노을|해\\s?질|해가 (?:지|졌|진|져|저물|기울)|저녁|석양|땅거미|夕|日が(?:暮れ|沈|傾)|\\b(?:sunset|dusk|twilight|evening)\\b|sun (?:set|sank|went down|had set)'],['night','night|night ?time|midnight|night sky|late (?:at )?night|nightfall','밤(?!새|[가-힣]?나무|색)|어두워[졌진져]|어두[웠운]|어둠|캄캄|깜깜|자정|달빛|별빛|夜|暗くな|真っ暗|\\b(?:night|midnight|nightfall|moonlight|dark outside|got dark)\\b|darkness']];
const SKY=[['rain','rain|raining|rainy|drizzle|(?:heavy |light )?rain|rain ?(?:drops?|fall)|downpour|(?:thunder)?storm|stormy|lightning','(?<![가-힣])(?:비가|비는|비를 맞|소나기|폭우|장대비)|빗(?:방울|줄기|소리|속|물|발)|雨|\\b(?:rain(?:ing|y|drops?)?|drizzle|downpour|storm)\\b'],['snow','snow|snowing|snow ?fall|snowy|snow ?flakes?|blizzard|(?:falling|light|heavy) snow','(?<![가-힣])눈이 (?:내리|내렸|내려|오|왔|쏟)|눈발|눈송이|눈보라|함박눈|첫눈|雪|\\b(?:snow(?:ing|y|flakes?|fall)?|blizzard)\\b'],['clear','(?:clear|blue|cloudless|sunny)(?: blue)? sky|sunny|clear weather','(?:하늘|날씨|날)[이은는가도]?\\s(?:[가-힣]+\\s)?(?:맑|개|갠|갰)|맑[게은]\\s?(?:갠|갰|개|하늘|날)|화창|햇살|晴|\\bsunny\\b|(?:sky|skies) (?:had )?cleared|clear (?:blue )?sky|sun came out'],['fog','fog|mist|foggy|misty|haze','안개|霧|\\b(?:fog|mist)'],['cloud','cloudy|overcast|(?:cloudy|gr[ae]y) sky|(?:dark|gr[ae]y|storm|black|heavy|rain) clouds?','흐려|흐린|구름|曇|\\bcloud|\\bovercast']];
const GROUPS=[['time',TIME],['sky',SKY]],WORD={dawn:'dawn',day:'daytime',dusk:'evening',night:'night',rain:'rain',snow:'snow',clear:'clear sky',fog:'fog',cloud:'cloudy sky'};
const EN=GROUPS.flatMap(([g,L])=>L.map(([v,en])=>({g,v,re:r(en),en})));
// 이름만 시간 · 날씨인 것, 이미 쌓인 눈과 젖은 길(그쳐도 남음)
const LOOKS=/\bwet\b|puddle|midnight blue|morning glor|(?:'s|sports|festival|modern|present|school|field) day|sunny[- ]side|snow[- ]?(?:white|globe|covered|capped|m[ae]n|balls?|drifts?|field|bank|angel)|snow on|(?:piled|melting|deep|fallen|packed|lying) snow|snowy (?!day|night|weather|sky|evening|morning)[a-z]+/;
const SUN_='sun ?light|sunbeams?|sun ?rays?|sunshine|sunny|(?:blue|bright) sky|sunset (?:glow|light)|daylight',MOON_='(?:full |crescent )?moon|moonlight|moonlit|stars|starry(?: night)?(?: sky)?|night sky|milky way',SUN=r(SUN_),MOON=r(MOON_);
const LIT=r('(?:bright|warm|soft|dim|indoor|lamp|ceiling|fluorescent|candle|neon|cozy) ?(?:light(?:ing|s)?|glow|room)|(?:lamp|candle|fire)light|lights? on|lit (?:lamp|candle|room)|well-lit|brightly lit'),BRIGHT=r('bright (?:light(?:ing|s)?|room)|fluorescent lights?|lights? on|well-lit|brightly lit');
const DIM=/^(?:very |total )?(?:dark(?:ness)?|dark(?:ened)? (?:room|interior|background|lighting)|unlit(?: [a-z]+)?|pitch[- ](?:black|dark)(?:ness)?|lights? (?:off|out)|no lights?|blackout)$/;
const wearing=t=>tagKind(t)==='wear';
// 태그 하나에 든 시간 · 날씨 모두(rainy night → 둘)
const airOf=t=>LOOKS.test(t)?[]:EN.filter(x=>x.re.test(t)).filter((x,i,a)=>a.every(y=>y===x||y.g!==x.g||!(x.g==='time'&&x.v==='day'&&y.v==='dawn'))),hasAir=t=>!wearing(t)&&airOf(t).length>0;
export const groupOf=tag=>{const t=plain(tag);if(wearing(t))return null;const x=airOf(t)[0];return x?[x.g,x.v]:null;};
const valuesOf=(tags,g)=>[...new Set(tags.map(plain).filter(t=>words(t)<=8&&hasAir(t)).flatMap(t=>airOf(t).filter(x=>x.g===g).map(x=>x.v)))];

// ---- 본문이 분명히 말한 시간 · 날씨 · 불 ----
// 다른 날 이야기와 계획은 지금 일이 아닙니다.
const ELSEWHEN=/어제|어젯밤|그저께|지난밤|전날|내일|모레|[으]?면\s?(?:좋겠|안)|기로\s?(?:했|약속)|자고\s?(?:했|말|제안)|약속(?:했|을)|계획|예정|昨日|昨夜|明日|\b(?:yesterday|last night|tomorrow)\b/i;
const nowOnly=said=>sentences(said).filter(s=>!ELSEWHEN.test(s)).join('\n');
const A='(?:(?:완전히|어느새|어느덧|마침내|그제야|이미|이제|드디어|벌써|뚝|말끔히|겨우|갑자기|다시|또|또다시|조금씩|서서히|점점|천천히|하나둘|하나씩|하나둘씩|모두|다|탁|툭|막|잠시|한바탕|세차게|거세게|억수같이|계속|아직|아직도|여전히|금세|제법|꽤|훤히|환하게|환히|은은하게) )*',re=(...x)=>new RegExp(x.join('|'),'i');
const MOOD='(?<!(?:표정|얼굴|낯빛|안색|눈빛|눈동자|목소리|분위기|마음|방|방안|방 안|화면|조명|시야|눈앞|복도|실내|무대|객석|가게|교실|동굴|지하실|터널)[은는이가도의]? (?:[가-힣]+ ){0,2})';
// [값, 그 말과 어울리는 값들, 본문]
// 별이 보이기 시작한 때. 가정·기억·부정은 지금의 밤으로 바꾸지 않는다.
const JA_STARS=/(?<![一-鿿々])星(?:々|たち)?が(?:一つ(?:、?また一つ)?|ひとつ(?:、?またひとつ)?|ぽつぽつ|ぽつりぽつり|ちらほら|次々|少しずつ)?と?(?:(?:出|見え|輝き|瞬き|光り)(?:始め|はじめ|出し|だし)(?:た|てい[たる])|(?:出|見え)て(?:きた|来た)|出た)(?!ら|り|なら|[ぁ-ん]*わけ|[^。！？\n]{0,14}(?:思い出|想像|記憶|なかった|ではない|じゃない))/;
const TOLD=[
['night',['night'],JA_STARS],
['night',['night'],/(?:^|[。！？、\s]|もう|すでに|既に|いつの間にか)夜(?:だ|です|でした)(?=$|[。！、\s])/],
['night',['night'],re(`(?<![가-힣])별(?:들)?이 ?${A}(?:떴|떠(?:올랐| 있)|총총|빛(?:나기 시작|났다|나고)|반짝이기 시작)(?![^.。]{0,14}(?:다면|으면|않|상상|기억|떠올렸다))`)],
['night',['night'],re(`밤이 ?${A}(?:되[었어자고니]|됐|된|깊[었어은고자]|찾아[왔와온]|왔|내려앉|이슥)`,'한밤중','깊은 밤','밤이었','자정이 ?(?:되[었어자]|됐|넘[었어은]|지났)','夜になっ|夜が更け|夜だった(?!ら|り|なら|わけ|ことを思い出)|夜も更け','\\bnight (?:had )?(?:fell|fallen|came|settled|deepened)|\\bit was (?:already |now |late at )?(?:night|midnight)\\b|midnight (?:came|passed|struck)')],
['night',['night','dusk'],re(`(?<![가-힣])해가 ?${A}(?:졌|진(?![가-힣])|져|지고(?! 있)|지자|떨어졌|저물[었어고자]|저문|넘어[갔가])`,`날이 ?${A}(?:저물[었어고자]|저문|어둑)`,`${MOOD}어두워[졌진져]`,`(?:창밖|바깥|(?<![가-힣])밖|하늘|거리)[은는이가도]? ?${A}(?:어두[웠워운]|캄캄|깜깜)`,`땅거미가 ?${A}(?:졌|내[렸려]|깔)`,`(?<!눈에 )어둠이 ?${A}(?:내[렸려]|깔[렸려리]|찾아|짙|드리)`,`달이 ?${A}(?:떴|떠|높이|걸)`,`가로등(?:에|이|의)? ?(?:불[이빛]? ?)?${A}(?:켜[졌진져지]|들어[왔와])`,'日が(?:沈[んみ]|暮れ|落ち)|暗くなっ|真っ暗|月が(?:出|昇|の?ぼ)','\\bsun (?:had )?(?:already |finally |just )?(?:set|sank|sunk|gone down|went down|dipped below)\\b|\\bdarkness (?:had )?(?:fell|fallen|settled|descended|crept)|\\b(?:got|grew|gone|become|became|was) dark(?:er)? outside|\\bit (?:had )?(?:got|grew|grown|gotten) dark\\b|\\bmoon (?:had )?(?:rose|risen|hung)\\b|\\bstreet ?(?:lights?|lamps?) (?:had )?(?:came|come|flickered) on')],
['dusk',['dusk','night'],re(`저녁이 ?${A}(?:되[었어자고니]|됐|된|찾아[왔와]|왔|깊)`,`노을이 ?${A}(?:졌|지[고는]|물[들드]|번[졌지]|깔|내려)`,`(?<![가-힣])해가 ?${A}(?:지고 있|지기 시작|기울|뉘엿|넘어가고)`,'夕方になっ|日が傾|夕焼け','\\bevening (?:had )?(?:came|come|fell|fallen|settled)|\\bsun (?:was|began|started) (?:setting|to set|sinking)|\\bdusk (?:had )?(?:fell|fallen|came|settled)')],
['dawn',['dawn','day'],re(`새벽이 ?${A}(?:되[었어자고니]|됐|된|밝|왔|찾아[왔와])`,`동이 ?${A}(?:텄|트기 시작|트고|튼)`,`(?<![가-힣])해가 ?${A}(?:떴|떠올[랐라]|솟|뜨[고자])`,'夜が明け[たて]|日が昇','\\bdawn (?:had )?(?:broke|broken|came)|\\bsun (?:had )?(?:rose|risen|come up|came up)')],
['day',['day','dawn'],re(`아침이 ?${A}(?:되[었어자고니]|됐|된|밝[았아자]|왔|찾아[왔와])`,`날이 ?${A}(?:밝[았아자]|샜)`,'朝になっ|朝が来|夜が明け','\\bmorning (?:had )?(?:came|come|arrived|broke)|\\bit was (?:already |now )?morning\\b')],
['day',['day'],re(`(?:정오가|한낮이|낮이|오후가|점심(?:때|시간)이) ?${A}(?:되[었어자고니]|됐|된|지났)`,'昼になっ|正午','\\bit was (?:already |now )?(?:noon|midday|afternoon)\\b|\\b(?:noon|afternoon) (?:came|arrived)')]];
const told=(text,list)=>{let best=null,at=-1;for(const x of list){const i=lastOf(text,x[2]);if(i>at){at=i;best=x;}}return best;};
const STOP='(?:그[쳤친쳐](?!으면| 줄)|그치[고자며더]|멎[었은어고자](?!으면)|멈[췄춘춰](?!으면)|멈추[고자며더]|갰|갠|개었|개고|개자|걷[혔힌혀]|걷히[고자며])',RAIN='(?<![가-힣])(?:비|빗줄기|빗소리|빗방울|빗발|소나기|장대비|폭우|장마|비바람)';
const DRY={rain:re(`${RAIN}[가는도이은]? ?(?:(?:내리|오|쏟아지)다가? )?${A}${STOP}`,'雨(?:が|は|も)[^。、]{0,6}(?:止んだ|止んで|止み|上がっ|あがっ|やんだ|やんで|やみ)','\\b(?:rain|storm|drizzle|downpour)(?:ing)? (?:(?:had|has|finally|soon|already|at last) )*(?:stopped|ceased|ended|let up|passed)|stopped raining|no longer raining|(?:wasn\'t|not) raining anymore|rain was over'),
snow:re(`(?<![가-힣])눈[이은도]? ?${A}(?:그[쳤친쳐](?!으면)|그치[고자며더]|멎[었은어고자])`,`눈(?:발|보라)[이가은는도]? ?${A}${STOP}`,'雪(?:が|は|も)[^。、]{0,6}(?:止んだ|止んで|止み|やんだ|やんで|やみ)','\\b(?:snow|blizzard)(?:ing)? (?:(?:had|has|finally|soon|already) )*(?:stopped|ceased|ended|let up)|stopped snowing|no longer snowing'),
fog:re(`안개[가는도]? ?${A}(?:걷[혔힌혀]|걷히[고자며]|사라[졌진져]|사라지고|흩어[졌진])`,'霧(?:が|は)[^。、]{0,4}晴','\\b(?:fog|mist) (?:had |has |finally )*(?:lifted|cleared)')};
const FALL='(?:내리기 ?시작|내[렸려](?!앉|다)|내리[고는]|쏟아[졌져]|쏟아지[기고는]|퍼부|왔|오기 ?시작|오고 있|떨어[졌져]|떨어지[기고])';
const SKY_TOLD=[['rain',['rain'],re(`${RAIN}[가는도이은] ${A}${FALL}`,'雨(?:が|は)(?:また)?(?:降[りっ]|ふ[りっ])','\\b(?:started|began) (?:to )?(?:rain|pour)(?:ing)?\\b|\\brain (?:began|started|was falling|poured|fell|pounded)\\b|\\bit was (?:still )?(?:raining|pouring)')],
['snow',['snow'],re(`(?<![가-힣])눈(?:이|발이|송이가|보라가) ${A}${FALL}`,'雪(?:が|は)(?:また)?(?:降[りっ]|ふ[りっ])','\\b(?:started|began) (?:to )?snow(?:ing)?\\b|\\bsnow (?:began|started|was falling|fell)\\b|\\bit was (?:still )?snowing')],
['fog',['fog'],re(`안개가 ${A}(?:꼈|끼|자욱|깔|피어)`,'霧が(?:出|立)','\\bfog (?:rolled|settled|crept)')],
['clear',['clear'],re(`(?:하늘|날씨|날)[이은는가도] ${A}(?:[가-힣]+게 )?(?:맑았|맑게|갰|갠|개었|화창)`,'맑게 (?:갰|갠|개[었인])','먹구름이 (?:걷|물러)','晴れ[たて渡]','\\b(?:sky|skies) (?:had )?cleared|\\bsun came out')]];
const FIRE='(?<!(?:가스|레인지|버너|난로|화로|스토브|담배|담뱃|모닥|라이터|성냥|가로등|향|벽난로)[의에]? ?)(?<![가-힣])불',LAMP='(?:조명|전등|스탠드|램프|촛불|형광등|무드등)[을를이가]?',OFF='(?:끄[고며자]|껐|끈(?: |$)|꺼[졌진져]|꺼지[고자며더]|불어 ?껐)',ON='(?:켰|켠|켜[졌진져고자니 ]|켜지[고자]|밝[혔히])';
const DARK=re(`${FIRE}[을이은도]? ?${A}${OFF}`,`${LAMP} ?${A}${OFF}`,'정전','電気を消し|明かりを消し|(?:灯り|明かり|電気)が消え','\\b(?:turned|switched|shut|flicked|flipped|clicked) (?:off|out) (?:(?:the|all|her|his|their) )*(?:[a-z]+ )?(?:lights?|lamps?)\\b|\\b(?:turned|switched|shut|flicked|flipped|clicked) (?:the|all the|her|his) (?:[a-z]+ )?(?:lights?|lamps?) (?:off|out)\\b|\\blights? (?:went|were|was|had gone) (?:out|off)\\b|blew out the candle'),LIGHT_ON=re(`${FIRE}[을이은도]? ?${A}${ON}`,`${LAMP} ?${A}${ON}`,'(?:電気|明かり|灯り)をつけ|(?:電気|明かり|灯り)がつ[いき]','\\b(?:turned|switched|flicked|flipped|clicked) on (?:(?:the|a|her|his|their) )?(?:[a-z]+ )?(?:lights?|lamps?)\\b|\\b(?:turned|switched|flicked|flipped|clicked) (?:the|her|his) (?:[a-z]+ )?(?:lights?|lamps?) on\\b|\\blights? (?:came|went) on\\b|lit (?:the |a )?candle');

// ---- 들고 다니거나 치울 수 있는 것 ----
// [태그, 한국어, 일본어, 닫거나 접으면 치운 것인지]. 한 글자 낱말(차 · 검 · 잔)은 그 글자만 있거나 아는 앞말이 붙은 때만.
const PROPS=[['umbrella|parasol','우산|양산','傘',1],['books?|novel|textbook','책|소설책|교과서|만화책','本',1],['(?:smart|cell)?phone','휴대폰|핸드폰|스마트폰|전화기','スマホ|携帯|電話'],['(?:coffee |tea ?|paper )?(?:cups?|mugs?)|coffee|tea','커피|찻잔|머그잔|머그컵|컵|잔|차','コーヒー|カップ|お茶'],['(?:wine ?)?glass(?:es)?|wine|beer|bottles?','와인|술잔|맥주|술병|병|잔','ワイン|グラス|瓶|ビール'],['(?:hand|shopping |paper |school )?bags?|backpack|suitcase|luggage','가방|배낭|봉투|짐|캐리어','鞄|カバン|荷物'],['candles?','양초|초','蝋燭|ろうそく'],['sword|blade|katana|knife|dagger|gun|pistol|rifle|bow and arrow|staff|spear','검|칼|총|활|지팡이|창','剣|刀|ナイフ|銃|杖|槍'],['flowers?|bouquet|rose','꽃|꽃다발|장미','花|花束|薔薇'],['letters?|paper|documents?|envelope|notebook','편지|서류|종이|공책|노트|봉투','手紙|書類|ノート',1],['guitar|violin|microphone','기타|바이올린|마이크','ギター|マイク'],['cigarettes?|smoke','담배','煙草|タバコ'],['plates?|food|cake|bread|dessert|meal','접시|음식|케이크|빵|디저트','皿|料理|ケーキ|パン'],['towel|blanket','수건|타월|담요|이불','タオル|毛布'],['lantern|flashlight|torch','랜턴|손전등|횃불|등불','ランタン|懐中電灯|松明'],['laptop|tablet|computer','노트북|태블릿|컴퓨터','パソコン|タブレット',1],['cat|dog|puppy|kitten','고양이|강아지|개','猫|犬'],['snow ?man','눈사람','雪だるま']].map(([en,ko,ja,shut])=>({en:r(en),in:new RegExp(`^(?:${en})$`,'i'),ko:new RegExp(`(?:^|[가-힣])(?:${ko.split('|').filter(x=>x.length>1).join('|')||'-'})$|^(?:종이|커피|유리|물|찻|와인|술|소주|맥주|맥|만화|소설|그림|장|단|식|목|권|소|빈|헌)?(?:${ko.split('|').filter(x=>x.length<2).join('|')||'-'})$`),ja:new RegExp(`(?:${ja})$`),shut:!!shut,pet:/cat/.test(en),flower:/flower/.test(en)}));
// 치우는 말: 1 내려놓음 · 둠, 2 닫음 · 접음(접는 물건만), 3 저절로(컵이 깨졌다), 4 꽂음(꽃은 그대로 보임)
const AWAY_KO=/(내려\s?놓|내려\s?[두둔뒀]|두었(?!던)|뒀(?!던)|두고|둔 (?:채|뒤|후)|놓아\s?[두둔뒀]|놓고|놓았(?!던)|놓은 (?:채|뒤|후)|올려\s?놓|세워\s?[두둔뒀놓]|기대어?\s?[두둔뒀놓]|걸어\s?[두둔뒀놓]|(?<!말을 )걸[었고]|치웠|치우[고며자]|(?<![아어여해셔려져가켜워와]\s?)버[렸려]|(?<![아어여해셔려져가켜워와]\s?)버리[고며]|(?:잃어|내)버[렸리려]|넣[었고어은]|맡[겼기긴]|건[넸네넨]|돌려\s?[주줬준]|떨어뜨[렸리린]|깨뜨[렸리린]|비[웠우운]|다\s?마[셨셔신시])|(닫[았고아은]|접[었고어은]|덮[었고어은])|(깨[졌진져]|떨어[졌진져]|사라[졌진져])|(꽂[았고아은])/g;
const AWAY_JA=/(置[いき]|入れ[たて]|立て[たかて]|しまっ|捨て|渡し|手放|片付け|落とし|預け)|(閉じ|閉め|畳ん|たたん)/g;
const NOT_KO=/^[가-힣]{0,2}\s?(?:지\s?(?:않|못|말)|려[고다는던]|으려|[을할]까|으면|면\s|라고|자고|고 싶|기로|기 전|기도 전|겠|ㄹ\s)|^[가-힣]?(?:을|ㄹ|리면|우면|지면|두면)/;
const AWAY_EN=/\b(?:put|set|placed|laid|left|dropped|threw|handed|gave|lost|returned|tossed|finished|stowed|tucked|let go of|(closed|folded|shut)) (?:(?:down|away|aside|back|up) )?(?:(?:him|me|them|you|her) )?(?:the|her|his|my|your|their|an?) ((?:(?!with|and|in|on|at|of|to|for|from|by|into|near|behind|as|while)[a-z'-]+ ?){1,3})/gi,NOT_EN=/\b(?:not|never|almost|nearly|would|could|should|will|if|to|[a-z]+n't)\s(?:[a-z]+\s)?$/i;
const TABLE=/(?:테이블|탁자|책상|식탁|협탁|선반|机|テーブル|棚|table|desk|shelf|counter)/i,BESIDE=/(?:앞|사이|눈앞)에 ?$/;
// 치우는 말 바로 앞의 목적어(우산을 · 우산은 · 우산)에 든 물건. '책과 가방을'처럼 묶인 것도 봅니다.
function objectKo(before,kind){
    const list=before.replace(/[,()*_~]/g,' ').trim().split(/\s+/),prop=t=>PROPS.filter(p=>p.ko.test(t));
    for(let i=list.length-1;i>=0&&i>list.length-8;i--){
        const t=list[i],stem=t.slice(0,-1),end=t.at(-1);let hit=null;
        if(/[을를]/.test(end))hit=prop(stem);else if(kind===3&&/[이가]/.test(end)||/[은는도만]/.test(end)){const p=prop(stem);if(p.length)hit=p;}else if(i===list.length-1&&prop(t).length)hit=prop(t);
        if(!hit)continue;for(let k=i-1;k>=0;k--){const m=list[k].match(/^(.+?)(?:과|와|이랑|랑|하고)$/);if(!m)break;hit.push(...prop(m[1]));}
        return hit;
    }
    return[];
}
// 본문에서 치우거나 내려놓은 물건. near: 바로 앞에 두어 아직 보이는 것(손에서는 놓음)
export function goneProps(text){
    const out=[],add=(list,kind,around,near)=>{for(const p of list)if((kind!==2||p.shut)&&!out.some(x=>x.prop===p&&!x.near))out.push({prop:p,near:near||p.pet||kind===4&&p.flower,table:kind===1&&TABLE.test(around)});};
    for(const s of sentences(text)){
        for(const m of s.matchAll(AWAY_KO)){const end=m.index+m[0].length,after=s.slice(end,end+12),before=s.slice(Math.max(0,m.index-80),m.index),kind=[1,2,3,4].find(i=>m[i]);if(NOT_KO.test(after)||/(?:안|못)\s$/.test(before))continue;add(objectKo(before,kind),kind,before.slice(-30),BESIDE.test(before));}
        for(const m of s.matchAll(AWAY_JA)){const before=s.slice(Math.max(0,m.index-50),m.index),at=Math.max(before.lastIndexOf('を'),before.lastIndexOf('は'));if(at<0||/^(?:[てで]?い?な[いか]|ず|よう)/.test(s.slice(m.index+m[0].length,m.index+m[0].length+6)))continue;const t=before.slice(0,at);add(PROPS.filter(p=>p.ja.test(t)),m[2]?2:1,before.slice(-20));}
        for(const m of s.matchAll(AWAY_EN)){if(NOT_EN.test(s.slice(Math.max(0,m.index-25),m.index)))continue;const list=m[2].trim().split(/\s+/);let p=[];for(let i=list.length;i&&!p.length;i--)p=PROPS.filter(x=>x.in.test(list[i-1])||i>1&&x.in.test(list.slice(i-2,i).join(' ')));add(p,m[1]?2:1,s.slice(m.index,m.index+m[0].length+30));}
    }
    return out;
}

// ---- 어디인지 ----
// 한 줄에 같은 장소의 다른 이름들. 맨 앞이 대표 이름입니다.
const PLACES='cafe|coffee ?shop|coffee ?house|tea ?house|tearoom\nbedroom|hotel room|motel room|guest ?room|dorm room\nliving room|lounge\nkitchen\nbathroom|restroom|washroom|bathtub|shower\nhallway|corridor\nclassroom|lecture hall\nlibrary\noffice|meeting room|conference room\nrooftop|roof terrace\nbalcony|terrace\nstreet|sidewalk|crosswalk|road|downtown\nalley|alleyway|back alley\npark\ngarden|flower field|greenhouse\nforest|woods|jungle|grove\nbeach|seaside|seashore|shore|coast|ocean|sea\nlake|pond\nriver|riverbank|riverside|stream\nmountain|hill|cliff\nfield|meadow|grassland\nstation|train station|subway station|train platform\ntrain|subway\nbus\nbus stop\ncar|taxi|cab\nairport\nairplane\nhospital|hospital room|infirmary|clinic|nurse\'s office\nstore|shop|convenience store|supermarket|grocery store|bookstore|bookshop\nmall|shopping mall|department store\nrestaurant|diner|bistro|izakaya|cafeteria\nbar|pub|tavern\nclub|night ?club\nhotel|inn\nchurch|cathedral|chapel\ntemple\nshrine\ncastle|palace\nthrone room\ndungeon\nprison|jail|cell\ncamp|campsite|campground\ntent\ncave|cavern\nruins\nship|boat|yacht|deck\nstage|backstage|concert hall\ntheater|theatre|cinema\ngym|gymnasium\npool|poolside|swimming pool\nlocker room|changing room|dressing room|fitting room\nschool|campus\nplayground\nyard|courtyard|backyard|schoolyard\nstairs|stairwell|staircase\nelevator\nlobby\nentrance|doorway|entryway|foyer|genkan\nbasement|cellar\nattic\nstudio\nlaboratory|lab\nworkshop\nwarehouse|factory\nfarm\nbarn|stable\nmarket|night market\nplaza|town square\nbridge\ntunnel\nparking lot\namusement park\nmuseum|art gallery\narena|stadium|colosseum\nbattlefield\ndesert\nonsen|hot spring|bathhouse|sauna\nveranda|porch|engawa\ndining room\nballroom|banquet hall\ntatami room\nhouse|apartment'.split('\n').map(x=>x.split('|'));
const PLACE_OF=new Map(PLACES.flatMap(list=>list.flatMap(x=>(/ \?/.test(x)?[x.replace(' ?',' '),x.replace(' ?','')]:[x]).map(w=>[w,list[0]])))),PLACE=new RegExp(`(?<![a-z])(?:${[...PLACE_OF.keys()].sort((a,b)=>b.length-a.length).join('|')})(?![a-z])`,'g');
// 큰 곳 안의 작은 곳. 같은 장면이라고 했으면 학교 → 교실은 옮긴 것이 아닙니다.
const PART={school:['classroom','hallway','gym','library','rooftop','hospital','locker room','stairs','yard','pool'],hotel:['bedroom','lobby','hallway','elevator','bathroom'],house:['bedroom','living room','kitchen','bathroom','hallway','entrance','stairs','basement','attic','balcony','yard','dining room','veranda'],castle:['throne room','ballroom','hallway','dungeon','stairs','yard'],camp:['tent'],station:['train'],hospital:['hallway','lobby']};
const OPEN=new Set(['street','alley','park','garden','forest','beach','lake','river','mountain','field','bus stop','rooftop','balcony','temple','shrine','camp','ruins','ship','playground','yard','farm','market','plaza','bridge','parking lot','amusement park','battlefield','desert','veranda']);
// 장소 이름이 들었지만 장소가 아닌 것(가로등 · 바 카운터 · 바다가 보이는 창), 멀리 보이는 것
const NO_PLACE=/\b(?:street|bar|ocean|sea|lake|river|mountain|garden|city|park|car|train|bus|beach|stage|pool|school|station|store|shop|castle|yard|field) (?:lamps?|lights?|counters?|stools?|views?|windows?|towels?|balls?|umbrellas?|chairs?|cue|signs?|bags?|uniforms?|bells?|clothes)\b|\b(?:parked|passing|distant|toy|model|chocolate|candy) [a-z]+|\bview of [a-z ]+|\b[a-z]+ (?:in|on|outside|through|beyond) (?:the )?(?:background|distance|horizon|window)\b/g;
export const placesOf=prompt=>{const hit=[...new Set([...low(prompt).replace(/_/g,' ').replace(NO_PLACE,' ').matchAll(PLACE)].map(m=>PLACE_OF.get(m[0])))];return hit.filter(x=>!hit.some(y=>PART[x]?.includes(y)));};
const kin=(a,b)=>a===b||!!PART[a]?.includes(b)||!!PART[b]?.includes(a),meet=(a,b)=>a.some(x=>b.some(y=>kin(x,y)));
// 비와 눈이 따라가도 되는 곳인지
const inOpen=prompt=>{const at=placesOf(prompt);return!/\b(?:interior|indoors?|inside|room)\b/i.test(prompt)&&(at.length?at.every(x=>OPEN.has(x)):/\boutdoors\b/i.test(prompt));};

// ---- 배경 태그 고르기 ----
const COUNT=/^(?:\d+\+?\s*(?:girls?|boys?|others?|people|persons?|women|men)|multiple (?:girls|boys|others)|solo|solo focus|couple|duo|trio|group|crowd|no humans|ensemble)$/i;
const ACT=/^(?:nsfw|explicit|sfw|sex|rating\b.*|hetero|yuri|yaoi|source#.*|target#.*|mutual#.*|masterpiece|best quality|absurdres|highres|year \d+|very aesthetic|no text)$|\b(?:sex|vaginal|anal|oral|fellatio|cunnilingus|penis|pussy|cum|missionary|cowgirl position|doggystyle|girl on top|handjob|paizuri|breasts?|nipples?|ass|erection|orgasm|penetration|straddling|dynamic pose|motion blur|motion lines|speed lines|height difference|size difference|age difference|depth of field|blurry|bokeh|focus|view|shot|pov|close-?up|upper body|full body|portrait|dutch angle|fisheye|from (?:side|above|below|behind|outside)|perspective|speech bubble|eye contact|looking at \w+|facing \w+|side by side|face to face|holding hands|hug|kiss|another|lap pillow|shar(?:ed|ing)|(?:rim|key|back|side|cinematic|dramatic|studio|volumetric) ?light(?:ing)?)\b/i;
const PEOPLE=/^(?:a |the |two |three |one )?(?:\w+ )?(?:girls?|boys?|m[ae]n|wom[ae]n|person|people|couple|they|she|he)\b|\b(?:girl|boy|man|woman|she|he|her|his|them|each other)\b/i;
const LAID=/\b(?:on|over|in|under|beside|against|by|near)\b(?: (?:the|a|an))? (?:chair|floor|bed|table|desk|sofa|couch|hook|rack|wall|hanger|corner|closet|window|door|ground|shelf|counter|bench)\b|\b(?:rack|closet|wardrobe|hanger|laundry|store|shop|display)\b/i;
// 아는 가구 · 소품 · 건물 · 자연. 태그의 마지막 낱말이 여기에 있어야 배경입니다.
const NOUN=new Set(`seat chair armchair stool bench sofa couch table desk counter bed futon mattress pillow cushion blanket towel curtain drape blind rug carpet mat shelf bookshelf bookcase cabinet cupboard drawer dresser vanity nightstand wardrobe closet rack locker mirror clock lamp lantern chandelier candle candlestick candelabra fireplace hearth stove oven microwave fridge refrigerator sink faucet toilet tub television tv monitor screen computer keyboard laptop tablet phone smartphone telephone radio speaker projector blackboard whiteboard chalkboard board poster painting picture frame photo photograph calendar map globe statue figurine sculpture doll teddy plushie toy ornament decoration vase pot plant flowerpot flower rose lily sunflower tulip petal blossom bouquet banner flag sign signboard billboard menu book bookmark novel textbook magazine newspaper paper letter envelope document file folder notebook pen pencil box crate basket barrel bag suitcase luggage cup mug teacup teapot kettle pan glass bottle jar plate bowl dish tray cutlery fork spoon knife chopstick tableware tablecloth napkin food cake bread pastry dessert meal fruit snack coffee tea wine beer drink cocktail juice umbrella parasol room window windowsill windowpane door gate wall floor floorboard ceiling roof pillar column stair step ladder railing handrail fence aisle entrance exit escalator arch archway beam tile brick partition shoji tatami kotatsu fusuma chimney pipe cable wire pole streetlight streetlamp light spotlight lightbulb headlight pavement path pathway trail lane highway intersection rail railroad track platform building skyscraper tower skyline cityscape city town village district neighborhood storefront stall stand kiosk machine truck bicycle bike motorcycle scooter carriage wagon cart helicopter tree bush shrub hedge grass lawn leaf foliage vine ivy moss branch trunk log rock stone boulder pebble sand dune wave waterfall fountain water island sky cloud horizon ground dirt mud soil snow ice icicle puddle raindrop rainbow firefly butterfly bird crow seagull cat dog puppy kitten fish steam smoke dust firework bonfire campfire fire flame ember torch bubble confetti sword blade katana dagger gun pistol rifle staff spear shield weapon armor arrow guitar piano drum violin microphone instrument speaker ball game console controller dice card chessboard camera telescope microscope key coin money gift present balloon tool rope cage altar cross bell throne coffin tomb tombstone gravestone grave cemetery graveyard torii scroll potion crystal cauldron broom bucket hook hanger laundry trash can bin garbage ashtray cigarette lighter medicine pill syringe wheelchair stretcher podium lectern goal net hoop treadmill dumbbell barbell sandbag container tank aquarium monument lighthouse windmill wheel carousel swing slide seesaw sandbox snowman tent stop lot set display rubble debris wreckage interior exterior indoor outdoor scenery landscape case ray pew sheet bedsheet register barrier chime hammock equipment winter summer spring autumn christmas halloween festival`.split(' '));
for(const w of PLACE_OF.keys())NOUN.add(w.split(' ').at(-1));
const TAIL=/^(?!high)[a-z]+(?:room|shop|store|house|stand|lamp|light|board|case|table|chair|desk|shelf|door|window|yard|way|road|field|scape|tree|pot|bed|floor|wall)$/;
const noun=w=>{for(const x of [w,w.replace(/s$/,''),w.replace(/es$/,''),w.replace(/ves$/,'f'),w.replace(/ies$/,'y')])if(NOUN.has(x)||TAIL.test(x))return x;return'';};
const SPLIT=/ (?:on|in|at|with|behind|over|under|near|by|between|beside|against|from|through|along|around|across|outside|inside|next to|for|to) /,STATE=/ (?:open|closed|drawn|ajar|on|off|nearby|outside|inside|above|below|behind|everywhere)$/,BACK=/^(?:simple|plain|white|black|gr[ae]y|gradient|colored|abstract) background$/;
// 움직임이 아니라 물건 · 풍경을 꾸미는 ~ing
const SCENIC=/^(?:lightning|ceiling|building|painting|clothing|awning|railing|evening|morning|raining|snowing|burning|falling|flickering|glowing|hanging|floating|running (?:water|track)|standing (?:lamp|sign|screen|mirror)|folding|parking|dining|living|waiting|meeting|changing|dressing|fitting|swimming pool|washing machine|writing desk|cutting board|sleeping bag|reading (?:lamp|room|nook)|shopping (?:mall|bag|bags|street|district|cart)|vending|sewing machine|training (?:ground|room|hall)|blooming|drifting|rising|setting|shining|flowing|swaying|crackling|melting|withering|surrounding|towering|winding|boxing ring|punching bag|steering wheel|king) ?/;
const things=t=>{const head=t.split(SPLIT)[0].replace(STATE,''),parts=head.split(' of ');return parts.map(x=>x.split(' ').at(-1)).concat(head.match(/^(.+?) [a-z]+ing$/)?.[1].split(' ').at(-1)??[]).map(noun).filter(Boolean);};
export const isSetting=tag=>{
    const t=plain(tag).replace(/^(?:an?|the) /,'');if(!t||words(t)>9||COUNT.test(t)||ACT.test(t))return false;const thing=/snow ?m[ae]n|treasure chest|teddy bear|magic circle/.test(t);
    if(PEOPLE.test(t)&&!thing||/ (?:in|on|to|at|from|under|between) (?:[a-z]+ )?(?:hands?|arms?|fingers|mouth|lips|teeth|lap|head|shoulders?|face|knees?|legs?)$/.test(t)||/^[a-z]+ing\b/.test(t)&&!SCENIC.test(t))return false;
    if(wearing(t))return LAID.test(t)&&!/barefoot|bare |nude|naked|undress|less\b/.test(t)||/\b(?:wine|beer|cocktail|shot|drinking) glasses\b/.test(t)||!wearing(t.split(SPLIT)[0].split(' ').at(-1))&&things(t).length>0&&!/\bin [a-z ]*$/.test(t);
    if(airOf(t).length||SUN.test(t)||MOON.test(t)||LIT.test(t)||DIM.test(t))return words(t)<=8;
    const at=t.match(/^(?:on|in|at|by|under|near|behind|against|inside|outside|beside|next to) (?:an? |the )?(.+)$/)?.[1];if(at)return placesOf(at).length>0&&things(at).length>0;
    return thing||BACK.test(t)||things(t).length>0;
};
export const settingTags=prompt=>splitTags(prompt).filter(isSetting);
export const clockOf=prompt=>valuesOf(settingTags(prompt),'time')[0];

// ---- 얼마나 지났는지 ----
const N='(?:하루|이틀|사흘|나흘|닷새|열흘|며칠|몇\\s?일|보름|일주일|반년|(?:한|두|세|네|몇|여러)\\s?(?:주일|주|달|개월|해)|\\d+\\s?(?:일|주일|주|개월|달))',Y='(?:(?:\\d+|몇|수|십|수십|여러|일|이|삼|사|오)\\s?년|몇\\s?해)';
const LATER=x=>`${x}\\s?(?:이|가|간|도|은|는)?\\s?(?:더\\s|훌쩍\\s|쯤\\s?|정도\\s?(?:가\\s)?|넘게\\s)?(?:지났(?!으면)|지나(?:고|자|서|\\s|,|$)|흘렀|흘러|흐르고|흐른 (?:뒤|후)|지난 (?:뒤|후|어느)|의 세월이)|${x}\\s?(?:뒤|후(?!회)|만에)(?!에\\s?(?:있을|열릴|할|갈|올|떠날|만날|치를)|에나|에야|엔|이?면|로\\s|까지|의\\s(?!어느|일)|를|가\\s(?!되|됐)|쯤?이?면)`,G='(?<![가-힣\\d])';
const DAYS=new RegExp(`${G}(?:${LATER(N)})`,'g'),YEAR=new RegExp(`${G}(?:${LATER(Y)})`,'g');
const NEXT=/(?<![가-힣])(?:다음\s?날|이튿날)(?!의 (?:시험|약속|일정|계획|준비)|을|까지|로|이?면|엔|에는? 있을| (?:입을|있을|쓸|먹을|할|갈|올|떠날|만날|열릴|시험|수업|약속|일정|회의|출근|등교|계획|준비))|翌日(?!の(?:試験|約束|準備|予定))|翌朝|次の(?:日|朝)|\b(?:the )?(?:next|following) (?:day|morning)\b|\b(?:days?|weeks?|months?|years?) (?:later|passed|had passed|went by)\b/gi;
const WEEK=/(?<![가-힣])다음\s?(?:주|달|해)(?:가\s?(?:되|됐|왔|찾아)|\s(?:아침|월요일|화요일|수요일|목요일|금요일|토요일|일요일)|,)|数日(?:後|が)|数週間(?:後|が)|一週間後|か月後|\b(?:the )?(?:next|following) (?:week|month|year)\b/gi;
const DAWNED=/(?<![가-힣])아침이\s?(?:밝[았아자]|되[었어자]|됐|왔|찾아[왔와])|날이\s?(?:밝[았아자]|샜|새자)|아침\s?햇살에\s?(?:눈을|잠)|아침에\s?(?:깼|깨어|일어났|눈을)|朝が来|朝になっ|\bmorning (?:came|arrived|broke)\b/gi;
// 계획 · 걱정 · 이야기 속의 날짜. 문장이 그 말로 시작하면('이틀 뒤, …') 실제로 지난 것입니다.
const PLAN=/이야기|얘기|걱정|계획|예정|약속|기다[리렸려]|기로|자고\s|다고\s?(?:말|했|하|생각|들)|다는\s|라는\s|상상|떠올|생각|고민|준비|궁금|기대|[을를할갈될올날] (?:것|거|예정|생각|터|때)|겠|話|約束|予定|心配|計画|\b(?:would|will|going to|plan(?:s|ned)?|worr(?:y|ied)|exam|until|about|talked|promised|wait(?:ed|ing)?)\b/i,FIRM=/기로\s?(?:했|약속|결)|자고\s?(?:했|약속|말|제안)|예정이|[을할갈될올날] (?:것이다|거야|예정)|겠(?:다|지)|\bwill\b|going to/i;
const LEAD=/^[\s"'(\[*_~—\-,]*(?:(?:그리고|그로부터|그렇게|바로|하지만|그런데|그러나|어느덧|어느새|마침내|결국|약|꼬박|대략|정확히|또|또다시|그|그 일이 있고|그 일이 있은|then|and|but|about|some|it was|by|on|a few|several|many|\w+|そして)[\s,]+){0,2}$/i;
const happened=(list,re)=>list.some(s=>[...s.matchAll(re)].some(m=>{const start=LEAD.test(s.slice(0,m.index))&&!/(?:다음|about) $/.test(s.slice(0,m.index));return start?/^\s?[,、]/.test(s.slice(m.index+m[0].length))||!FIRM.test(s.slice(m.index)):!PLAN.test(s);}));
const MEMORY=/회상|기억\s?속|그\s?시절|어린\s?시절|(?:년|해|달|주)\s?전|꿈을\s?꾸|꿈\s?속|예전(?:에|의)|옛날|그날(?:의|은|도)?|떠올[리렸랐]|상상\s?속|回想|夢の中|夢を見|昔|年前|あの日|\b(?:flashback|remember(?:ed|s)|recalled|dream(?:ed|t|ing)?|years? ago|back then|in (?:her|his|my) (?:dream|memory)|imagined)\b/i;
const AWAKE=/현실로|회상에서|생각에서\s?(?:빠져|깨)|꿈에서\s?깨|정신을\s?차|다시\s?지금|현재로|我に返|現実に|\b(?:back (?:to|in) (?:reality|the present)|snapped (?:out|back)|woke up|came back to)\b/i,EYES=/눈을\s?[떴뜨]|目を覚ま/,WOKE=/(?<![가-힣])잠에서\s?(?:깼|깨어|일어났)|알람\s?소리|目を覚ま|\bwoke up\b/i,DREAM=/(?:꿈|기억|회상|상상|추억)\s?속|夢の中|回想の中|\bin (?:the|her|his|my|their) (?:dream|memory)\b/i;
// day: 분명히 날이 바뀜, woke: 잠에서 깸(날이 바뀌었는지는 모름), eyes: 눈만 뜸, dream: 아직 꿈 · 기억 속
export const passed=text=>{const list=sentences(text),years=happened(list,YEAR)||/年後|数年(?:後|が)|\byears (?:later|passed|had passed|went by)\b/i.test(text)||/세월이\s?(?:흘렀|흘러|지났)/.test(text),eyes=EYES.test(text),awake=AWAKE.test(text);return{day:years||[DAYS,NEXT,WEEK,DAWNED].some(x=>happened(list,x)),years,memory:MEMORY.test(text),awake:awake||eyes,eyes:eyes&&!awake,woke:WOKE.test(text),dream:DREAM.test(text)};};

// ---- 빠진 배경 채우기 ----
const headOf=tag=>plain(tag).replace(/[^a-z\s-]/g,' ').trim().split(/\s+/).at(-1).replace(/(?<=[a-z]{3})s$/,'');
const CUT=Object.fromEntries([...EN.map(x=>[x.v,x.en]),['sun',SUN_],['moon',MOON_]].map(([k,en])=>[k,new RegExp(`(^|[^a-z])(?:(?:in|at|under|during|by|on) (?:the )?)?(?:${en})(?![a-z])`,'gi')]));
// 태그에서 안 맞는 시간 · 날씨 · 빛만 뺍니다: night street → street, night → (없앰)
function without(tag,keys){
    let t=tag;for(const k of keys)t=t.replace(CUT[k],'$1');t=t.replace(/\s+/g,' ').replace(/(::|[{[]) /g,'$1').replace(/ (::|[}\]])/g,'$1').trim();const left=plain(t);
    return left&&!/^(?:sky|lights?|scene|weather|clear|starry|glow|looking)$/.test(left)&&(isSetting(tag)?things(left).length>0:words(left)>1||tagKind(left)==='pose')?[t]:[];
}
const MAIN=['rain','snow','clear'],NEAR={dawn:['dawn','day'],day:['day','dawn'],dusk:['dusk','night'],night:['night','dusk']},weak=(text,v)=>new RegExp([...TIME,...SKY].find(x=>x[0]===v)[2],'i').test(text);
const FILL_MAX=10;
// 시간 · 날씨 · 불빛을 하나로 정하고, 거기에 맞게 태그를 고치는 함수(fit)를 돌려줍니다. free: 시간이 건너뛰었거나 옮긴 장면이라 AI가 쓴 것을 믿음
function airFor(tags,old,said,{free=false,skip=false}={}){
    const now=nowOnly(said),had=valuesOf(old,'time')[0],vals=valuesOf(tags,'time'),all=tags.map(plain).filter(t=>!wearing(t)&&words(t)<=6),shine=!vals.length&&(all.some(t=>MOON.test(t))?'night':all.some(t=>SUN.test(t))&&had==='night'?'day':''),cand=vals.length?vals:shine?[shine]:[],say=told(sentences(now).filter(s=>!/구름|폭풍|雲|嵐|\bstorm|\bclouds?\b/i.test(s)).join('\n'),TOLD); /* 먹구름에 어두워진 것은 밤이 아님 */
    let time;
    if(say)time=(cand.includes(say[0])?say[0]:cand.find(v=>say[1].includes(v)))??cand.find(v=>v!==had&&weak(now,v))??(say[1].includes(had)?had:say[0]);
    else if(!cand.length)time=skip?undefined:had;
    else if(cand.includes(had)&&!free)time=had;
    else time=!had||free?cand[0]:cand.find(v=>NEAR[v].some(x=>x!==had&&weak(now,x)))??had;
    // 날씨: 비 · 눈 · 맑음은 하나만. 구름과 안개는 맑음하고만 어긋납니다.
    const ended=Object.keys(DRY).filter(k=>lastOf(now,DRY[k])>lastOf(now,SKY_TOLD.find(x=>x[0]===k)[2])),air=told(now,SKY_TOLD),begun=air&&!ended.includes(air[0])?air[0]:'',main=list=>list.find(v=>MAIN.includes(v)),was=valuesOf(old,'sky'),had2=main(was)??was[0],sky0=valuesOf(tags,'sky').filter(v=>!ended.includes(v)),own=main(sky0)??(had2&&MAIN.includes(had2)?undefined:sky0[0]),kept=had2&&!ended.includes(had2)?had2:undefined;
    let sky;
    if(begun&&MAIN.includes(begun))sky=begun;
    else if(!own)sky=kept??sky0[0];
    else if(sky0.includes(kept))sky=kept;
    else sky=!had2||!kept||free||weak(now,own)?own:kept;
    const dark=lastOf(now,DARK),lit=lastOf(now,LIGHT_ON),lamp=dark>lit?'off':lit>dark?'on':'';
    const fit=tag=>{
        const t=plain(tag);if(!t||t.includes(',')||words(t)>6||wearing(t))return[tag];
        if(lamp==='off'&&LIT.test(t)&&!/dim|neon/.test(t)||lamp==='on'&&DIM.test(t))return[];
        if(lamp==='on'&&/^(?:dark(?:ened)?|unlit) /.test(t)&&placesOf(t).some(x=>!OPEN.has(x)))return[tag.replace(/\b(?:dark(?:ened)?|unlit) /i,'')];
        const keys=airOf(t).filter(x=>x.g==='time'?time&&x.v!==time:ended.includes(x.v)||(MAIN.includes(x.v)?sky&&x.v!==sky:sky==='clear')).map(x=>x.v);
        if(time==='night'&&SUN.test(t)&&!keys.includes('day'))keys.push('sun');if(time==='day'&&MOON.test(t))keys.push('moon');
        return keys.length?without(tag,keys):[tag];
    };
    return{time,sky,said:!!say,lamp,fit,was:{time:had,sky:had2}};
}
// 그 시간 · 날씨를 나타내는 앞 장면의 태그(없으면 기본 낱말)
const airTag=(old,v)=>old.find(t=>{const p=plain(t);return hasAir(p)&&airOf(p).every(x=>x.v===v)&&!placesOf(p).length&&words(p)<=3;})??WORD[v];
// prev: 앞 장면의 배경, next: AI가 쓴 이번 배경(인원 · 구도 포함), story: 앞 그림 뒤의 본문. how: 'same' · 'back' · 'later' · 'move'(때와 날씨만 이어 감)
export function mergePlace(prev,next,story,{how='same'}={}){
    const said=narration(story),old=settingTags(prev);let tags=splitTags(next);if(!old.length)return tags.join(', ');
    const move=how==='move'||movedPlace(prev,next),air=airFor(tags,old,said,{free:how==='later'||move,skip:how==='later'}),{time,sky,lamp,fit}=air,has=(v,g,list)=>valuesOf(list,g).includes(v),add=[];
    tags=tags.flatMap(fit);
    const both=tags.map(plain).filter(t=>DIM.test(t)||BRIGHT.test(t));if(both.length>1)tags=tags.filter(t=>{const p=plain(t);return!(DIM.test(p)||BRIGHT.test(p))||DIM.test(p)===DIM.test(both[0]);});
    const open=inOpen(next);
    if(time&&!has(time,'time',tags))add.push(airTag(old,time));
    if(sky&&!has(sky,'sky',tags)&&(move?open:air.was.sky||open))add.push(airTag(old,sky));
    if(move)return[...new Set([...tags,...add])].join(', ');
    const gone=goneProps(said).filter(g=>!g.near),now=low(tags.join(', ')),places=placesOf(now),glow=tags.filter(t=>LIT.test(t)&&!old.includes(t)),unlit=tags.some(t=>DIM.test(plain(t)));
    for(const raw of old)for(const t of fit(raw)){
        const p=plain(t),k=airOf(p);
        if(k.length&&!things(p).some(x=>!/^(?:sky|cloud|snow|raindrop)$/.test(x))){for(const x of k)if((x.g==='time'?time===x.v:x.v!==sky)&&!has(x.v,x.g,[...tags,...add])&&(x.g==='time'||!valuesOf([...tags,...add],'sky').some(v=>!MAIN.includes(v))&&sky!=='clear')){add.push(t);break;}continue;}
        if(!time&&(SUN.test(p)||MOON.test(p))||time==='dusk'&&/blue sky|daylight/.test(p)||time&&time!=='night'&&MOON.test(p)||air.said&&time!==air.was.time&&SUN.test(p))continue;
        if(DIM.test(p)&&(lamp==='on'||glow.length)||LIT.test(p)&&(unlit||tags.some(x=>LIT.test(x)))||BACK.test(p)&&places.length)continue;
        if(gone.some(g=>g.prop.en.test(p)))continue;
        const own=placesOf(p),head=headOf(t);if(own.length&&places.length&&(!meet(own,places)||own.every(x=>places.includes(x))&&PLACE_OF.has(p.replace(/ interior$/,''))))continue;
        if(head&&new RegExp(`\\b${head.replace(/[.*+?^${}()|[\]\\-]/g,'\\$&')}s?\\b`).test(now))continue;
        add.push(t);
    }
    for(const g of gone)if(g.table){const was=old.find(t=>g.prop.en.test(t))??'';const word=(was.match(g.prop.en)?.[0]??'').replace(/[^a-z ]/gi,'').trim();if(word&&!g.prop.en.test(now)&&!add.some(t=>g.prop.en.test(t)))add.push(`${word} on table`);}
    return[...new Set([...tags,...add.slice(0,FILL_MAX)])].join(', ');
}
// 같은 장소라고 했지만 장소 이름이 아예 다르면 옮긴 것
const at=prompt=>placesOf(settingTags(prompt).join(', '));
export function movedPlace(prev,next){const a=at(prev),b=at(next);return!!a.length&&!!b.length&&!meet(a,b);}
// 두 배경에 같은 장소가 분명히 적혀 있는지
export const sharePlace=(prev,next)=>meet(at(prev),at(next));
// 손에 든 것: "holding red umbrella" → red umbrella. 오래 들고 다니는 것만 이어 갑니다.
const HELD=r('umbrella|parasol|(?:shopping |paper |school )?bags?|backpack|suitcase|basket|bouquet|sword|katana|staff|spear|lantern|torch|guitar case');
export const heldIn=prompt=>splitTags(prompt).map(t=>t.match(/^(?:holding|carrying|sharing|gripping|clutching) (?:an? |the |her |his )?(.+)$/i)?.[1]).filter(x=>x&&HELD.test(x)&&x.split(' ').length<=4).slice(0,2);
const BUSY=/\b(?:holding|carrying|hands?|arms?|hug\w*|embrac\w*|carry\w*|reach\w*|grab\w*|cook\w*|typing|writing|playing|lying|sleeping|sleep|bath\w*|shower\w*|swim\w*|clapping|waving|fist|fists|fight\w*|climb\w*|crawl\w*|all fours|sex|drinking|eating)\b/i;
export const canHold=action=>!BUSY.test(String(action??''));
export const putDown=(held,text)=>{const gone=goneProps(narration(text));return held.filter(x=>!gone.some(g=>g.prop.en.test(x)));};
