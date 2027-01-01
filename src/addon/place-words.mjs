// 씬북+ · 배경 이어 가기 (65차): 배경 태그만 골라내기, 장소 · 시간 판단, 빠진 배경 채우기, 끝난 것(비가 그침 · 우산을 두고 옴) 빼기.
// AI를 부르지 않습니다. 인원 · 자세 · 행위 · 구도는 배경으로 보지 않습니다 → 다음 그림으로 넘어가지 않습니다.
import { tagKind } from './outfit-words.mjs';
import { narration } from './outfit-proof.mjs';
import { splitTags } from '../prompt-order.mjs';

const r=x=>new RegExp(`(?:^|[^a-z])(?:${x})(?![a-z])`,'i'),low=x=>String(x??'').toLowerCase();
// [값, 태그, 본문]
const TIME=[['dawn','dawn|sunrise|early morning','새벽|동이 트|동틀|夜明け|明け方|dawn|sunrise'],['day','day|daytime|morning|noon|midday|afternoon','아침|한낮|대낮|정오|오후|날이 밝|朝|昼|午後|morning|noon|afternoon|daylight'],['dusk','sunset|dusk|twilight|evening|golden hour','노을|해\\s?질|해가 (?:지|졌|저물)|저녁|석양|땅거미|夕|日が暮れ|sunset|dusk|evening|sun (?:set|went down|had set)'],['night','night|midnight|night sky|late night','밤(?!새)|어두워졌|캄캄|깜깜|자정|夜|暗くな|night|dark fell|got dark|darkness fell|sun had set']];
const SKY=[['rain','rain|raining|rainy|drizzle|heavy rain|downpour','비가|빗|소나기|雨|rain|drizzle'],['snow','snow|snowing|snowfall|snowy|blizzard','눈이 (?:내|오|쏟)|눈발|함박눈|雪|snow'],['clear','clear sky|blue sky|sunny|clear weather','맑|개었|갰|晴|sunny|sky cleared|sun came out'],['fog','fog|mist|foggy|misty','안개|霧|fog|mist'],['cloud','cloudy|overcast|cloudy sky','흐려|흐린|구름|曇|cloud|overcast']];
const GROUPS=[['time',TIME],['sky',SKY]];
export const groupOf=tag=>{for(const [g,L]of GROUPS)for(const [v,en]of L)if(r(en).test(tag)&&!r('wet|puddle|knight').test(tag))return[g,v];return null;};
const SUN=r('sunlight|sunbeams?|sunshine|golden hour|(?:orange|blue|bright) sky|sunset (?:glow|light)|daylight'),MOON=r('moon|moonlight|moonlit|stars|starry(?: sky)?|night sky');
const LIT=r('(?:bright|warm|soft|dim|indoor|lamp|ceiling|fluorescent|candle|neon|cozy) ?(?:light(?:ing|s)?|glow|room)|(?:lamp|candle|fire)light|lights? on|lit (?:lamp|candle|room)|well-lit|brightly lit');
const DRY={rain:/(?:비|빗줄기|소나기|빗발)[가는도]?\s?(?:완전히 |어느새 |마침내 |그제야 |이미 )*(?:그쳤|그치|멎|멈췄|멈추|갰|개었|개고)|雨が(?:止|上が|あが)|(?:rain|storm|drizzle|downpour)(?:ing)? (?:had |has |finally |soon )*(?:stopped|ceased|ended|let up|passed)|stopped raining/i,snow:/눈(?:이|은|발이)\s?(?:완전히 |어느새 |마침내 )*(?:그쳤|그치|멎|멈췄)|雪が(?:止|やん)|(?:snow|blizzard)(?:ing)? (?:had |has |finally )*(?:stopped|ceased|ended)|stopped snowing/i,fog:/안개[가는]?\s?(?:걷혔|걷히|사라)|霧が晴|(?:fog|mist) (?:had |has )?(?:lifted|cleared)/i};
const DARK=/불(?:을|이)?\s?(?:모두 |다 |탁 |툭 )*(?:끄고|끄며|껐|꺼졌|꺼지|끈 (?:뒤|후|채))|(?:조명|전등|스탠드|램프|촛불|형광등)[을를이가]?\s?(?:모두 |다 )*(?:끄고|끄며|껐|꺼졌|꺼지|불어 껐)|정전|電気を消し|明かりを消し|灯りが消え|(?:turned|switched|shut) (?:off )?(?:the |all the )?(?:lights?|lamp)(?: off)?|lights? (?:went|were) (?:out|off)|blew out the candle/i,LIGHT_ON=/불(?:을|이)?\s?(?:켰|켜졌|켜고|밝혔)|(?:조명|전등|스탠드|램프|촛불)[을를이가]?\s?(?:켰|켜졌|켜고|밝혔)|電気をつけ|明かりをつけ|(?:turned|switched) on (?:the |a )?(?:lights?|lamp)|lit (?:the |a )?candle/i;
// 들고 다니거나 치울 수 있는 것: [태그, 한국어, 일본어]
const PROPS=[['umbrella|parasol','우산|양산','傘'],['books?|novel|textbook','책|소설책|교과서','本'],['(?:smart|cell)?phone','휴대폰|핸드폰|스마트폰|전화기','スマホ|携帯|電話'],['(?:coffee |tea ?|paper )?(?:cups?|mugs?)|coffee|tea','커피|찻잔|머그잔|머그컵|컵|잔|차','コーヒー|カップ|お茶'],['(?:wine ?)?glass(?:es)?|wine|beer|bottles?','와인|술잔|맥주|술병|병|잔','ワイン|グラス|瓶|ビール'],['(?:hand|shopping |paper |school )?bags?|backpack|suitcase|luggage','가방|배낭|봉투|짐|캐리어','鞄|カバン|荷物'],['candles?','촛불|초|양초','蝋燭|ろうそく'],['sword|blade|katana|knife|dagger|gun|pistol|rifle|bow and arrow|staff|spear','검|칼|단검|총|권총|활|지팡이|창','剣|刀|ナイフ|銃|杖|槍'],['flowers?|bouquet|rose','꽃|꽃다발|장미','花|花束|薔薇'],['letters?|paper|documents?|envelope|notebook','편지|서류|종이|공책|노트|봉투','手紙|書類|ノート'],['guitar|violin|microphone','기타|바이올린|마이크','ギター|マイク'],['cigarettes?|smoke','담배','煙草|タバコ'],['plates?|food|cake|bread|dessert|meal','접시|음식|케이크|빵|디저트','皿|料理|ケーキ|パン'],['towel|blanket','수건|타월|담요|이불','タオル|毛布'],['lantern|flashlight|torch','랜턴|손전등|횃불|등불','ランタン|懐中電灯|松明'],['laptop|tablet|computer','노트북|태블릿|컴퓨터','パソコン|タブレット'],['cat|dog|puppy|kitten','고양이|강아지|개','猫|犬'],['snow ?man','눈사람','雪だるま']].map(([en,ko,ja])=>({en:r(en),src:new RegExp(`(?:^|[^a-z])(?:${en})(?![a-z])|(?<![가-힣])(?:${ko})|${ja}`,'i')}));
const AWAY=/내려놓|내려\s?두|두고|놓아\s?두|놓고|올려놓|세워\s?[두놓]|기대어?\s?[두놓]|치웠|치우|버렸|버리고|잃어버|접어\s?넣|집어넣|맡겼|맡기|건넸|건네|돌려\s?[주줬]|떨어뜨|깨[졌뜨]|닫았|접었|덮었|비웠|다 마셨|置[いき]|しまっ|捨て|渡し|手放|片付け|落と|put (?:\w+ ){1,5}(?:down|away|back)|(?:put|set|placed|laid|left|dropped|threw|handed|gave|closed|folded|finished|lost) (?:the|her|his|my|your|their|a)\b|let go of/i,AWAY_NOT=/지\s?(?:않|못)|려고|려다|ㄹ까|을까|なかった|ない|\b(?:not|never|n't|almost|would|could)\b/i;
const TABLE=/(?:테이블|탁자|책상|식탁|협탁|선반|机|テーブル|棚|table|desk|shelf|counter)/i;
// 배경이 아닌 것
const COUNT=/^(?:\d+\+?\s*(?:girls?|boys?|others?|people|persons?|women|men)|multiple (?:girls|boys|others)|solo|solo focus|couple|duo|trio|group|crowd|no humans|ensemble)$/i;
const ACT=/^(?:nsfw|explicit|sfw|sex|rating\b.*|hetero|yuri|yaoi|source#.*|target#.*|mutual#.*|masterpiece|best quality|absurdres|highres|year \d+|very aesthetic|no text)$|\b(?:sex|vaginal|anal|oral|fellatio|cunnilingus|penis|pussy|cum|missionary|cowgirl position|doggystyle|girl on top|handjob|paizuri|breasts?|nipples?|ass|erection|orgasm|penetration|straddling|dynamic pose|motion blur|motion lines|speed lines|height difference|size difference|age difference|depth of field|blurry|bokeh|focus|view|shot|pov|close-?up|upper body|full body|portrait|dutch angle|fisheye|from (?:side|above|below|behind|outside)|perspective|speech bubble|eye contact|looking at \w+|facing \w+|side by side|face to face|holding hands|hug|kiss|another)\b/i;
const PEOPLE=/^(?:a |the |two |three |one )?(?:\w+ )?(?:girls?|boys?|m[ae]n|wom[ae]n|person|people|couple|they|she|he)\b|\b(?:girl|boy|man|woman|she|he|her|his|them|each other)\b/i;
const LAID=/\b(?:on|over|in|under|beside|against|by|near)\b(?: (?:the|a|an))? (?:chair|floor|bed|table|desk|sofa|couch|hook|rack|wall|hanger|corner|closet|window|door|ground|shelf|counter|bench)\b|\b(?:rack|closet|wardrobe|hanger|laundry|store|shop|display)\b/i;
export const isSetting=tag=>{const t=low(tag).replace(/[{}[\]]/g,'').replace(/^-?\d*\.?\d+::|::$/g,'').trim();if(!t||COUNT.test(t)||ACT.test(t))return false;if(groupOf(t)||SUN.test(t)||MOON.test(t)||LIT.test(t))return t.split(' ').length<=8;if(PEOPLE.test(t))return false;const kind=tagKind(t);const known=PROPS.some(p=>p.en.test(t))||placesOf(t).length>0;return(!kind||kind==='body'&&known||LAID.test(t)||/\b(?:seat|counter|street|road|trail|room|standing lamp|sign|bridge|stand|stop)$/.test(t))&&t.split(' ').length<=9;};
export const settingTags=prompt=>splitTags(prompt).filter(isSetting);

// ---- 어디인지 · 얼마나 지났는지 ----
const PLACES='cafe|coffee shop|bedroom|living room|kitchen|bathroom|bathtub|shower|hallway|corridor|classroom|library|office|meeting room|rooftop|balcony|street|alley|road|park|garden|forest|woods|beach|ocean|sea|lake|river|mountain|field|station|train|subway|bus|bus stop|car|taxi|airport|airplane|hospital|infirmary|store|shop|supermarket|convenience store|mall|restaurant|bar|pub|club|hotel|hotel room|church|temple|shrine|castle|palace|throne room|dungeon|prison|cell|tavern|inn|camp|tent|cave|ruins|ship|boat|deck|stage|theater|cinema|gym|pool|locker room|school|playground|yard|courtyard|stairs|stairwell|elevator|lobby|entrance|doorway|basement|attic|studio|laboratory|workshop|warehouse|farm|barn|stable|market|plaza|bridge|tunnel|parking lot|amusement park|museum|arena|battlefield|desert|onsen|hot spring|veranda|porch|dining room|ballroom|banquet hall|tatami room'.split('|');
const PLACE=PLACES.map(x=>[x,r(x)]),INSIDE=/^(?:cafe|coffee shop|bedroom|living room|kitchen|bathroom|classroom|library|office|hallway|corridor|hospital|hotel room|restaurant|bar|dining room|gym|studio)$/;
export const placesOf=prompt=>{const text=low(prompt),hit=PLACE.filter(([,re])=>re.test(text)).map(([x])=>x);return hit.filter(x=>!hit.some(y=>y!==x&&y.includes(x)));};
const NEXT_DAY=/(?:^|[\s(“"])(?:다음\s?날|이튿날|이튿날|사흘|나흘|며칠(?:이|간)?\s?(?:뒤|후|지|이 지)|(?:하루|이틀|일주일|한\s?주|몇\s?주|한\s?달|몇\s?달|보름|반년|한\s?해|\d+\s?(?:일|주|개월|달|년))(?:이|가)?\s?(?:뒤|후|지난|지나|이 지|쯤 지)|(?:다음|이튿날)\s?(?:주|달|해|아침)|아침이\s?(?:밝|되|왔|찾아)|날이\s?밝|아침\s?햇살에\s?(?:눈을|잠)|(?:잠에서|아침에)\s?(?:깼|깨어|일어났)|알람\s?소리)|翌日|翌朝|次の(?:日|朝)|数日|数週間|一週間後|か月後|朝が来|目を覚ま|\b(?:the )?(?:next|following) (?:day|morning|week|month|year)\b|\b(?:days?|weeks?|months?|years?) (?:later|passed|had passed|went by)\b|\bmorning (?:came|arrived|broke)\b|\bwoke up\b/i;
const YEARS=/(?:\d+|몇|수|십|여러|일|이|삼)\s?년(?:이)?\s?(?:뒤|후|지|이 지|의 세월|만에)|몇\s?해|세월이\s?(?:흘|지)|年後|数年|\byears (?:later|passed|had passed|went by)\b/i;
const MEMORY=/회상|기억\s?속|그\s?시절|어린\s?시절|(?:년|해|달|주)\s?전|꿈을\s?꾸|꿈\s?속|예전(?:에|의)|옛날|그날(?:의|은|도)?|떠올[리렸랐]|상상\s?속|回想|夢の中|夢を見|昔|年前|あの日|\b(?:flashback|remember(?:ed|s)|recalled|dream(?:ed|t|ing)?|years? ago|back then|in (?:her|his|my) (?:dream|memory)|imagined)\b/i;
const AWAKE=/현실로|회상에서|생각에서\s?(?:빠져|깨)|꿈에서\s?깨|눈을\s?[떴뜨]|정신을\s?차|다시\s?지금|현재로|我に返|目を覚ま|現実に|\b(?:back (?:to|in) (?:reality|the present)|snapped (?:out|back)|woke up|came back to)\b/i;
export const passed=text=>({day:NEXT_DAY.test(text),years:YEARS.test(text),memory:MEMORY.test(text),awake:AWAKE.test(text)});

// ---- 빠진 배경 채우기 ----
const headOf=tag=>low(tag).replace(/[^a-z\s-]/g,' ').trim().split(/\s+/).at(-1).replace(/(?<=[a-z]{3})s$/,'');
const sentences=value=>value.split(/(?<=[.!?。！？…])\s*|\n+/).filter(x=>x.trim());
// 본문에서 치우거나 내려놓은 물건
export function goneProps(text){
    const out=[];for(const s of sentences(text)){if(!AWAY.test(s)||AWAY_NOT.test(s))continue;for(const p of PROPS)if(p.src.test(s))out.push({prop:p,table:TABLE.test(s)&&/내려|올려|놓|두|置|put|set|place|laid|left/i.test(s)});}
    return out;
}
const FILL_MAX=10;
// prev: 앞 장면의 배경, next: AI가 쓴 이번 배경(인원 · 구도 포함), story: 앞 그림 뒤의 본문. how: 'same' 또는 'later'
export function mergePlace(prev,next,story,{how='same'}={}){
    const said=narration(story),old=settingTags(prev),gone=goneProps(said);let tags=splitTags(next);if(!old.length)return tags.join(', ');
    const dark=lastOf(said,DARK)>lastOf(said,LIGHT_ON),value=(list,g)=>list.map(groupOf).find(x=>x?.[0]===g)?.[1],supports=(g,v)=>new RegExp(GROUPS.find(x=>x[0]===g)[1].find(x=>x[0]===v)[2],'i').test(said);
    for(const [g] of GROUPS){
        const was=value(old,g);let now=value(tags,g);if(!was||!now||was===now)continue;
        if(how==='later'||supports(g,now)||g==='sky'&&DRY[was]?.test(said))continue;
        // 근거 없이 바뀐 시간 · 날씨는 앞 장면대로. 해와 달이 같이 나오지 않게 빛도 맞춥니다.
        const back=old.filter(t=>groupOf(t)?.[1]===was)[0];let used=false;tags=tags.flatMap(t=>{const k=groupOf(t);if(k?.[0]!==g||t.split(' ').length>3)return[t];if(used)return[];used=true;return[back];});
        if(g==='time')tags=tags.filter(t=>groupOf(t)||!(was==='night'?SUN:MOON).test(t));
    }
    // 본문에서 끝난 것이 AI 글에 남았으면 뺍니다.
    for(const k of Object.keys(DRY))if(lastOf(said,DRY[k])>lastOf(said,new RegExp(k==='rain'?'비가 (?:다시|또)|雨がまた|started raining':k==='snow'?'눈이 (?:다시|또)|started snowing':'안개가 (?:다시|또)','i')))tags=tags.filter(t=>groupOf(t)?.[1]!==k);
    if(dark)tags=tags.filter(t=>!LIT.test(t)||/dim/i.test(t));
    const time=value(tags,'time')??value(old,'time'),now=low(tags.join(', ')),places=placesOf(now),add=[];
    for(const t of old){
        const k=groupOf(t);
        if(k){if(!value(tags,k[0])&&!(k[0]==='sky'&&DRY[k[1]]?.test(said))&&!(how==='later'&&k[0]==='time'))add.push(t);continue;}
        if(time==='night'&&SUN.test(t)||time!=='night'&&time&&MOON.test(t))continue;
        if(dark&&LIT.test(t))continue;
        if(LIT.test(t)&&tags.some(x=>LIT.test(x)))continue;
        if(gone.some(g=>g.prop.en.test(t)))continue;
        const own=placesOf(t);if(own.length&&places.length&&!own.some(x=>places.includes(x)))continue;
        const head=headOf(t);if(head&&new RegExp(`\\b${head.replace(/[.*+?^${}()|[\]\\-]/g,'\\$&')}s?\\b`).test(now))continue;
        add.push(t);
    }
    for(const g of gone)if(g.table){const was=old.find(t=>g.prop.en.test(t))??'';const word=(was.match(g.prop.en)?.[0]??'').replace(/[^a-z ]/gi,'').trim();if(word&&!g.prop.en.test(now)&&!add.some(t=>g.prop.en.test(t)))add.push(`${word} on table`);}
    return[...new Set([...tags,...add.slice(0,FILL_MAX)])].join(', ');
}
function lastOf(text,re){let at=-1;for(const m of text.matchAll(new RegExp(re.source,'gi')))at=m.index;return at;}
// 같은 장소라고 했지만 장소 이름이 아예 다르면 옮긴 것
export function movedPlace(prev,next){const a=placesOf(settingTags(prev).join(', ')),b=placesOf(settingTags(next).join(', '));return!!a.length&&!!b.length&&!a.some(x=>b.includes(x));}
export function samePlace(prev,next){const a=placesOf(settingTags(prev).join(', ')),b=placesOf(settingTags(next).join(', '));return!b.length||a.some(x=>b.includes(x));}
// 손에 든 것: "holding red umbrella" → red umbrella. 오래 들고 다니는 것만 이어 갑니다.
const HELD=r('umbrella|parasol|(?:shopping |paper |school )?bags?|backpack|suitcase|basket|bouquet|sword|katana|staff|spear|lantern|torch|guitar case');
export const heldIn=prompt=>splitTags(prompt).map(t=>t.match(/^(?:holding|carrying|sharing|gripping|clutching) (?:an? |the |her |his )?(.+)$/i)?.[1]).filter(x=>x&&HELD.test(x)&&x.split(' ').length<=4).slice(0,2);
const BUSY=/\b(?:holding|carrying|hands?|arms?|hug\w*|embrac\w*|carry\w*|reach\w*|grab\w*|cook\w*|typing|writing|playing|lying|sleeping|sleep|bath\w*|shower\w*|swim\w*|clapping|waving|fist|fists|fight\w*|climb\w*|crawl\w*|all fours|sex|drinking|eating)\b/i;
export const canHold=action=>!BUSY.test(String(action??''));
export const putDown=(held,text)=>{const gone=goneProps(narration(text));return held.filter(x=>!gone.some(g=>g.prop.en.test(x)));};
