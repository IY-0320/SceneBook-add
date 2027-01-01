// 씬북+ · 옷이 정말 바뀌었는지 본문에서 확인하기 (65차). AI를 부르지 않습니다.
// - readEvents: 본문 한 덩이 → 옷에 일어난 일(벗음 · 입음 · 갈아입음 · 젖음 · 보임 · 머리)을 차례로. 누가 했는지가 아니라 누구 옷이 바뀌었는지를 적습니다.
//   생각 · 부정 · 계획 · 명령 · 가정 · 회상 · 대사 · 남의 옷은 일어난 일로 세지 않습니다.
// - decideOutfit: 앞 장면의 옷 + AI가 쓴 것 + 일어난 일 → 지금 옷. 근거가 없으면 앞 옷을 그대로 둡니다.
// 낱말표는 한 · 영 · 일만 있습니다. 다른 말로 쓴 본문은 AI가 낸 근거 문장이 본문에 있는지만 봅니다.
import { headWord } from './outfit-words.mjs';
import { splitTags } from '../prompt-order.mjs';

const text=value=>String(value??'').normalize('NFC').replace(/[*_~]+/g,'').replace(/[ \t\u00a0\u3000]+/g,' ');
// 자리 | 태그 · 영어 | 한국어 | 일본어
const ITEMS=[
['one','(?:sun|mini|ball|night|evening |wedding )?dress(?:es)?|(?:ball ?|night ?)?gown|jumpsuit|overalls|yukata|kimono|hanbok|(?:bath)?robe|pajamas|pyjamas|(?:one-piece )?swimsuits?|bikini|leotard|(?:school |maid |military |sailor )?uniform|serafuku|gakuran|tuxedo|(?:business |black |white |gray |track|body|space|wet ?)?suit|armou?r|cheongsam|qipao|hanfu|costume|maid outfit|romper|onesie|nightwear|sleepwear|loungewear|(?:bath )?towel','드레스|원피스|가운|유카타|기모노|한복|잠옷|파자마|네글리제|수영복|비키니|교복|제복|유니폼|군복|체육복|운동복|트레이닝복|정장|양복|턱시도|갑옷|상복|메이드복|의상|점프슈트|치파오|타월|수건','ドレス|ワンピース|ガウン|浴衣|着物|パジャマ|寝間着|水着|ビキニ|制服|セーラー服|体操服|スーツ|鎧|衣装|タオル'],
['top','(?:t-|dress |white |tank )?shirts?|tee|blouse|sweater|pullover|turtleneck|tank top|crop top|tube top|camisole|tops?|jersey','셔츠|블라우스|스웨터|니트|티셔츠|민소매|나시|상의|윗옷|저고리|캐미솔','シャツ|ブラウス|セーター|ニット|キャミソール|タンクトップ'],
['bottom','skirts?|(?:sweat)?pants|trousers|jeans|shorts|slacks|leggings','치마|스커트|바지|청바지|반바지|하의|레깅스|슬랙스','スカート|ズボン|ジーンズ|短パン|レギンス'],
['mid','cardigan|hoodie|vest|waistcoat|blazer|(?:suit )?jacket|bolero|windbreaker','카디건|가디건|후드(?:티|집업)?|조끼|블레이저|재킷|자켓|점퍼|겉옷|바람막이','カーディガン|パーカー|ベスト|ブレザー|ジャケット|上着'],
['over','(?:over|rain|trench |lab |winter |fur |long )?coat|parka|cloak|cape|poncho','코트|외투|우비|비옷|파카|패딩|망토|케이프|겉옷|두루마기','コート|外套|マント|レインコート|ケープ|上着'],
['legs','(?:thigh-?high )?stockings?|pantyhose|tights|(?:knee |ankle )?socks?|thigh-?highs|knee-?highs|fishnets','스타킹|양말|타이츠|니삭스','ストッキング|靴下|タイツ|ニーソ'],
['shoes','shoes?|boots?|sneakers|(?:high )?heels|sandals|slippers|loafers|barefoot|bare feet','신발|구두|부츠|운동화|슬리퍼|샌들|하이힐|힐|로퍼|맨발','靴|ブーツ|スニーカー|ヒール|サンダル|スリッパ|裸足'],
['head','hats?|cap|beret|beanie|hood|helmet|crown|tiara|veil|headband|hairband','모자|베레모|비니|투구|헬멧|왕관|티아라|베일|머리띠','帽子|ベレー帽|兜|ヘルメット|王冠|ティアラ|ベール|カチューシャ'],
['tie','(?:neck|bow)?ties?|ribbon','넥타이|나비넥타이|리본|타이','ネクタイ|リボン'],
['scarf','scarf|scarves|muffler|shawl','목도리|머플러|스카프|숄','マフラー|スカーフ|ショール'],
['hands','gloves?|mittens','장갑','手袋'],
['eyes','(?:sun|eye)?glasses|eyewear|goggles|monocle','안경|선글라스|고글','眼鏡|メガネ|めがね|サングラス|ゴーグル'],
['face','eyepatch|blindfold|mask','안대|가면|마스크|눈가리개','眼帯|仮面|マスク|目隠し'],
['waist','belt|sash|obi','벨트|허리띠|허리끈','ベルト|帯'],
['front','apron','앞치마|에이프런','エプロン'],
['jewel','necklace|earrings?|rings?|bracelet|choker|pendant|(?:wrist)?watch|brooch','목걸이|귀걸이|귀고리|반지|팔찌|초커|펜던트|시계|브로치','ネックレス|イヤリング|ピアス|指輪|ブレスレット|チョーカー|腕時計|ブローチ'],
['carry','umbrella|parasol|(?:hand|shoulder |school )?bag|backpack|sword|basket|cane|staff','우산|양산|가방|배낭|핸드백|지팡이|바구니','傘|日傘|鞄|カバン|リュック|剣|籠|杖'],
['under','underwear|bra|panties|lingerie|boxers|briefs','속옷|브래지어|브라|팬티|란제리','下着|ブラジャー|パンティー'],
].map(([slot,en,ko,ja])=>({slot,en:new RegExp(`(?:^|[^a-z])(?:${en})(?![a-z])`,'i'),list:{en:en.split('|'),ko:ko.split('|'),ja:ja.split('|')},ko,ja,enSrc:en}));
const HAIR_TAG=/\b(?:pony-?tails?|twin-?tails?|pigtails?|braid(?:s|ed)?|(?:hair |double )?buns?|updo|chignon|hair (?:up|down|tied|tied up|tied back|loose)|tied hair|loose hair|messy hair|wet hair|short hair|bob cut)\b/i;
const HAIR={slot:'hair',en:HAIR_TAG};
// 본문의 낱말 → 어떤 옷인지. 같은 자리라도 낱말이 다르면 다른 옷(카디건 ≠ 코트)
const SAME=[['coat','코트','コート','외투','外套','overcoat','trench coat'],['cardigan','카디건','가디건','カーディガン'],['jacket','재킷','자켓','ジャケット','점퍼','windbreaker'],['hoodie','후드','パーカー'],['vest','조끼','ベスト','waistcoat'],['blazer','블레이저','ブレザー'],['cloak','망토','マント','cape','케이프','ケープ'],['parka','파카','패딩'],['tie','넥타이','ネクタイ','타이'],['ribbon','리본','リボン'],['necklace','목걸이','ネックレス','pendant','펜던트'],['earring','귀걸이','귀고리','イヤリング','ピアス'],['ring','반지','指輪'],['bracelet','팔찌','ブレスレット'],['choker','초커','チョーカー'],['watch','시계','腕時計'],['umbrella','우산','양산','傘','parasol'],['bag','가방','배낭','핸드백','鞄','カバン','リュック','backpack'],['sword','검','剣'],['hat','모자','帽子','cap','beret','beanie','베레모','비니'],['hood','hood'],['helmet','투구','헬멧','兜','ヘルメット'],['crown','왕관','티아라','王冠','tiara'],['veil','베일','ベール']];
const wordOf=value=>{const v=value.toLowerCase();let best='',size=0;for(const row of SAME)for(const w of row)if(v.includes(w)&&w.length>size){best=row[0];size=w.length;}return best;};
const SPECIFIC=new Set(['mid','over','tie','jewel','carry','head']);
// 태그 하나 → {tag, key, c(자리), word, state}
const STATE=/^(?:soaked|soaking wet|soaking|drenched|dripping|damp|see-through|torn|ripped|dirty|muddy|stained|bloody|blood-stained|crumpled|wrinkled|disheveled|half-unbuttoned|unbuttoned|untied|loosened|rolled-up|partially|open|wet)\s+/i;
const plain=tag=>tag.toLowerCase().replace(/[{}[\]]/g,'').replace(/^-?\d*\.?\d+::|::$/g,'').replace(/_/g,' ').trim();
const conceptOf=tag=>HAIR_TAG.test(tag)?HAIR:ITEMS.find(x=>x.en.test(tag))??null;
function item(tag){let key=plain(tag),state='';for(let m;(m=key.match(STATE));key=key.slice(m[0].length))state+=m[0];const c=conceptOf(key);return{tag,key,c,word:c&&SPECIFIC.has(c.slot)?wordOf(key):'',state:state.trim()};}
export const outfitItems=outfit=>splitTags(text(outfit)).flatMap(tag=>/ with /i.test(tag)&&!/[{}[\]:]/.test(tag)&&tag.split(/ with (?:an? )?/i).every(x=>conceptOf(x))?tag.split(/ with (?:an? )?/i):[tag]).map(x=>x.trim()).filter(Boolean).map(item);
const say=list=>list.map(x=>x.tag).join(', ');

// ---- 문장 나누기 ----
const QUOTES=/“[^”]*(?:”|$)|「[^」]*(?:」|$)|『[^』]*(?:』|$)|"[^"\n]*(?:"|$)|(?<![A-Za-z가-힣])‘[^’\n]*’(?![A-Za-z])/g;
export const narration=value=>text(value).replace(/<!--[\s\S]*?-->/g,' ').replace(QUOTES,m=>' '.repeat(Math.min(m.length,3)));
const sentences=value=>value.split(/(?<=[.!?。！？…])\s*|\n+/).map(x=>x.trim()).filter(Boolean);
const langOf=s=>/[가-힣]/.test(s)?'ko':/[\u3040-\u30ff\u4e00-\u9fff]/.test(s)?(/[\u3040-\u30ff]/.test(s)?'ja':''):/^[\x00-\x7f\u2010-\u203a\u00b7]*$/.test(s)?'en':'';
// 받침 ㄹ · ㄴ을 드러냅니다(입을까 → 을L까). 어미를 낱말 없이 알아보려고.
const jong=c=>{const n=c.charCodeAt(0)-0xac00;return n>=0&&n<11172?n%28:-1;};
const open=s=>[...s].map(c=>jong(c)===8?`${c}L`:jong(c)===4&&!/[은는던]/.test(c)?`${c}N`:jong(c)===20?`${c}S`:c).join('');

// ---- 사람 ----
// people: [{key, names:[본문에서 부르는 이름], kind:'girl'|'boy'|''}]
const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const nameRe=name=>/[가-힣]/.test(name)?`(?<![가-힣])(?:[가-힣](?=${esc(name)}))?${esc(name)}(?:이(?=[는가를의랑와도에]))?`:/^[\x00-\x7f]+$/.test(name)?`(?<![A-Za-z])${esc(name)}(?![A-Za-z])`:esc(name);
// 둘 이상이 같이 쓰는 이름은 쓰지 않습니다.
export function peopleOf(list){
    const count=new Map(),all=list.map(p=>({...p,names:[...new Set((p.names??[p.key]).map(x=>text(x).trim()).filter(x=>x.length>1))]}));
    for(const p of all)for(const n of p.names)count.set(n.toLowerCase(),(count.get(n.toLowerCase())??0)+1);
    return all.map(p=>({...p,names:p.names.filter(n=>count.get(n.toLowerCase())===1).sort((a,b)=>b.length-a.length)})).map(p=>({...p,re:p.names.length?new RegExp(p.names.map(nameRe).join('|'),'gi'):null}));
}
const mentions=(s,people)=>people.flatMap(p=>p.re?[...s.matchAll(p.re)].map(m=>({key:p.key,at:m.index,end:m.index+m[0].length})):[]).sort((a,b)=>a.at-b.at).filter((m,i,l)=>!l.some((x,k)=>k!==i&&x.at<=m.at&&x.end>=m.end&&(x.end-x.at>m.end-m.at)));

// ---- 한국어 · 일본어: 옷이 동사 앞에 옵니다 ----
const KO_GARMENT=ITEMS.map(x=>({c:x,re:new RegExp(x.ko,'g')})),JA_GARMENT=ITEMS.map(x=>({c:x,re:new RegExp(x.ja,'g')}));
const CLOTHES={ko:/옷(?:을|이|은|도|들|가지|\s|$)|옷가지|의복|알몸|맨몸|나체/,ja:/服|衣服|着ている(?:もの|物)|裸/,en:/\b(?:clothes|clothing|garments?|outfit|everything|naked|nude)\b/i};
// 종류, 동사, 꼭 필요한 옷 자리('' = 아무 옷 · 옷이 없어도 됨, '*' = 옷이 꼭 있어야 함)
const KO_VERBS=[
['state',/젖(?!가슴|꼭지|병|소|먹)(?=[었어은고])|축축(?=[해했하])|흠뻑|찢(?=[어었겨겼긴])|더러워졌|더럽혀|얼룩(?:졌|이|진)|구겨(?=[져졌진])|피(?:가|로|에) (?:묻|물들|젖|얼룩)|풀어\s?헤[쳐쳤]|단추[가를는]? ?(?:모두 |몇 개 |하나 |두 개 )*(?:풀|끌|열|떨어)/g,''],
['all',/갈아\s?입(?=[었고은으히혔혀는을지기자던음어])|갈아\s?입[혔혀]|(?<=옷을 |옷으로 |복장을 |복장으로 )(?:바꿔|바꾸어|새로|차려|챙겨|모두)\s?입|환복(?=[했하을])|변신(?=[했하해])|(?<=모습[이으]?로? ?)(?:되었|됐|변했|변해|바뀌었|바뀌어|탈바꿈)|변장(?=[했하해])/g,''],
['off',/벗겨(?=\s?[주줬내냈졌버 ]|[주줬내냈졌버])|벗기(?=[고며자었])|벗겼/g,'cause'],
['off',/벗(?=[었어으고는은을지던자기])(?!어나|어난)/g,''],
['off',/(?:풀(?=[었어고며자러지])|끌[러렀])(?!이)/g,'tie|scarf|waist|hands|front'],
['off',/(?:빼(?=[고며서냈 ])|뺐|뽑)/g,'jewel|eyes|hands|face'],
['off',/(?:흘러내|미끄러져 내|미끄러져 떨어|떨어)(?=[려렸리졌져지])/g,'from'],
['on',/입(?:히(?=[고며])|혔|혀)|씌[워웠우]|신[겨겼]|둘러(?=\s?[주줬])|걸쳐(?=\s?[주줬])|덮어(?=\s?[주줬])|매어?(?=\s[주줬])|채워(?=\s?[주줬])|끼워(?=\s?[주줬])/g,'give'],
['on',/(?<![가-힣])(?:차려|껴|받쳐|덧)?입(?=[었고은으는을지던자기어])/g,'*'],
['on',/걸[쳤쳐치친]|걸칠|두[르른]|둘[렀러]|덮[었어]|(?<![가-힣])신(?=[었고은으는을지던어])(?!고는)|차림|복장(?=[이으])|분장/g,'*'],
['on',/(?<![가-힣])(?:푹\s?|눌러\s?|고쳐\s?)*(?:쓰(?=[고며]|ㄴ)|썼|써(?=[ ,.])|쓴(?=[ ]))/g,'head|eyes|face'],
['on',/(?<![가-힣])(?:고쳐 )?(?:매(?=[고며었])|맸|맨(?= ))/g,'tie|waist|front|scarf'],
['on',/(?<![가-힣])(?:끼(?=[고며었])|꼈|낀(?= )|차(?=[고며])|찼|찬(?= )|달(?=[았고])|메(?=[고었])|멨)/g,'jewel|hands|eyes|face|carry|waist'],
];
const KO_HAIR=/(?:머리(?:카락|칼)?|머릿결)[를을가이]?\s(?:[가-힣]+\s){0,4}?(묶|땋|틀어|올려|말아|풀(?=[었어고며])|잘랐|자르(?=[고며])|늘어뜨|빗어)/g;
const JA_VERBS=[
['all',/着替え(?=た|て|る|、)|着がえ(?=た|て)|変身(?=した|して|し、|する)|姿に(?:変わ|なっ)|変装(?=した|して)/g,''],
['off',/脱が(?:せ|し)(?=た|て)/g,'cause'],
['off',/脱(?:いだ|いで|ぎ(?:捨て|、|なが)|ぐ(?![なま]|つも|べき|こと))/g,''],
['off',/(?:外し|はずし|ほどい|解い)(?=た|て)|取っ(?=た|て)/g,'tie|scarf|waist|eyes|face|jewel|hands|head'],
['on',/着せ(?=た|て)|かぶせ(?=た|て)|羽織らせ(?=た|て)|(?:掛け|かけ|巻い)て(?:やっ|あげ|くれ)/g,'give'],
['on',/(?<![\u4e00-\u9fff])着(?=た|て)|羽織(?=っ)|履い(?=た|て)|被っ(?=た|て)|かぶっ(?=た|て)|巻い(?=た|て)|締め(?=た|て)|(?:掛け|かけ)(?=た|て)|嵌め(?=た|て)|姿(?=で|だっ|の)/g,'*'],
['state',/濡れ(?=た|て)|びしょ|破れ(?=た|て)|汚れ(?=た|て)|はだけ(?=た|て)|ボタンを外/g,''],
];
const JA_HAIR=/髪を?[^、。]{0,10}?(結[っいわ]|束ね|まとめ|編[みん]|ほど|解|下ろ|切っ)/g;
// 동사 뒤: 일어나지 않은 일
const KO_NOT=/^[^\s,]{0,4}?(?:지\s?(?:는|도|조차)?\s?(?:않|못|말|마)|L까|려(?:고|다|는|던|\s|하|했)|(?:으|어|아)?(?:라|자|냐|다)(?:고|는\s?(?:말|명|부탁|이야|소리|지시|요구)|며|던)|(?:으)?면(?![서])|더라면|어도|아도|[어아여]\s?(?:달L?라|주세요|줄L?래|줘[.?!]|보고\s?싶|보고\s?파|볼L?까)|는\s대신|L (?:시간|틈|기회|여유|기분|마음|힘|수|것|생각|예정|작정|필요|뻔|일|리|까|용기|준비)|L지|L게|L걸|L래|[어아]야|고\s?싶|기로|기(?:는커녕|\s?전|\s?싫|를 (?:거부|망설|꺼)|만을?\s?기다)|[었았S]던|던\s|는 (?:상상|꿈|생각|척|시늉|법|것을 (?:상상|떠올)))/;
const KO_NOT2=/^[^\s,]{0,6}\s?(?:있|계)?[^\s,]{0,3}(?:는|N|던|L|은) [^,.]{0,24}(?:상상|떠올|떠올랐|기억|꿈|그리워|생각(?:이\s?났|났|했|하며|에)|회상)/;
const KO_BEFORE=/(?:^|\s)(?:안|못|덜)\s$|(?:어제|그제|지난\s?\S+|예전|옛날|작년|그때|그날|한때|내일|모레|나중에|언젠가|다음에|이따가?|훗날)(?!와 달리|와는|처럼 |부터|까지)[^,]*$/;
const JA_NOT=/^[^、。]{0,3}?(?:な(?:い|かった|く)|ず|よう(?:と|か)|たい|たら|れば|ば|ても|なさい|てくれ|てください|と(?:言|思|命|頼)|つもり|べき|はず|夢|姿を(?:想像|思い出))/;
const JA_BEFORE=/(?:昨日|以前|昔|あの時|明日|後で|いつか)[^、]*$/;
const KO_OTHER=/^(?:마네킹|인형|동상|석상|모델|손님|점원|직원|행인|종업원|누군가|사람들|사내들|여자들|남자들|아이들|학생들|그림|사진|벽|옷걸이|배우|주인공|가수|군중|관객)/,KO_ANY=/^(?:그녀|그|그이|소녀|소년|여자|남자|여인|사내|아이|여성|남성|청년|노인|아가씨|선배|후배|언니|오빠|형|누나|동생|친구|엄마|아빠|어머니|아버지|선생님?|교수|기사|병사|하녀|메이드|집사|왕자|공주|여왕|왕|사람|둘|두 사람|둘 다|모두|상대|애인|연인|아내|남편|부인|주인|주인님|의사|간호사|경찰|마법사|마녀|사장|팀장|대리|비서|그분|이분)$/;
const KO_THING=/(?:옷|셔츠|코트|치마|자락|소매|단추|머리|머리카락|머리칼|어깨|몸|손|발|팔|다리|목|등|가슴|허리|얼굴|눈|비|눈물|물|바람|빗물|빗방울|땀|피|빛|빛줄기|햇빛|햇살|시간|공기|날씨|추위|더위|분위기|시선|마음|기분|소리|목소리|문|불|연기|안개|향기|냄새|날|밤|아침|저녁|오늘|이번|지금|이제|그제야|결국|마침내|곧|천|끈|매듭|지퍼|무게|열기|온기|정적|침묵|술|커피|와인|차|이유|생각|말|대답)$/;
const KO_ADVERB=/^(?:같|없|굳|많|깊|일일|높|가까|나란|다|틈틈|곧|낱낱|끊임없|어김없|하염없|어|아|그러|그렇|이렇|저렇|스르르|어느새|먼저|천천|조용|살며시|살짝|급)$/;
const list=value=>new Set(String(value).split('|'));
// 이름 뒤 조사로 그 사람이 문장에서 무엇인지 봅니다.
const ROLE={ko:[['owner',/^(?:이)?의\s?/],['to',/^(?:이)?(?:에게|한테|께(?!서)|더러)/],['subject',/^(?:이)?(?:은|는|이|가|도|께서는?|만|까지|마저)?(?=[\s,]|$)/],['object',/^(?:이)?(?:을|를)/],['with',/^(?:이)?(?:와|과|랑|이랑|하고)/]],ja:[['owner',/^の/],['to',/^に|^へ/],['subject',/^[はがも]/],['object',/^を/],['with',/^と/]]};
const BODY={ko:/^(?:이)?의\s?(?:[가-힣]+\s)?(?:어깨|몸|등|머리|목|손|발|무릎|허리|얼굴|품)(?:에|위|\s위|로)/,ja:/^の(?:肩|体|背|頭|首|手|膝)(?:に|へ)/};
const SELF={ko:/(?:자신의|자기|본인의|스스로의|제|입고 있던|걸치고 있던|입은)\s?[^,]*$/,ja:/(?:自分の|自らの|着ていた)[^、]*$/};
const PRON={ko:[['girl',/(?<![가-힣])그녀/g],['boy',/(?<![가-힣])그(?=[는가의를도]|에게)(?!녀)/g]],ja:[['girl',/彼女/g],['boy',/彼(?!女)/g]]};
const FIRST={ko:/(?<![가-힣])(?:나|내|저|제)(?=는|가|의|도|에게|[\s]|$)(?!\s?(?:몸|의)?\s?(?:정도))/g,ja:/(?:私|僕|俺|わたし|あたし)/g},SECOND={ko:/(?<![가-힣])(?:너|네|당신|그대)(?=는|가|의|도|에게|를)/g,ja:/(?:あなた|君|お前)/g};

const pick=(kind,ctx,not=null)=>{const own=ctx.people.filter(p=>p.kind===kind&&p.key!==not);if(own.length===1)return own[0].key;const last=ctx.last.findLast(k=>k!==not&&own.some(p=>p.key===k));return last??null;};
// 문장 안에 나온 사람(이름 · 대명사 · 나 · 너)과 그 구실
function actors(s,lang,ctx){
    const out=mentions(s,ctx.people).map(m=>({...m}));
    for(const [kind,re] of PRON[lang])for(const m of s.matchAll(re))out.push({key:pick(kind,ctx),pron:kind,at:m.index,end:m.index+m[0].length});
    for(const m of s.matchAll(FIRST[lang]))if(ctx.me)out.push({key:ctx.me,at:m.index,end:m.index+m[0].length,...(/^[내제]$/.test(m[0])&&!/^가/.test(s.slice(m.index+m[0].length))?{role:'owner'}:{})});
    for(const m of s.matchAll(SECOND[lang]))out.push({key:ctx.you??null,at:m.index,end:m.index+m[0].length,...(m[0]==='네'&&!/^가/.test(s.slice(m.index+1))?{role:'owner'}:{})});
    for(const a of out){const rest=s.slice(a.end);a.body=BODY[lang].test(rest);a.role??=ROLE[lang].find(([,re])=>re.test(rest))?.[0]??'';}
    return out.sort((a,b)=>a.at-b.at);
}
// 이름을 모르는 주어: 마네킹 · 다른 사람 → 남, 소녀 · 선배 → 누구인지 모름
function strangers(s,lang,ctx,known){
    const out=[];
    if(lang==='ko')for(const m of s.matchAll(/(?<![가-힣])((?:(?:다른|옆|어떤|낯선|웬|모르는|지나가던|맞은편) )?[가-힣]+?)(이|가|은|는|의|도|께서)(?=\s|,|$)/g)){
        const stem=m[1],noun=stem.split(' ').at(-1),far=stem!==noun;if(noun.length<2&&!far&&!/^(형|왕)$/.test(noun)||known.some(k=>k.at<m.index+m[0].length&&k.end>m.index))continue;
        const other=far||KO_OTHER.test(noun),any=KO_ANY.test(noun)||/(?:선배|님|씨|양|군|들)$/.test(noun);
        const subject=/^(?:이|가)$/.test(m[2]);if(!other&&!any&&(!subject||KO_THING.test(noun)||KO_ADVERB.test(noun)||/[다고며서]$/.test(noun)||KO_GARMENT.some(g=>new RegExp(`(?:${g.c.ko})$`).test(noun))))continue;
        out.push({key:null,other:other||!any,named:!other&&!any,at:m.index,end:m.index+stem.length,role:m[2]==='의'?'owner':'subject',body:false});
    }
    else for(const m of s.matchAll(/((?:他の人|誰か|店員|客|マネキン|人形|通行人|モデル)|[\u30a0-\u30ff]{2,}|[\u4e00-\u9fff]{1,4})([はがの])/g)){
        if(known.some(k=>k.at<m.index+m[0].length&&k.end>m.index))continue;const other=/他の人|誰か|店員|客|マネキン|人形|通行人|モデル/.test(m[1]),any=/^(?:少女|少年|女|男|女性|男性|先輩|後輩|友人|二人)$/.test(m[1]);if(!other&&!any)continue;
        out.push({key:null,other,at:m.index,end:m.index+m[1].length,role:m[2]==='の'?'owner':'subject',body:false});
    }
    return out;
}
function garmentsIn(part,lang){
    const out=[];for(const {c,re} of lang==='ko'?KO_GARMENT:JA_GARMENT)for(const m of part.matchAll(re)){
        if(lang==='ko'&&(/^\s?(?:위|안|속|아래|밑)(?:에|으로|로)?(?=\s|,)|^(?:이|가)?\s?아닌/.test(part.slice(m.index+m[0].length))||m[0]==='힐'&&/[가-힣]/.test(part[m.index-1]??'')||m[0]==='타이'&&/^트|^밍/.test(part.slice(m.index+2))))continue;
        if(lang==='ja'&&/^の(?:上|下|中)に/.test(part.slice(m.index+m[0].length)))continue;
        out.push({c,word:SPECIFIC.has(c.slot)?wordOf(m[0]):'',raw:m[0],at:m.index,end:m.index+m[0].length,...(/^에서|^から/.test(part.slice(m.index+m[0].length))?{from:true}:{})});
    }
    return out.sort((a,b)=>a.at-b.at).filter((x,i,l)=>!l.some((y,k)=>k!==i&&y.at<=x.at&&y.end>=x.end&&(y.end-y.at>x.end-x.at)));
}
const strip=list=>list.map(({c,word,raw})=>({c,word,raw}));
function readLeft(s,lang,ctx,emit){
    const ko=lang==='ko',verbs=ko?KO_VERBS:JA_VERBS,found=[];
    for(const [kind,re,need] of verbs)for(const m of s.matchAll(re))if(!found.some(f=>f.at<m.index+m[0].length&&f.end>m.index))found.push({kind,need,at:m.index,end:m.index+m[0].length,verb:m[0]});
    const known=actors(s,lang,ctx),strange=strangers(s,lang,ctx,known),all=[...known,...strange].sort((a,b)=>a.at-b.at);
    for(const m of s.matchAll(ko?KO_HAIR:JA_HAIR))found.push({kind:'hair',need:'',at:m.index+m[0].length-m[1].length,end:m.index+m[0].length,verb:m[1],start:m.index});
    found.sort((a,b)=>a.at-b.at);
    let from=0,carry=null,prev=null;
    for(const f of found){
        const clause=s.slice(from,f.at),rest=s.slice(f.end),tail=open(s.slice(f.end-1)).slice(1),left=s.slice(0,f.at);
        const clothes=CLOTHES[lang].test(clause)||CLOTHES[lang].test(left)&&!garmentsIn(left,lang).length;let own=garmentsIn(clause,lang);const here=own.length>0;
        const body=f.need==='from'&&/(?:어깨|몸|팔|머리|손목|손가락|발)[^\s]{0,2}(?:에서|아래로)/.test(clause);
        const needs=f.need&&!['*','cause','give','from'].includes(f.need)?list(f.need):null;
        if(!own.length&&carry&&f.kind!=='all'&&!needs)own=carry;
        if(needs){own=own.filter(x=>needs.has(x.c.slot));if(!own.length)continue;}
        if(f.need==='*'&&!own.length&&!clothes)continue;
        if(f.need==='from'&&(!body||!own.length))continue;
        if(f.kind==='off'&&!own.length&&!clothes&&!ctx.garment)continue;
        if(f.kind==='on'&&f.verb==='입'&&/^(?:은|을)/.test(rest)&&!here)continue;
        const start=from;from=f.end;if(here)carry=own;
        // 부정 · 계획 · 명령 · 가정 · 회상
        const not=ko?KO_NOT.test(tail)||KO_NOT2.test(tail)||KO_BEFORE.test(s.slice(Math.max(0,start),f.at)):JA_NOT.test(rest)||JA_BEFORE.test(clause);
        if(not){prev=null;continue;}
        const adnominal=ko?/^(?:은|는|N|고 있(?:는|던)|의)\s/.test(tail)||/[은는ㄴ]$/.test(f.verb)&&/^\s/.test(rest)||/^N?\s/.test(tail)&&/[친른쓴맨낀찬]$/.test(f.verb):/^(?:た|ている|ていた)[\u4e00-\u9fff\u30a0-\u30ff]/.test(rest);
        const gift=f.need==='give'||(ko?/^[^\s,]{0,2}\s?(?:주었|줬|주고|주며|준다|드렸|주자)/.test(rest):/^て(?:やっ|あげ|くれ)/.test(rest)),cause=f.need==='cause';
        const before=all.filter(a=>a.at<f.at),subject=before.filter(a=>a.role==='subject').at(-1)??null,owner=before.filter(a=>a.role==='owner'&&(!a.body||f.need==='from')&&a.at>=start-1).at(-1)??null,to=before.filter(a=>(a.role==='to'||a.body)&&a.at>=0).at(-1)??null,object=before.filter(a=>a.role==='object').at(-1)??null;
        let who=subject,give=null,weak=false;
        // '민준이 건넨 코트를 걸쳤다': 꾸미는 말 속의 주어는 건너뜁니다.
        if(ko&&subject&&!adnominal&&/^(?:이|가)\s/.test(s.slice(subject.end))&&/^(?:이|가)\s(?:\S+\s){0,2}?\S*(?:N|은|는|던)\s/.test(open(s.slice(subject.end,f.at)))){const main=before.filter(a=>a.role==='subject'&&a.at<subject.at).at(-1);if(main)who=main;}
        const top=who;
        if(adnominal&&f.kind!=='state'){const next=all.find(a=>a.at>=f.end&&a.at-f.end<14);const noun=rest.match(ko?/^\S*\s(?:있[는던]\s)?([가-힣]+)/:/^\S{0,3}?([\u4e00-\u9fff\u30a0-\u30ff]+)/)?.[1]??'';if(next&&!/^(?:채|상태|모습|차림)/.test(noun))who=next;else if(ko&&/^\S*\s(?:있[는던]\s)?(?:[가-힣]+\s)?(?:낯선|다른|어떤|웬|모르는|누군가|마네킹|인형|손님|점원|직원|행인|사람들)/.test(rest))who={other:true};}
        if(cause)who=owner??to??object??{key:null};
        else if(gift&&f.kind==='on'){who=to??object??(owner&&owner!==subject?owner:null)??{key:null};const mine=SELF[lang].test(left)||prev?.kind==='off'&&prev.who===subject?.key;give=(owner&&owner!==who?owner.key:mine?top?.key??ctx.carry:null)??null;}
        else if(f.kind==='off'||f.kind==='state'||f.kind==='hair'){if(owner&&(!subject||owner.at>subject.at||f.kind!=='off'))who=owner;}
        else if(f.kind==='on'&&!subject&&owner)who=null;
        if(f.kind==='state'&&!owner){const person=before.filter(a=>a.key&&(a.role==='subject'||a.role==='owner')).at(-1);who=person??(subject?.other&&!subject.named?subject:null);}
        let key,other=false;
        if(who){if(who.other&&!(who.named&&ctx.unseen))other=true;else key=who.key;}
        else{key=ctx.carry;weak=true;}
        if(other){prev=null;continue;}
        const items=f.kind==='all'?own.filter(x=>!x.from):own;
        emit({kind:f.kind==='hair'?'hair':f.kind,items:f.kind==='hair'?[{c:HAIR,word:'',raw:f.verb}]:strip(items.length||f.kind==='all'||clothes?items:ctx.garment??[]),clothes:clothes&&!items.length,who:key??null,...(give&&give!==key?{give}:{}),weak,still:f.kind==='on'&&(adnominal||/^(?:고\s?있|N?은?\s?(?:채|상태))/.test(tail)||/차림|복장|姿/.test(f.verb))});
        prev={kind:f.kind,who:key??null};
    }
    // 동사 없이 입고 있다고 알려 주는 말: 서연의 붉은 드레스 자락이 흔들렸다 · 정장이 잘 어울렸다
    if(!found.length){const g=garmentsIn(s,lang);if(g.length){const owner=all.filter(a=>a.role==='owner'&&a.at<g[0].at&&g[0].at-a.end<16).at(-1),fits=ko&&/어울렸|어울린다|어울려 보/.test(s)?all.find(a=>['to','subject','owner'].includes(a.role)):null,a=fits??owner;
        if(a&&!a.other&&a.key&&!(ko?/예쁘|예뻐|사고|고르|골랐|걸려|걸어|옷장|가게|진열|마네킹|생각|상상|기억|떠올|꿈|말했|물었|바라보|쳐다보|찾|꺼내|접어|개어|빨래|세탁|벗|놓[여인]|들고/:/欲し|買|選|店|思|想像|言っ|見つめ|探|畳/).test(s))emit({kind:'show',items:strip(g),clothes:false,who:a.key,weak:false,still:true});}}
    const g=garmentsIn(s,lang);if(g.length)ctx.garment=strip(g);
    const subject=all.filter(a=>a.role==='subject').at(-1);if(subject)ctx.carry=subject.key??(subject.other?null:ctx.carry);
    for(const a of known)if(a.key)ctx.last.push(a.key);
}

// ---- 영어 ----
const ADV="(?:[a-z']+ly )?",EN_VERBS=[
['all',/\b(?:chang(?:ed|es|ing)(?= (?:into|clothes|out of|(?:her|his|their|my|your) (?:clothes|outfit)|back into))|got (?:dressed|changed)|gets (?:dressed|changed)|dressed (?:herself|himself|themselves)|transform(?:ed|s|ing)(?= )|slipp?(?:ed|s) into)/gi],
['off',/\b(?:took|takes|taking|taken|pull(?:ed|s|ing)|slipp?(?:ed|s|ing)|shrug(?:ged|s|ging)|peel(?:ed|s|ing)|kick(?:ed|s|ing)|tugg?(?:ed|s|ing)|toss(?:ed|es|ing)|slid|threw|throws)\b(?=(?: [a-z'-]+){0,6}? off\b)|\bshrugg(?:ed|ing) out of|\bremov(?:ed|es|ing)\b|\bunti(?:ed|es)\b|\buntying\b|\bundid\b|\bundoes\b|\bstripp(?:ed|ing)\b|\bstrips\b|\bundress(?:ed|es|ing)\b|\bshed\b|\bdiscard(?:ed|s|ing)\b/gi],
['off',/\b(?:help(?:ed|s|ing) [a-z]+ out of|(?:slid|fell|slipped|falls|slides) (?:from|off|down|to))\b/gi],
['on',/\b(?:put|puts|putting|pull(?:ed|s|ing)|slipp?(?:ed|s|ing)|threw|throws|shrugg?(?:ed|s|ing)|toss(?:ed|es))\b(?=(?: [a-z'-]+){0,6}? on\b(?! (?:the|a) (?:chair|floor|bed|table|hook|rack|sofa)))|\b(?:wears|wore|wearing|donn(?:ed|ing)|dons)\b|\b(?:dressed|clad) in\b|\bwrapp(?:ed|ing)\b|\bwraps\b|\bdrap(?:ed|es|ing)\b|\bbuttoned up\b|\b(?:is|was|stood|sat|appeared|arrived|came|walked|emerged)(?: [a-z]+){0,3} in (?=(?:a|an|her|his|their) )/gi],
['state',/\b(?:soaked|drenched|wet|damp|torn|tore|ripped|stained|muddy|bloodied|dirtied|unbutton(?:ed|s|ing)|crumpled)\b/gi],
];
const EN_HAIR=/\b(?:tied|ties|tying|pulled|put|pinned|braided|braids|gathered|let|cut|undid|loosened)\b(?: up| back)? (?:her|his|my|your|their|[A-Z][a-z]+'s)(?: [a-z]+){0,2} hair\b/gi;
const EN_NOT=/(?:\b(?:not|never|n't|nearly|almost|would|could|should|might|may|must|will|'ll|if|unless|without|instead of|before|about|of|from|imagin\w+|dream\w+|remember\w*|recall\w*|regret\w*|mind|avoid\w*|refus\w+|considered|suggest\w*|wish\w*|used to|going to|want\w* to|tried to|try to|told \w+ to|asked \w+ to)\b(?: \w+){0,2} )$|(?:\b(?:yesterday|last (?:night|week|year|time)|tomorrow|someday|once|years ago)\b[^,;]*)$/i;
const EN_AFTER=/\b(?:yesterday|last (?:night|week|year)|tomorrow|someday|years ago|in (?:her|his|my) (?:dream|memory|mind))\b/i;
const EN_OTHER=/\b(?:(?:the |a )?(?:mannequin|someone|somebody|stranger|clerk|customer|passerby|statue|doll|model|crowd|people)|(?:another|other) (?:girl|boy|man|woman|person))\b/gi;
const EN_ITEM=ITEMS.map(x=>({c:x,re:new RegExp(`(?<![A-Za-z])(?:${x.enSrc})(?![A-Za-z])`,'gi')}));
const enItems=part=>{const out=[];for(const {c,re} of EN_ITEM)for(const m of part.matchAll(re)){if(/\b(?:over|under|beneath|above|around|against) (?:[a-z']+ ){0,3}$/i.test(part.slice(0,m.index)))continue;if(/^ties?$/i.test(m[0])&&/^ (?:her|his|up|back)/.test(part.slice(m.index+m[0].length)))continue;out.push({c,word:SPECIFIC.has(c.slot)?wordOf(m[0]):'',raw:m[0],at:m.index,end:m.index+m[0].length});}return out.filter((x,i,l)=>!l.some((y,k)=>k!==i&&y.at<=x.at&&y.end>=x.end&&(y.end-y.at>x.end-x.at)));};
function readRight(s,ctx,emit){
    const named=mentions(s,ctx.people),acts=[...named.map(m=>({...m,owner:/^(?:'s|’s|s')/.test(s.slice(m.end))}))];
    for(const m of s.matchAll(/\b(she|he|her|his|him|I|my|me|you|your|they|their)\b/gi)){const w=m[1].toLowerCase(),girl=/^(?:she|her)$/.test(w),boy=/^(?:he|his|him)$/.test(w);acts.push({pron:girl?'girl':boy?'boy':'',word:w,owner:/^(?:his|my|your|their)$/.test(w)||w==='her'&&/^ [a-z-]/.test(s.slice(m.index+3)),object:/^(?:him|me)$/.test(w),key:/^(?:i|my|me)$/.test(w)?ctx.me??null:/^you/.test(w)?ctx.you??null:undefined,at:m.index,end:m.index+m[0].length});}
    for(const m of s.matchAll(EN_OTHER))acts.push({key:null,other:true,at:m.index,end:m.index+m[0].length,owner:/^'s/.test(s.slice(m.index+m[0].length))});
    acts.sort((a,b)=>a.at-b.at);
    const settle=(a,subject)=>{if(!a)return null;if(a.key!==undefined)return a.key;if(subject&&a!==subject){const sk=settle(subject);if(sk&&ctx.people.find(p=>p.key===sk)?.kind===a.pron)return sk;if(sk&&!ctx.people.find(p=>p.key===sk)?.kind)return sk;}return pick(a.pron,ctx);};
    const found=[];for(const [kind,re] of EN_VERBS)for(const m of s.matchAll(re))if(!found.some(f=>f.at<m.index+m[0].length&&f.end>m.index))found.push({kind,at:m.index,end:m.index+m[0].length,verb:m[0].toLowerCase()});
    // I take off · you put on (현재형 일인칭 · 이인칭)
    for(const m of s.matchAll(/\b(?:I|you)\b (?:[a-z]+ly )?(take|pull|slip|remove|strip|put|wear|change|throw)\b/gi)){const at=m.index+m[0].length-m[1].length,w=m[1].toLowerCase(),after=s.slice(at);const kind=w==='change'?'all':/^(?:remove|strip)$/.test(w)||/^\w+(?: [a-z'-]+){0,6}? off\b/i.test(after)?'off':w==='wear'||/^\w+(?: [a-z'-]+){0,6}? on\b/i.test(after)?'on':'';if(kind)found.push({kind,at,end:at+w.length,verb:w});}
    for(const m of s.matchAll(EN_HAIR))found.push({kind:'hair',at:m.index,end:m.index+m[0].length,verb:m[0]});
    found.sort((a,b)=>a.at-b.at);let carry=null,emitted=false;
    for(const [i,f] of found.entries()){
        if(EN_NOT.test(s.slice(0,f.at))||EN_AFTER.test(s.slice(f.end)))continue;
        const stop=s.slice(f.end).search(/[;,]|\b(?:and then|then|while|before|as|but|when)\b/),next=found[i+1]?.at??s.length,end=Math.min(stop<0?s.length:f.end+stop,next),after=s.slice(f.end,end);let own=enItems(after);const clothes=CLOTHES.en.test(after)||/^(?:stripp|strips|undress)/.test(f.verb);
        if(f.kind==='state'||/^(?:slid|fell|slipped|falls|slides)/.test(f.verb)){const back=enItems(s.slice(Math.max(0,f.at-50),f.at));if(back.length)own=back;}
        if(!own.length&&/\b(?:it|them)\b/.test(after)&&(carry??ctx.garment))own=carry??ctx.garment;
        if(f.kind!=='hair'&&f.kind!=='all'&&f.kind!=='state'&&!own.length&&!clothes)continue;
        const before=acts.filter(a=>a.at<f.at),subject=before.filter(a=>!a.owner&&!a.object).at(-1)??null,inside=acts.filter(a=>a.at>=f.end-(f.kind==='hair'?f.verb.length:0)&&a.at<end),owner=inside.find(a=>a.owner&&own.some(x=>f.end+(x.at??0)>a.at))??(f.kind==='hair'?inside[0]:null)??(f.kind==='state'||/^(?:slid|fell|slipped)/.test(f.verb)?acts.filter(a=>a.owner&&Math.abs(a.at-f.at)<60).at(-1):null),target=s.slice(f.end,end).match(/\b(?:over|around|on|onto|about) ([^,;.]+)/);
        let who=subject,give=null;
        if(f.kind==='on'&&/^(?:put|pull|slip|threw|throw|toss|wrap|drap)/.test(f.verb)&&target){const at=f.end+target.index,to=inside.filter(a=>a.at>at).find(a=>!(a===owner&&a.at<at));if(to){const key=settle(to,subject),sk=settle(subject);if(key&&key!==sk||to.pron&&ctx.people.find(p=>p.key===sk)?.kind&&to.pron!==ctx.people.find(p=>p.key===sk)?.kind){who=to;give=owner&&owner.at<at?settle(owner,subject):null;}}}
        else if(f.kind==='off'||f.kind==='state'||f.kind==='hair')who=(/^help/.test(f.verb)?null:owner)??(/^help/.test(f.verb)?acts.find(a=>a.at>=f.at&&a.at<end&&!a.owner)??{key:null}:subject);
        if(who?.other)continue;
        let key=who?who===subject?settle(who):settle(who,subject):ctx.carry;const weak=!who;
        if(f.kind==='state'&&!own.length&&!/\b(?:to the (?:skin|bone)|through)\b/.test(after)&&!who)continue;
        emit({kind:f.kind,items:f.kind==='hair'?[{c:HAIR,word:'',raw:f.verb}]:strip(own),clothes:clothes&&!own.length,who:key??null,...(give&&give!==key?{give}:{}),weak,still:f.kind==='on'&&/^(?:wear|wore|dressed|clad|is|was|stood|sat|appeared|arrived|came|walked|emerged)/.test(f.verb)});emitted=true;if(own.length)carry=own;
    }
    if(!found.length){const g=enItems(s);if(g.length){const owner=acts.filter(a=>a.owner&&a.at<g[0].at&&g[0].at-a.end<20).at(-1);if(owner&&!owner.other&&settle(owner,acts.find(a=>!a.owner))&&!/\b(?:bought|buy|store|shop|closet|wardrobe|hung|hanging|looked at|stared at|thought|imagin|dream|remember|said|folded|laundry|held|holding|reached for|pretty)\b/i.test(s))emit({kind:'show',items:strip(g),clothes:false,who:settle(owner,acts.find(a=>!a.owner)),weak:false,still:true});}}
    const g=enItems(s);if(g.length)ctx.garment=strip(g);
    const subject=acts.filter(a=>!a.owner&&!a.object).at(0);if(subject){const key=settle(subject);if(key)ctx.carry=key;else if(subject.other)ctx.carry=null;}
    for(const a of named)ctx.last.push(a.key);
}

// 본문 한 덩이에서 옷에 일어난 일을 차례로.
// me: 이 글에서 '나'인 사람, you: '너'인 사람, unseen: 본문에 이름이 한 번도 안 나온 인물이 있음(본문은 카엘, 등록은 Kael)
// ctx를 주면 앞 문단에서 이야기하던 사람 · 옷을 이어서 봅니다.
export function readEvents(value,{people,me=null,you=null,carry=null,last=[],unseen=false,ctx={people,me,you,carry,last,unseen,garment:null}}={}){
    const out=[];
    for(const s of sentences(narration(value))){
        const lang=langOf(s);if(!lang||s.length>1200)continue;
        const emit=e=>out.push({...e,src:s});if(lang==='en')readRight(s,ctx,emit);else readLeft(s,lang,ctx,emit);
    }
    return out;
}
// 뒤에 반대 일이 있으면 앞의 것은 지나간 일: 걸쳤다 … 벗었다
export const standing=events=>events.filter((e,i)=>!['on','off'].includes(e.kind)||!events.some((x,k)=>k>i&&['on','off'].includes(x.kind)&&x.kind!==e.kind&&(x.who===e.who||!x.who||!e.who)&&e.items.some(a=>x.items.some(b=>matches(a,b)))));
export const inStory=(quote,story)=>{const q=loose(quote);return q.length>=3&&loose(story).includes(q);};
export const unknownTongue=value=>!langOf(text(value));
export const unseenIn=(value,people)=>people.some(p=>p.re&&String(value).search(p.re)<0);

// ---- 지금 옷 정하기 ----
const loose=value=>text(value).toLowerCase().replace(/[\s"'“”‘’「」『』`.,!?…:;()\-—–]+/g,'');
const matches=(x,g)=>!!x.c&&x.c===g.c&&(!x.word||!g.word||x.word===g.word)||!!x.c&&/겉옷|上着/.test(g.raw??'')&&['mid','over'].includes(x.c.slot);
const covers=(events,x)=>events.some(e=>e.clothes&&x.c?.slot!=='hair'||e.items.some(g=>matches(x,g))||!x.c&&e.items.length===0);
const sameTag=(a,b)=>a.key===b.key,BASE=['top','bottom','one'];
const clash=(a,b)=>a.c&&b.c&&(a.c===b.c&&!['jewel','carry','under'].includes(a.c.slot)&&!(a.word&&b.word&&a.word!==b.word&&a.c.slot==='tie')||a.c.slot==='one'&&['top','bottom'].includes(b.c.slot)||b.c.slot==='one'&&['top','bottom'].includes(a.c.slot));
const put=(worn,x)=>[...worn.filter(y=>!sameTag(x,y)&&!clash(x,y)),x];
const like=(x,g)=>x.c?matches(x,g):false;
const drop=(worn,x)=>{const by=f=>worn.some(f)?worn.filter(y=>!f(y)):null;return by(y=>sameTag(x,y))??by(y=>y.c===x.c&&!!x.c&&headWord(y.key)===headWord(x.key))??(x.c?by(y=>matches(y,{c:x.c,word:x.word})):null)??worn;};
const soak=(worn,x)=>{const at=worn.findIndex(y=>sameTag(x,y)||y.c&&y.c===x.c&&headWord(y.key)===headWord(x.key));if(at<0||!x.c)return worn.some(y=>sameTag(y,x)&&y.state===x.state)?worn:[...worn,x];return worn.map((y,i)=>i===at&&y.state!==x.state?item(`${x.state} ${y.tag.replace(STATE,'')}`.trim()):y);};
// AI가 낸 변화 기록: "remove | black coat | 본문 문장" 또는 {kind, tags, quote}
const KINDS=[['remove',/^(?:remov|off|take|took|벗|untie|lose|drop)/i],['replace',/^(?:replac|chang|swap|switch|new|full|갈아|transform)/i],['state',/^(?:state|wet|torn|dirty|damage|condition|open|상태)/i],['add',/^(?:add|on|put|wear|입|don|tie)/i]];
export function readChange(value){
    const rows=(Array.isArray(value)?value:value?[value]:[]).slice(0,8);
    return rows.map(row=>{
        const [kind,tags,quote]=typeof row==='string'?row.split('|').map(x=>x.trim()):[row?.kind??row?.type,row?.tags??row?.outfit??row?.what,row?.quote??row?.evidence];
        const own=KINDS.find(([,re])=>re.test(String(kind??'').trim()))?.[0];return own?{kind:own,tags:Array.isArray(tags)?tags.join(', '):String(tags??''),quote:String(quote??'').replace(/^["'“”「」『』]+|["'“”「」『』]+$/g,'')}:null;
    }).filter(Boolean);
}
const COVER=/^(?:completely |fully )?(?:nude|naked)$|^(?:topless|bottomless|shirtless)$/i;
// prev: 앞 장면의 옷, null이면 아직 정해지지 않음. ask: {outfit, change}. events: 이 사람에게 일어났을 수 있는 일(readEvents 가운데 who가 이 사람이거나 모르는 것)
// seen(quote): 그 문장이 본문(대사 밖)에 있고 낱말표가 없는 말이면 true
export function decideOutfit(prev,ask,events,{foreign=()=>false}={}){
    const outfit=text(ask.outfit).trim(),changes=ask.change??[];
    if(prev===null||prev===undefined)return{outfit:outfit||null,by:'first'};
    const start=outfitItems(prev);let worn=start;const of=(...kinds)=>events.filter(e=>kinds.includes(e.kind)),want=outfitItems(outfit),use=new Set(),mark=list=>list.forEach(e=>use.add(e));
    const bySource=(list,quote)=>{const q=loose(quote);if(q.length<3)return list;const own=list.filter(e=>{const s=loose(e.src);return s.includes(q)||q.includes(s);});return own.length?own:list;};
    const whole=()=>{const full=of('all');if(full.length)return full;const on=of('on','show').filter(e=>e.items.some(g=>g.c.slot==='one'&&!worn.some(x=>x.c?.slot==='one'&&!g.word&&wordless(x,g))&&want.some(x=>matches(x,g))));return on;};
    const wordless=(x,g)=>g.raw&&(x.c===g.c)&&tagSays(x.key,g.raw);
    let touched=false;
    for(const ch of changes){
        const items=outfitItems(ch.tags),given=foreign(ch.quote);let ok=given;
        if(ch.kind==='replace'){const full=bySource(of('all'),ch.quote),on=of('on','show').filter(e=>items.concat(want).some(x=>x.c?.slot==='one'&&e.items.some(g=>matches(x,g))));ok||=!!full.length||!!on.length;if(ok){mark(full);mark(on);worn=want.length?want:items.length?items:worn;touched=true;continue;}}
        if(ch.kind==='remove')for(const x of items)if(given||covers(bySource(of('off'),ch.quote),x)||x.c?.slot==='hair'&&of('hair').length){worn=drop(worn,x);touched=true;}
        if(ch.kind==='add'||ch.kind==='replace')for(const x of items)if(given||covers(of('on','show','all'),x)||x.c?.slot==='hair'&&of('hair').length){worn=put(worn,x);touched=true;}
        if(ch.kind==='state')for(const x of items)if(given||of('state').some(e=>!e.items.length||e.items.some(g=>matches(x,g)))){worn=soak(worn,x);touched=true;}
    }
    if(!want.length)return finish();
    // 옷을 통째로 적음: 본문이 말하는 만큼만 받습니다.
    const full=whole();if(full.length&&!touched){mark(full);return{outfit,by:'all',use};}
    const offs=of('off'),bare=offs.some(e=>e.clothes);
    if(bare&&!touched&&(want.some(x=>COVER.test(x.key)||x.c?.slot==='under')||of('on').some(e=>want.some(x=>x.c&&e.items.some(g=>matches(x,g)))))){mark(offs);return{outfit,by:'undress',use};}
    for(const y of worn)if(!want.some(x=>sameTag(x,y))&&covers(offs,y))worn=worn.filter(z=>z!==y);
    for(const x of want){
        const base=worn.find(y=>sameTag(x,y));if(base){if(x.state&&x.state!==base.state&&(of('state').some(e=>!e.items.length||e.items.some(g=>matches(x,g)))))worn=soak(worn,x);continue;}
        if(x.state&&of('state').some(e=>!e.items.length||e.items.some(g=>matches(x,g)))&&worn.some(y=>y.c&&y.c===x.c)){worn=soak(worn,x);continue;}
        if(x.c?.slot==='hair'&&of('hair').length||x.c&&covers(of('on','show'),x)){if(!worn.some(y=>y.c===x.c&&!y.word&&!x.word&&of('on').every(e=>e.still)))worn=put(worn,x);continue;}
        // 아직 안 정해진 속옷차림 자리: 코트를 벗은 뒤의 셔츠처럼 비어 있는 상의 · 하의는 채웁니다.
        const body=worn.filter(y=>!y.c||BASE.includes(y.c.slot));
        if(x.c&&BASE.includes(x.c.slot)&&!body.some(y=>!y.c||y.c.slot==='one'||y.c.slot===x.c.slot||x.c.slot==='one'))worn=[...worn,x];
    }
    return finish();
    function finish(){const now=say(worn);return{outfit:now===say(start)?text(prev).trim():now,by:touched?'change':'text',use};}
}
// 같은 자리의 옷이 그 낱말과 같은 옷인지(교복을 입고 있는데 '교복'이 또 나옴)
const PAIR=[[/교복|制服|uniform/,/uniform|serafuku|gakuran|sailor/],[/드레스|ドレス|dress/i,/dress/],[/원피스|ワンピース/,/dress/],[/잠옷|파자마|パジャマ|寝間着|pajamas|pyjamas/i,/pajamas|pyjamas|nightgown|nightwear|sleepwear/],[/가운|ガウン|robe/i,/robe|gown/],[/정장|양복|スーツ|suit/i,/suit/],[/수영복|비키니|水着|ビキニ|swimsuit|bikini/i,/swim|bikini/],[/한복/,/hanbok/],[/기모노|着物|kimono/i,/kimono/],[/유카타|浴衣|yukata/i,/yukata/],[/갑옷|鎧|armou?r/i,/armou?r/]];
function tagSays(key,raw){return PAIR.some(([a,b])=>a.test(raw)&&b.test(key));}

// 글이 분명히 말한 것은 AI가 빠뜨려도 적용합니다: 벗은 옷을 빼고, 남에게 걸쳐 준 옷은 옮기고, 다시 입으면 되돌립니다.
// state: {이름:{outfit, spare:[벗어 둔 옷], bare:[외형에서 뺄 것]}}. fallback(이름): 등록된 복장. 바뀐 이름을 돌려줍니다.
export function applyEvents(state,events,fallback=()=>''){
    const touched=new Set(),get=name=>outfitItems(state[name]?.outfit??fallback(name)),save=(name,worn,spare)=>{state[name]={...state[name],outfit:say(worn),...(spare?.length?{spare:spare.slice(-4)}:{})};if(!spare?.length)delete state[name].spare;touched.add(name);};
    for(const e of events){
        if(!e.who||!e.items.length)continue;
        if(e.kind==='off'){
            const worn=get(e.who),gone=worn.filter(x=>e.items.some(g=>like(x,g)));
            if(gone.length)save(e.who,worn.filter(x=>!gone.includes(x)),[...(state[e.who]?.spare??[]),...gone.map(x=>x.tag)]);
            if(e.items.some(g=>g.c.slot==='eyes')){state[e.who]={...state[e.who],bare:[...new Set([...(state[e.who]?.bare??[]),'eyes'])]};touched.add(e.who);}
        }else if(e.kind==='on'&&!e.still){
            const from=e.give&&(get(e.give).find(x=>e.items.some(g=>like(x,g)))??(state[e.give]?.spare??[]).map(item).find(x=>e.items.some(g=>like(x,g))));
            if(from){
                const giver=get(e.give);save(e.give,giver.filter(x=>x.key!==from.key),(state[e.give]?.spare??[]).filter(t=>item(t).key!==from.key));
                if(state[e.who]||fallback(e.who)||e.known)save(e.who,put(get(e.who),from),state[e.who]?.spare);
            }else{
                const spare=(state[e.who]?.spare??[]).map(item),back=spare.filter(x=>e.items.some(g=>like(x,g))).at(-1);
                if(back)save(e.who,put(get(e.who),back),spare.filter(x=>x!==back).map(x=>x.tag));
            }
            if(e.items.some(g=>g.c.slot==='eyes')&&state[e.who]?.bare){const {bare,...rest}=state[e.who];state[e.who]=rest;touched.add(e.who);}
        }else if(e.kind==='all'&&state[e.who]?.spare){const {spare,...rest}=state[e.who];state[e.who]=rest;}
    }
    return touched;
}
