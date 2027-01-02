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
['one','(?:sun|mini|ball|night|evening |wedding )?dress(?:es)?(?! (?:shirts?|shoes?|pants|socks?))|(?:ball ?|night ?)?gown|jumpsuit|overalls|yukata|kimono|hanbok|(?:bath)?robe|pajamas|pyjamas|(?:one-piece )?swimsuits?|bikini|leotard|(?:school |maid |military |sailor )?uniform|serafuku|gakuran|tuxedo|(?:business |black |white |gray |track|body|space|wet ?)?suit(?! (?:jacket|pants))|armou?r|cheongsam|qipao|hanfu|costume|maid outfit|romper|onesie|nightwear|sleepwear|loungewear|(?:bath )?towel','드레스|원피스|가운|유카타|기모노|한복|잠옷|파자마|네글리제|수영복|비키니|교복|제복|유니폼|군복|체육복|운동복|트레이닝복|정장|양복|턱시도|갑옷|상복|메이드복|의상|점프슈트|치파오|타월|수건','ドレス|ワンピース|ガウン|浴衣|着物|パジャマ|寝間着|水着|ビキニ|制服|セーラー服|体操服|スーツ|鎧|衣装|タオル'],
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
const SAME=[['coat','코트','コート','외투','外套','overcoat','trench coat'],['cardigan','카디건','가디건','カーディガン'],['jacket','재킷','자켓','ジャケット','점퍼','windbreaker'],['hoodie','후드','パーカー'],['vest','조끼','ベスト','waistcoat','life jacket'],['blazer','블레이저','ブレザー'],['cloak','망토','マント','cape','케이프','ケープ'],['parka','파카','패딩'],['tie','넥타이','ネクタイ','타이'],['ribbon','리본','リボン'],['necklace','목걸이','ネックレス','pendant','펜던트'],['earring','귀걸이','귀고리','イヤリング','ピアス'],['ring','반지','指輪'],['bracelet','팔찌','ブレスレット'],['choker','초커','チョーカー'],['watch','시계','腕時計'],['umbrella','우산','양산','傘','parasol'],['bag','가방','배낭','핸드백','鞄','カバン','リュック','backpack'],['sword','검','剣'],['hat','모자','帽子','cap','beret','beanie','베레모','비니'],['hood','hood'],['helmet','투구','헬멧','兜','ヘルメット'],['crown','왕관','티아라','王冠','tiara'],['veil','베일','ベール']];
const wordOf=value=>{const v=value.toLowerCase();let best='',size=0;for(const row of SAME)for(const w of row)if(v.includes(w)&&w.length>size){best=row[0];size=w.length;}return best;};
const SPECIFIC=new Set(['mid','over','tie','jewel','carry','head']);
// 태그 하나 → {tag, key, c(자리), word, state}
const STATE=/^(?:soaked|soaking wet|soaking|drenched|dripping|damp|see-through|torn|ripped|dirty|muddy|stained|bloody|blood-stained|crumpled|wrinkled|disheveled|half-unbuttoned|unbuttoned|untied|loosened|rolled-up|partially|open|wet)\s+/i;
const plain=tag=>tag.toLowerCase().replace(/[{}[\]]/g,'').replace(/^-?\d*\.?\d+::|::$/g,'').replace(/_/g,' ').trim();
const conceptOf=tag=>HAIR_TAG.test(tag)?HAIR:ITEMS.find(x=>x.en.test(tag))??null;
function item(tag){let key=plain(tag),state='';for(let m;(m=key.match(STATE));key=key.slice(m[0].length))state+=m[0];const c=conceptOf(key);return{tag,key,c,word:c&&SPECIFIC.has(c.slot)?wordOf(key):'',state:state.trim()};}
// 태그의 밑줄은 빈칸으로(red_dress → red dress). text()는 본문의 _기울임_ 표시를 지우므로 태그에 바로 쓰면 reddress가 됩니다.
const tagText=value=>text(String(value??'').replace(/_/g,' '));
export const outfitItems=outfit=>splitTags(tagText(outfit)).flatMap(tag=>/ with /i.test(tag)&&!/[{}[\]:]/.test(tag)&&tag.split(/ with (?:an? )?/i).every(x=>conceptOf(x))?tag.split(/ with (?:an? )?/i):[tag]).map(x=>x.trim()).filter(Boolean).map(item);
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
// 한 글자 한자 이름(蓮)은 일본어 조사·호칭이 이어질 때만 본다. 木蓮이나 蓮子의 일부는 제외한다.
const singleKanji=name=>/^[\u3400-\u9fff]$/.test(name);
export const usableName=name=>name.length>1||singleKanji(name);
const JA_SUFFIX='(?:さん|ちゃん|くん|君|様|先輩|先生)',JA_PARTICLE='[はがものにへをと]';
const JA_TITLE=new RegExp(`^${JA_SUFFIX}(?=${JA_PARTICLE})`);
const nameRe=name=>singleKanji(name)?`(?<![一-鿿々])${name}(?=${JA_SUFFIX}?${JA_PARTICLE})`:/[가-힣]/.test(name)?`(?<![가-힣])(?:[가-힣](?=${esc(name)}))?${esc(name)}(?:이(?=[는가를의랑와도에]))?`:/^[\x00-\x7f]+$/.test(name)?`(?<![A-Za-z])${esc(name)}(?![A-Za-z])`:esc(name);
// 둘 이상이 같이 쓰는 이름은 쓰지 않습니다.
export function peopleOf(list){
    const count=new Map(),all=list.map(p=>({...p,names:[...new Set((p.names??[p.key]).map(x=>text(x).trim()).filter(usableName))]}));
    for(const p of all)for(const n of p.names)count.set(n.toLowerCase(),(count.get(n.toLowerCase())??0)+1);
    return all.map(p=>({...p,names:p.names.filter(n=>count.get(n.toLowerCase())===1).sort((a,b)=>b.length-a.length)})).map(p=>({...p,re:p.names.length?new RegExp(p.names.map(nameRe).join('|'),'gi'):null}));
}
const mentions=(s,people)=>people.flatMap(p=>p.re?[...s.matchAll(p.re)].map(m=>({key:p.key,at:m.index,end:m.index+m[0].length})):[]).sort((a,b)=>a.at-b.at).filter((m,i,l)=>!l.some((x,k)=>k!==i&&x.at<=m.at&&x.end>=m.end&&(x.end-x.at>m.end-m.at)));

// ---- 한국어 · 일본어: 옷이 동사 앞에 옵니다 ----
const KO_GARMENT_END=new RegExp(`(?:${ITEMS.map(x=>x.ko).join('|')})$`),KO_GARMENT=ITEMS.map(x=>({c:x,re:new RegExp(x.ko,'g')})),JA_GARMENT=ITEMS.map(x=>({c:x,re:new RegExp(x.ja,'g')}));
const CLOTHES={ko:/옷(?:을|이|은|도|들|가지|\s|$)|옷가지|의복|알몸|맨몸|나체/,ja:/服|衣服|着ている(?:もの|物)|裸/,en:/\b(?:clothes|clothing|garments?|outfit|everything|naked|nude)\b/i};
const CLOTHES_ALL={ko:new RegExp(CLOTHES.ko.source,'g'),ja:new RegExp(CLOTHES.ja.source,'g')};
// 종류, 동사, 꼭 필요한 옷 자리('' = 아무 옷 · 옷이 없어도 됨, '*' = 옷이 꼭 있어야 함)
const KO_VERBS=[
['state',/젖(?!가슴|꼭지|병|소|먹)(?=[었어은고])|축축(?=[해했하])|흠뻑|찢(?=[어었겨겼긴])|더러워졌|더럽혀|얼룩(?:졌|이|진)|구겨(?=[져졌진])|피(?:가|로|에) (?:묻|물들|젖|얼룩)|풀어\s?헤[쳐쳤]|단추[가를는]? ?(?:모두 |몇 개 |하나 |두 개 )*(?:풀|끌|열|떨어)/g,''],
['all',/갈아\s?입(?=[었고은으히혔혀는을지기자던음어습더네느])|갈아\s?입[혔혀]|(?<=(?<![가-힣])옷을 |(?<![가-힣])옷으로 |복장을 |복장으로 )(?:바꿔|바꾸어|새로|차려|챙겨|모두)\s?입|환복(?=[했하을])|변신(?=[했하해])|(?<=모습[이으]?로? ?)(?:되었|됐|변했|변해|바뀌었|바뀌어|탈바꿈)|변장(?=[했하해])/g,''],
['off',/벗겨(?=\s?[주줬내냈져졌버 ])|벗기(?=[고며자었])|벗겼/g,'cause'],
['off',/벗(?=[었어으고는은을지던자기습더네느])(?!어나|어난)/g,''],
['off',/(?:풀(?=[었어고며자러지더던는])|푼(?=[다 ])|풉(?=니)|끌[러렀])(?!이)/g,'tie|scarf|waist|hands|front|jewel'],
['off',/(?:빼(?=[고며서냈더 ])|뺐|뺀(?=[다 ])|뺍(?=니)|뽑)/g,'jewel|eyes|hands|face'],
['off',/(?:흘러내|미끄러져 내|미끄러져 떨어|떨어)(?=[려렸리졌져지])/g,'from'],
['on',/입(?:히(?=[고며])|혔|혀)|씌[워웠우]|신[겨겼]|둘러(?=\s?[주줬])|걸쳐(?=\s?[주줬])|덮어(?=\s?[주줬])|매어?(?=\s[주줬])|채워(?=\s?[주줬])|끼워(?=\s?[주줬])/g,'give'],
['on',/(?<![가-힣])(?:차려|껴|받쳐|덧)?입(?=[었고은으는을지던자기어습더네느])/g,'*'],
['on',/걸[쳤쳐치친칩]|걸칠|두[르른릅]|둘[렀러]|덮[었어]|(?<![가-힣])신(?=[었고은으는을지던어습더])(?!고는)|차림|복장(?=[이으])|분장/g,'*'],
['on',/(?<![가-힣])(?:푹\s?|눌러\s?|고쳐\s?)*(?:쓰(?=[고며더]|ㄴ)|썼|써(?=[ ,.])|쓴(?=[ 다])|씁(?=니))/g,'head|eyes|face'],
['on',/(?<![가-힣])(?:고쳐 )?(?:매(?=[고며었더])|맸|맨(?=[ 다])|맵(?=니))/g,'tie|waist|front|scarf'],
['on',/(?<![가-힣])(?:끼(?=[고며었더])|꼈|낀(?=[ 다])|낍(?=니)|차(?=[고며더])|찼|찬(?=[ 다])|찹(?=니)|달(?=[았고])|단(?=다)|메(?=[고었더])|멘(?=[ 다])|멨)/g,'jewel|hands|eyes|face|carry|waist|tie'],
['on',/(?<![가-힣])(?:걸(?=[었어고])|끼웠)/g,'jewel'],
];
const KO_HAIR=/(?:머리(?:카락|칼)?|머릿결)[를을가이]?\s(?:[가-힣]+\s){0,4}?(묶|땋|틀어|올려|말아|풀(?=[었어고며])|잘랐|자르(?=[고며])|늘어뜨|빗어)/g;
const JA_VERBS=[
['all',/着替え(?=た|て|る|、|ま[しす])|着がえ(?=た|て)|変身(?=した|して|し、|する)|姿に(?:変わ|なっ)|変装(?=した|して)/g,''],
['off',/脱が(?:せ|し)(?=た|て)/g,'cause'],
['off',/脱(?:いだ|いで|ぎ(?:捨て|、|なが|ま[しす])|ぐ(?![なま]|つも|べき|こと))/g,''],
['off',/(?:外し|はずし|ほどい|解い)(?=た|て)|(?:外し|はずし|ほどき|解き)(?=ま[しす])|取っ(?=た|て)/g,'tie|scarf|waist|eyes|face|jewel|hands|head'],
['on',/着せ(?=た|て)|かぶせ(?=た|て)|羽織らせ(?=た|て)|(?<!出|見|話し|呼び|追い)(?:掛け|かけ|巻い)て(?:やっ|あげ|くれ)/g,'give'],
['on',/はめ(?=た|て|ま[しす])/g,'hands|jewel'],
['on',/(?<![\u4e00-\u9fff])着(?:け)?(?=た|て|ま[しす])|羽織(?=っ|り)|履い(?=た|て)|(?:履き|被り|かぶり|巻き)(?=ま[しす])|被っ(?=た|て)|かぶっ(?=た|て)|巻い(?=た|て)|締め(?=た|て|ま[しす])|(?<!出|見|話し|呼び|追い)(?:掛け|かけ)(?=た|て|ま[しす])|嵌め(?=た|て)|姿(?=で|だっ|の)/g,'*'],
['state',/濡れ(?=た|て)|びしょ|破れ(?=た|て)|汚れ(?=た|て)|はだけ(?=た|て)|ボタンを外/g,''],
];
const JA_HAIR=/髪を?[^、。]{0,10}?(結[っいわ]|束ね|まとめ|編[みん]|ほど|解|下ろ|切っ)/g;
// 동사 뒤: 일어나지 않은 일
// 어미 앞부분만 인용해도 뒤의 계획·관찰·사진 등의 문맥을 잃지 않습니다.
const KO_INDIRECT=/고\s+(?:나오|오|들어오)지\s*않|(?:을|울|할|릴|낄|쓸|찰)\s*(?:계획|예정|생각|작정)|(?:은|는|한|쓴|낀|친|던)\s+(?:건|것은|게|것이)\s+(?:어제|예전|지난|그때|작년)|(?:의|은|한|는|던|쓴|낀|친)\s+(?:옛|옛날|과거|오래된|어제의|작년의)\s*(?:사진|영상|그림|모습)/;
const KO_WATCH=/^\S*\s+(?!(?:채|뒤|다음|후|상태|것|손|옷|그|자신)(?:\s|[을를]))(?:[가-힣]+\s){0,2}?[가-힣]+[을를]\s+(?:[가-힣]+\s){0,2}(?:바라|지켜|쳐다|보았|봤|응시|구경)/;
const KO_NOT=/^[^\s,]{0,4}?(?:지\s?(?:는|도|조차)?\s?(?:않|못|말|마)|L까|려(?:고|다|는|던|\s|하|했)|(?:으|어|아)?(?:라|자|냐|다)(?:고|는\s?(?:말|명|부탁|이야|소리|지시|요구)|며|던)|(?:으)?면N?(?!N?서)|더라면|어도|아도|[어아여]\s?(?:달L?라|주세요|줄L?래|줘[.?!]|보고\s?싶|보고\s?파|볼L?까)|는\s대신|L (?:시간|틈|기회|여유|기분|마음|힘|수|것|생각|예정|작정|필요|뻔|일|리|까|용기|준비)|L지|L게|L걸|L래|[어아]야|고\s?싶|기로|기(?:는커녕|\s?전|\s?싫|를 (?:거부|망설|꺼)|만을?\s?기다)|(?:은|는|N|L) 적(?:이|은|도|조차)?\s?(?:없|있)|(?:은|는|N|L) 줄L?(?:로|만|은)?\s?(?:알|아N|모르|몰|착각)|다는\s?(?:소문|얘기|이야기|거짓|착각|오해)|는 (?:게|것이|편이) (?:좋|나[을L았]|어떻|어떠)|고 (?:오|나오|들어오|가|앉으)라|으(?:세요|십시오|시오|시죠)|L 때(?:마다|면N?)|\s?[가-힣]{0,3}곤N? ?(?:했|하)|[었았S]던|던\s|는 (?:상상|꿈|생각|척|시늉|법|것을 (?:상상|떠올)))/;
const KO_NOT2=/^[^\s,]{0,6}\s?(?:있|계)?[^\s,]{0,3}(?:는|N|던|L|은) [^,.]{0,24}(?:상상|떠올|떠올랐|기억|꿈|그리워|생각(?:이\s?났|났|했|하며|에)|회상)/;
const KO_BEFORE=/(?:^|\s)(?:안|못|덜)\s$|(?:어제|그제|지난\s?\S+|예전|옛날|작년|그날(?!\s?(?:밤|저녁|오후|오전|아침|새벽|낮|점심))|한때|내일|모레|나중에|언젠가|다음에|이따가?|훗날)(?!와 달리|와는|처럼 |부터|까지)[^,]*$/;
const JA_NOT=/^[^、。]{0,3}?(?:な(?:い|かった|く)|ず|よう(?:と|か)|たい|たら|れば|ば|ても|なさい|てくれ|てください|てほし|て欲し|と(?:言|思|命|頼)|つもり|べき|はず|夢|姿を(?:想像|思い出))/;
// 동사 뒤에 붙는 표현을 살핀다. 脱いだ의 だ는 동사에 포함되지만 はめた의 た는 뒤에 남는다.
// AI가 긍정 부분만 잘라서 인용해도 아래의 근거 확인에서 같은 표현을 다시 검사한다.
const JA_UNREAL=/(?:わけ|訳|の)(?:では|じゃ)(?:ない|なかった|なく|ありません)|(?:こと|事|時|とき|頃|姿|の)(?:を|が)(?:ふと)?(?:思い出|思い返|回想|想像)|(?:ふり|振り)(?:を?(?:し|する)|で)|かどうか|(?:て|で)は(?:いけな|ならな|だめ|ダメ)/;
const JA_UNREAL_TAIL=new RegExp(`^(?:た|だ|る|ていた|ている|ました)?(?:${JA_UNREAL.source})`);
const JA_BEFORE=/(?:昨日|以前|昔|あの時|明日|後で|いつか)\s*、?[^、]*$/;
const KO_ORDER=/^어[.!?~]*$/;
// 문장 전체가 지금 일이 아님: 습관 · 오래전 · 사진이나 꿈속
const KO_HABIT=/(?:^|\s)(?:항상|늘|언제나|매일(?:같이)?|매번|날마다|밤마다)\s(?!.*(?:던|듯|처럼|대로|결국|마침내|오늘))|(?<=[가-힣])\s?때마다\s(?!.*(?:결국|마침내|오늘))/,KO_AGO=/(?:^|\s)(?:(?:\d+|몇|수십?|십|일|이|삼|사|오|한|두|세|네)\s?(?:년|달|개월|주|주일)\s?전에?|어릴\s?(?:적|때)에?|어렸을\s?(?:적|때)에?|(?:어린|학창)\s?시절에?|처음 만난 날)(?=[\s,])([^]*)/,KO_FRAME=/(?:사진|그림|화면|꿈|영상|액자|잡지|포스터|텔레비전|TV|영화|드라마|앨범|기억|추억|상상|환상)\s?속(?:의|에서|에서는|에)?\s(?!(?:자신|얼굴|모습|\S*(?:사람|남자|여자|인물|아이))[을를]\s)/,KO_RECALL=/떠올렸|떠올랐|기억(?:했|났|이 났|하)|회상|생각났|년 전|시절/;
const KO_LOOKS='노란|하얀|까만|빨간|파란|붉은|푸른|검은|흰|낡은|긴|짧은|얇은|두꺼운|예쁜|고운|작은|큰|같은|젊은|어린|다른|많은|좋은|그런|이런|어떤',KO_GOT=new RegExp(`^(?:\\s\\S+){0,2}?\\s(?!(?:${KO_LOOKS})N?\\s)\\S*(?:N|은|던)\\s`);
const JA_PAST=/(?:写真|絵|画面|夢|映画|記憶)の中|子供の頃|幼い頃|(?:年|か月|ヶ月)前|毎晩|毎日|いつも(?!の|通り|どおり)/;
const EN_PAST=/\bin (?:the|an?|her|his|my|that|this|old|another)(?: [a-z]+)? (?:photo|photograph|picture|painting|poster|portrait|video|dream|movie|film|memory)s?\b(?! theat)|\bon the (?:poster|screen|tv)\b|\bevery (?:night|day|morning|evening|time|week|single)\b|(?<!\bas )(?<!\blike )\balways\b(?! been)|\b(?:usually|whenever)\b|\bwhen (?:she|he|I|they|[A-Z][a-z]+) (?:was|were) (?:still |just )?(?:a |an )?(?:child|kid|little|young|small)\b|\bas a (?:child|kid|little)\b|\b(?:years?|months?) ago\b|^had (?:she|he|i|they|you|[A-Z][a-z]+) /i,EN_RECALL=/\b(?:remember\w*|recall\w*|reminisc\w*|dream(?:ed|t|s)? (?:of|about|that))\b(?! to\b)[^,;]*$/i;
const KO_OTHER=/^(?:마네킹|인형|동상|석상|모델|손님|점원|직원|행인|종업원|누군가|사람들|사내들|여자들|남자들|아이들|학생들|그림|사진|벽|옷걸이|배우|주인공|가수|군중|관객)/,KO_ANY=/^(?:그녀|그|그이|소녀|소년|여자|남자|여인|사내|아이|여성|남성|청년|노인|아가씨|선배|후배|언니|오빠|형|누나|동생|친구|엄마|아빠|어머니|아버지|선생님?|교수|기사|병사|하녀|메이드|집사|왕자|공주|여왕|왕|사람|둘|두 사람|둘 다|모두|상대|애인|연인|아내|남편|부인|주인|주인님|의사|간호사|경찰|마법사|마녀|사장|팀장|대리|비서|과장|부장|차장|실장|회장|반장|그분|이분)$/;
const KO_FAR=/(?:^|\s)(?:한|어떤|낯선|웬|다른|또 다른|모르는|지나가던|옆자리|옆집|어느)\s(?:\S+\s)?$/,KO_GIRL=/(?:소녀|여자|여인|여성|아가씨|언니|누나|엄마|어머니|하녀|메이드|공주|여왕|아내|부인|마녀)$/,KO_BOY=/(?:소년|남자|사내|남성|오빠|형|아빠|아버지|집사|왕자|왕|남편)$/,KO_HUMAN=/[을를]\s|들어[와왔오]|말했|말한|물었|대답|웃|앉|일어|다가|걸어|서\s있|나타|멈|바라보|쳐다/,KO_GO=/^(?:들어|다가|걸어|올라|내려|돌아|되돌아|달려|뛰어|따라|뒤따라|쫓아|건너|지나|찾아|기어|날아|나아|물러|이어|넘어|빠져나|몰려|끌려|데려|가져|옮겨|스쳐|흘러|다녀)$/,KO_THING=/(?:옷|셔츠|코트|치마|자락|소매|단추|머리|머리카락|머리칼|어깨|몸|손|발|팔|다리|목|등|가슴|허리|얼굴|눈|비|눈물|물|바람|빗물|빗방울|땀|피|빛|빛줄기|햇빛|햇살|시간|공기|날씨|추위|더위|분위기|시선|마음|기분|소리|목소리|문|불|연기|안개|향기|냄새|날|밤|아침|저녁|오늘|이번|지금|이제|그제야|결국|마침내|곧|천|끈|매듭|지퍼|무게|열기|온기|정적|침묵|술|커피|와인|차|이유|생각|말|대답|것|곳|정도|동안|사이|순간|여기|거기|저기|마찬가지)$/;
const KO_ADVERB=/(?:없|같|굳|깊|높)$|^(?:같|없|굳|많|깊|일일|높|가까|나란|다|틈틈|곧|낱낱|끊임없|어김없|하염없|어|아|그러|그렇|이렇|저렇|스르르|어느새|먼저|천천|조용|살며시|살짝|급)$/;
// 문장의 주어 고르기: '서연은 히터가 켜지자 코트를 벗었다'는 서연
const KO_HARD=/(?:(?<![의모남여혼각환제탁상림과피왕황부기학])자(?:마자)?|(?<![머언비])니까?|(?<![화정반측표평])면|지만|데|도록|(?<![그이])때(?:마다)?|바람에|덕(?:분)?에|탓에|전에|동안|사이에?|순간|는 대로|앞에서)(?=[\s,])/,KO_WHY=/(?:(?<!에)서|니까)(?=[\s,])/,KO_JOINED=/[었았였했갔왔났됐겠혔졌쳤렸켰]고(?=[\s,])|지만(?=[\s,])|으나(?=[\s,])/,KO_TIME=/^\S*\s(?:동안|사이|순간|중|뒤|후|다음|채|즉시|날|때|대로|도중|와중|바람|김|탓|덕)/;
function subjectOf(before,s,at,inner){
    const subs=before.filter(a=>a.role==='subject');
    for(let i=subs.length-1;i>=0;i--){
        const a=subs[i],gap=s.slice(a.end,at),topic=subs.slice(0,i).findLast(x=>x.topic),joined=topic&&KO_JOINED.test(s.slice(topic.end,a.at));
        if(a.thing&&topic&&!inner&&!joined)continue;if(a.topic)return a;
        if(KO_HARD.test(gap)?topic||a.thing:topic&&(a.thing||!inner)&&!joined&&KO_WHY.test(gap))continue;
        // '민준이 건넨 코트를 걸쳤다': 꾸미는 말 속의 주어는 건너뜁니다.
        if(topic&&!inner&&!joined&&/^(?:이|가)\s(?:\S+\s){0,2}?\S*(?:N|은|는|던)\s/.test(open(gap)))continue;
        return a;
    }
    return null;
}
// '민준의 (낡은) 코트'처럼 바로 이어질 때만 옷 주인. '민준의 시선을 느끼며 코트를'은 아닙니다.
const KO_OWNS=/^(?:이)?의?\s(?:(?:목|어깨|몸|머리|손|발|팔|허리|얼굴|귀|손목|손가락|품)(?:에서|에)?\s)?(?:[가-힣]+(?<![을를이가로와과며고자서면지도만라까의아어여워려러져쳐켜대내에])\s){0,3}$/,JA_OWNS=/^の[^、。をにがはで]{0,8}(?:(?:首|肩|体)から)?$/;
// 걸친 곳이 몸이 아니라 팔 · 의자 · 옷걸이
const KO_HUNG=/(?:팔|팔뚝|의자|등받이|소파|난간|옷걸이|침대|난로|책상|탁자|테이블|문고리|벽|행거|손잡이|가방)(?:\s?위)?에\s?(?:\S+[을를]\s)?$/,JA_HUNG=/(?:椅子|いす|イス|ハンガー|ソファー?|壁|腕|手すり|フック|背もたれ|机)(?:の背|の上)?に(?:[^、。]{1,8}を)?$/;
const list=value=>new Set(String(value).split('|'));
// 이름 뒤 조사로 그 사람이 문장에서 무엇인지 봅니다.
const KO_TITLE=/^(?:이)?\s?(?:선배|후배|오빠|언니|누나|형|대리|과장|부장|차장|팀장|실장|사장|회장|이사|비서|선생|교수|씨|양|군|경|공작|백작|왕자|공주|황제|황녀)?(?:님)?(?=(?:[은는이가을를도와과랑만]|의|에게|한테|께)?(?:[\s,]|$))/;
const ROLE={ko:[['owner',/^(?:이)?의\s?/],['to',/^(?:이)?(?:에게|한테|께(?!서)|더러)/],['subject',/^(?:이)?(?:은|는|이|가|도|께서는?|만|까지|마저)?(?=[\s,]|$)/],['object',/^(?:이)?(?:을|를)/],['with',/^(?:이)?(?:와|과|랑|이랑|하고)/]],ja:[['owner',/^の/],['to',/^に|^へ/],['subject',/^[はがも]/],['object',/^を/],['with',/^と/]]};
const BODY={ko:/^(?:이)?의\s?(?:[가-힣]+\s)?(?:어깨|몸|등|머리|목|손|발|무릎|허리|얼굴|품)(?:에|위|\s위|로)/,ja:/^の(?:肩|体|背|頭|首|手|膝)(?:に|へ)/};
const SELF={ko:/(?:자신의|자기|본인의|스스로의|제|입고 있던|걸치고 있던|입은)\s?[^,]*$/,ja:/(?:自分の|自らの|着ていた)[^、]*$/};
const PRON={ko:[['girl',/(?<![가-힣])그녀/g],['boy',/(?<![가-힣])그(?=[는가의를도]|에게)(?!녀)/g]],ja:[['girl',/彼女/g],['boy',/彼(?!女)/g]]};
const FIRST={ko:/(?<![가-힣])(?:나(?=[는도를와랑]|의\s|에게|한테)|저(?=[는도를와]|의\s|에게|한테)|[내제](?=가|\s))/g,ja:/(?:私|僕|俺|わたし|あたし)/g},SECOND={ko:/(?<![가-힣])(?:(?:당신|그대)(?=[은이을과와만도의께\s,]|에게|한테|$)|(?:너|네)(?=[는가의도를와랑만]|에게|한테))/g,ja:/(?:あなた|君|お前)/g};

// '그녀 · 그'가 누구인지. far: 누구인지 모름('no' 남 · 'named' 모르는 이름 · 'any' 등록된 사람일 수도 있음 → AI가 짚어 줄 때만)
function pick(kind,ctx,not=null){
    if(ctx.alien&&(!ctx.alien.kind||ctx.alien.kind===kind))return{key:null,far:'any'};
    let own=ctx.people.filter(p=>p.kind===kind);if(own.length>1)own=own.filter(p=>p.key!==not);if(own.length===1)return{key:own[0].key};
    if(!own.length)return{key:null,...(ctx.people.some(p=>!p.kind)?{}:{far:'any'})};
    const near=[ctx.carry,ctx.main].find(k=>own.some(p=>p.key===k)),last=[...new Set(ctx.last.slice(-6))].filter(k=>own.some(p=>p.key===k));
    return near?{key:near}:last.length===1?{key:last[0]}:{key:null,far:'any'};
}
// 문장 안에 나온 사람(이름 · 대명사 · 나 · 너)과 그 구실
function actors(s,lang,ctx){
    const out=mentions(s,ctx.people).map(m=>{const t=lang==='ko'?s.slice(m.end).match(KO_TITLE)?.[0]:s.slice(m.end).match(JA_TITLE)?.[0];return{...m,end:m.end+(t&&t.trim().length&&t.trim()!=='이'?t.length:0)};}),role=a=>{const rest=s.slice(a.end);a.body=BODY[lang].test(rest);a.role??=ROLE[lang].find(([,re])=>re.test(rest))?.[0]??'';a.topic=(lang==='ko'?/^(?:이)?(?:은|는|도|만|께서는)(?=[\s,])/:/^は/).test(rest);return a;};
    out.forEach(role);
    for(const [kind,re] of PRON[lang])for(const m of s.matchAll(re)){const a=role({pron:kind,at:m.index,end:m.index+m[0].length});out.push(Object.assign(a,pick(kind,ctx,a.role==='subject'?null:out.find(x=>x.role==='subject'&&x.at<a.at)?.key)));}
    for(const m of s.matchAll(FIRST[lang])){const mine=/^[내제]$/.test(m[0])&&!/^가/.test(s.slice(m.index+m[0].length));if(m[0]==='제'&&mine&&out.some(a=>a.role==='subject'&&a.at<m.index))continue;out.push(role({key:ctx.me??null,...(ctx.me?{}:{far:'no'}),at:m.index,end:m.index+m[0].length,...(mine?{role:'owner'}:{})}));}
    for(const m of s.matchAll(SECOND[lang]))out.push(role({key:ctx.you??null,...(ctx.you===null?{far:'no'}:{}),at:m.index,end:m.index+m[0].length}));
    return out.sort((a,b)=>a.at-b.at);
}
// 이름을 모르는 주어: 마네킹 · 한 여자 → 남, 소녀 · 선배 → 누구인지 모름, 그 밖의 낱말 → 모르는 이름이거나 사물(thing)
function strangers(s,lang,ctx,known){
    const out=[];
    if(lang==='ko')for(const m of s.matchAll(/(?<![가-힣])((?:(?:다른|옆|어떤|낯선|웬|모르는|지나가던|맞은편) )?[가-힣]+?)(이|가|은|는|의|도|께서)(?=\s|,|$)/g)){
        const stem=m[1],noun=stem.split(' ').at(-1),far=stem!==noun||KO_FAR.test(s.slice(0,m.index));if(noun.length<2&&!far&&!/^(형|왕)$/.test(noun)||m[2]==='가'&&KO_GO.test(noun)||known.some(k=>k.at<m.index+m[0].length&&k.end>m.index))continue;
        const other=far||KO_OTHER.test(noun),any=(KO_ANY.test(noun)||/(?:선배|님|씨|양|군|들)$/.test(noun))&&!(/장$|대리$/.test(noun)&&/(?:^|\s)[가-힣]\s$/.test(s.slice(0,m.index)))/* 김 과장 */;
        if(!other&&!any&&(!/^[이가은는]$/.test(m[2])||KO_THING.test(noun)||KO_ADVERB.test(noun)||/[다고며서에게로면지데만도까]$/.test(noun)||KO_GARMENT_END.test(noun)))continue;
        const host=known.find(k=>k.role==='owner'&&k.key&&m.index-k.end>=0&&m.index-k.end<4);
        out.push({key:null,far:other?'no':any?'any':'named',thing:!other&&!any,kind:KO_GIRL.test(noun)?'girl':KO_BOY.test(noun)?'boy':'',topic:/[은는도]/.test(m[2]),...(host?{not:host.key}:{}),at:m.index,end:m.index+stem.length,role:m[2]==='의'?'owner':'subject',body:false});
    }
    else for(const m of s.matchAll(/((?:他の人|誰か|店員|客|マネキン|人形|通行人|モデル)|[\u30a0-\u30ff]{2,}|[\u4e00-\u9fff]{1,4})([はがの])/g)){
        if(known.some(k=>k.at<m.index+m[0].length&&k.end>m.index))continue;const other=/他の人|誰か|店員|客|マネキン|人形|通行人|モデル/.test(m[1]),any=/^(?:少女|少年|女|男|女性|男性|先輩|後輩|友人|二人)$/.test(m[1]);if(!other&&!any)continue;
        out.push({key:null,far:other?'no':'any',topic:m[2]==='は',at:m.index,end:m.index+m[1].length,role:m[2]==='の'?'owner':'subject',body:false});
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
// '서연의 코트를 받아 들고 자기 재킷을 벗었다': 벗은 것은 재킷만. '코트와 목도리를'은 둘 다
const together=(list,s)=>{let i=list.length-1;for(;i>0;i--){const gap=s.slice(list[i-1].end,list[i].at);if(list[i-1].at!==list[i].at&&(/^[을를이가으로][^,]*$/.test(gap)||/^에/.test(gap)&&!/^에\s(?:\S+\s)?$/.test(gap)))break;}return list.slice(i<0?0:i);};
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
        const clothes=CLOTHES[lang].test(clause)||CLOTHES[lang].test(left)&&!garmentsIn(left,lang).length;let own=garmentsIn(clause,lang).map(x=>({...x,at:x.at+from,end:x.end+from}));if(ko)own=together(own,s);const here=own.length>0;
        const body=f.need==='from'&&/(?:어깨|몸|팔|머리|손목|손가락|발)[^\s]{0,2}(?:에서|아래로)/.test(clause);
        const needs=f.need&&!['*','cause','give','from'].includes(f.need)?list(f.need):null;
        if(!own.length&&carry&&f.kind!=='all'&&!needs)own=carry;
        if(needs){own=own.filter(x=>needs.has(x.c.slot));if(!own.length)continue;}
        if(f.need==='*'&&!own.length&&!clothes)continue;
        if(f.need==='from'&&(!body||!own.length))continue;
        if(f.kind==='off'&&!own.length&&!clothes&&!ctx.garment)continue;
        if(f.kind==='on'&&f.verb==='입'&&/^(?:은|을)/.test(rest)&&!here)continue;
        if(f.kind==='on'&&/^(?:걸|덮|掛|かけ)/.test(f.verb)&&(ko?KO_HUNG:JA_HUNG).test(clause))continue;
        if(ko&&f.kind==='state'&&!own.length&&!clothes&&(/^찢/.test(f.verb)||/(?:눈|눈가|눈물|목소리|얼굴|머리카락|머리칼|입술|뺨|볼|생각|추억|감상|종이)[에을를이가]\s(?:푹\s)?$/.test(clause)||/^[은는]\s(?:눈|얼굴|뺨|머리|거리|수건|손|땅|바닥|입술|목소리)/.test(rest)))continue;
        if(!ko&&f.kind==='state'&&!own.length&&/(?:目|瞳|頬|声|唇)[がはを]$/.test(clause))continue;
        const start=from;from=f.end;if(here)carry=own;
        // 부정 · 계획 · 명령 · 가정 · 회상
        const not=ko?KO_NOT.test(tail)||KO_NOT2.test(tail)||KO_ORDER.test(tail)||KO_BEFORE.test(clause)&&!got(clause.match(/(?:어제|그제|지난\s?\S+|예전|옛날|작년)에?(\s[^,]*)$/)?.[1]??'',ctx):JA_NOT.test(rest)||JA_UNREAL_TAIL.test(rest)||JA_BEFORE.test(clause);
        if(not||ko&&KO_INDIRECT.test(s.slice(f.end-1).split(/[,;]/,1)[0])){prev=null;continue;}
        const adnominal=ko?!KO_TIME.test(rest)&&(/^(?:은|는|N|고 있(?:는|던)|의)\s/.test(tail)||/[은는ㄴ]$/.test(f.verb)&&/^\s/.test(rest))||/^N?\s/.test(tail)&&/[친른쓴맨낀찬푼멘]$/.test(f.verb)&&!KO_TIME.test(rest):/^(?:た|ている|ていた)[\u4e00-\u9fff\u30a0-\u30ff]/.test(rest);
        const before=all.filter(a=>a.at<f.at),shoulder=f.kind==='on'&&before.some(a=>a.body&&a.at>=start);
        const gift=f.need==='give'||shoulder||(ko?/^[^\s,]{0,2}\s?(?:주었|줬|주고|주며|준다|드렸|주자)/.test(rest):/^て(?:やっ|あげ|くれ)/.test(rest)),cause=f.need==='cause';
        const inner=adnominal||ko&&(KO_TIME.test(rest)||/^[^\s,]{0,4}(?:자(?:마자)?|니까?|면|도록)(?=[\s,])/.test(rest)),spot=f.start??own.at(-1)?.at??(clothes?[...left.matchAll(CLOTHES_ALL[lang])].at(-1)?.index:null)??f.at;
        const subject=ko?subjectOf(before,s,f.at,inner):before.filter(a=>a.role==='subject').at(-1)??null,mine=before.filter(a=>a.role==='owner'&&(!a.body||f.kind!=='on')&&a.at>=start-1),owns=a=>a&&(f.need==='from'||f.kind==='on'||(ko?KO_OWNS:JA_OWNS).test(s.slice(a.end,spot)))?a:null,owner=owns(mine.at(-1)),to=before.filter(a=>a.role==='to'||a.body).at(-1)??null,object=before.filter(a=>a.role==='object').at(-1)??null;
        let who=subject,give=null,weak=false;const top=who;
        if(adnominal&&f.kind!=='state'){const next=all.find(a=>a.at>=f.end&&a.at-f.end<14);const noun=rest.match(ko?/^\S*\s(?:있[는던]\s)?([가-힣]+)/:/^\S{0,3}?([\u4e00-\u9fff\u30a0-\u30ff]+)/)?.[1]??'';if(next&&!/^(?:채|상태|모습|차림)/.test(noun))who=next;else if(ko&&KO_WATCH.test(rest))who={far:'no'};else if(ko&&/^\S*\s(?:있[는던]\s)?(?:[가-힣]+\s)?(?:낯선|다른|어떤|웬|모르는|누군가|마네킹|인형|손님|점원|직원|행인|사람들)/.test(rest))who={far:'no'};}
        // '코트를 벗으며 서연이 웃었다': 뒤에 나온 주어
        if(ko&&!who&&!adnominal){const next=all.find(a=>a.role==='subject'&&a.at>=f.end);if(next&&/^(?:으?며|으?면서|고\s|어\s|아\s|은 (?:뒤|후|채|다음)|느라|다가|자마자)/.test(rest)&&!KO_HARD.test(s.slice(f.end,next.at).replace(/^자마자/,'')))who=next;}
        // '강아지에게 옷을 입혔다': 등록된 사람이 아니면 남
        const other=ko&&(gift||cause)&&!to?clause.match(/([가-힣]+)(?:에게|한테|께)\s/):null;
        if(cause)who=other?{far:'no'}:owner??to??object??{key:null,far:'any'};
        else if(gift&&f.kind==='on'){who=other?{far:'no'}:to??object??(owner&&owner!==subject?owner:null)??{key:null,far:'any'};const self=SELF[lang].test(left)||prev?.kind==='off'&&prev.who===subject?.key;give=(owner&&owner!==who?owner.key:self?top?.key??ctx.carry:null)??null;}
        else if(f.kind==='off'||f.kind==='state'||f.kind==='hair'){if(owner&&(!subject||owner.at>subject.at||f.kind!=='off'))who=owner;}
        else if(f.kind==='on'&&!subject&&owner)who=null;
        if(gift&&f.kind==='on'&&!give&&ctx.off&&ctx.off.who===(top?.key??ctx.carry)&&(own.length?own:ctx.garment??[]).some(x=>ctx.off.items.some(y=>matches(x,y))))give=ctx.off.who;
        // '민준이 벗어 준 코트를 걸쳤다': 민준의 코트가 옮겨 갑니다.
        if(ko&&f.kind==='on'&&!give&&here){const from_=s.slice(0,own[0].at).match(/벗어\s?(?:준|건넨|건네준|내민|넘긴)\s(?:\S+\s){0,2}$/),giver=from_&&before.filter(a=>a.role==='subject'&&a.at<from_.index).at(-1);if(giver&&giver!==who)give=giver.key;}
        if(f.kind==='state'&&!owner){const person=before.filter(a=>a.key&&(a.role==='subject'||a.role==='owner')).at(-1);who=person??(subject?.far&&subject.far!=='named'?subject:null);}
        // 주어가 없으면 앞 문장에서 이야기하던 사람
        if(!who){weak=true;who=ctx.carry?{key:ctx.carry}:ctx.alien?{key:null,far:ctx.alien.far}:{key:null};}
        if(who.far==='no'||who.far==='named'&&!ctx.unseen){prev=null;continue;}
        const key=who.key??null,twin=who.role==='subject'?all[all.indexOf(who)-1]:null,keys=[key,...(key&&twin?.role==='with'&&twin.key&&twin.key!==key&&who.at-twin.end<4?[twin.key]:[])];
        const items=f.kind==='all'?own.filter(x=>!x.from):own;
        for(const key of keys)emit({kind:f.kind==='hair'?'hair':f.kind,items:f.kind==='hair'?[{c:HAIR,word:'',raw:f.verb}]:strip(items.length||f.kind==='all'||clothes?items:ctx.garment??[]),clothes:clothes&&!items.length,who:key,...(key?{}:{...(who.far?{far:who.far}:{}),...(who.not?{not:who.not}:{})}),...(give&&give!==key?{give}:{}),weak,still:f.kind==='on'&&(adnominal||/^(?:고\s?있|N?은?\s?(?:채|상태))/.test(tail)||/차림|복장|姿/.test(f.verb))});
        prev={kind:f.kind,who:key};if(f.kind==='off'&&key)ctx.off={who:key,items:strip(items.length?items:ctx.garment??[])};else if(f.kind==='on')ctx.off=null;
    }
    // 동사 없이 입고 있다고 알려 주는 말: 서연의 붉은 드레스 자락이 흔들렸다 · 정장이 잘 어울렸다
    if(!found.length){const g=garmentsIn(s,lang);if(g.length){const owner=all.filter(a=>a.role==='owner'&&a.at<g[0].at&&g[0].at-a.end<16).at(-1),fits=ko&&/어울렸|어울린다|어울려 보/.test(s)?all.find(a=>['to','subject','owner'].includes(a.role)):null,a=fits??owner;
        if(a&&!a.far&&a.key&&!(ko?/예쁘|예뻐|사고|고르|골랐|걸려|걸어|옷장|가게|진열|마네킹|생각|상상|기억|떠올|꿈|말했|물었|바라보|쳐다보|찾|꺼내|접어|개어|빨래|세탁|벗|놓[여인]|들고/:/欲し|買|選|店|思|想像|言っ|見つめ|探|畳/).test(s))emit({kind:'show',items:strip(g),clothes:false,who:a.key,weak:false,still:true});}}
    const g=garmentsIn(s,lang);if(g.length)ctx.garment=strip(g);
    const subs=all.filter(a=>a.role==='subject'&&(!a.thing||KO_HUMAN.test(s))),subject=subs.findLast(a=>a.topic&&!a.thing)??subs.at(-1);follow(ctx,subject);
    for(const a of known)if(a.key)ctx.last.push(a.key);
}

// 다음 문장에서 주어가 없거나 '그녀'일 때 볼 사람
function follow(ctx,who){
    if(!who)return;if(who.key){ctx.carry=ctx.main=who.key;ctx.alien=null;}else if(who.far){ctx.carry=null;ctx.alien={kind:who.kind??who.pron??'',far:who.far};}
}

// ---- 영어 ----
const ADV="(?:[a-z']+ly )?",EN_VERBS=[
['all',/\b(?:chang(?:ed|es|ing)(?= (?:into|clothes|out of|(?:her|his|their|my|your) (?:clothes|outfit)|back into))|got (?:dressed|changed)|gets (?:dressed|changed)|dressed (?:herself|himself|themselves)|transform(?:ed|s|ing)(?= )|slipp?(?:ed|s) into)/gi],
['off',/\b(?:took|takes|taking|taken|pull(?:ed|s|ing)|slipp?(?:ed|s|ing)|shrug(?:ged|s|ging)|peel(?:ed|s|ing)|kick(?:ed|s|ing)|tugg?(?:ed|s|ing)|toss(?:ed|es|ing)|slid|threw|throws)\b(?=(?: [a-z'-]+){0,6}? off\b)|\b(?:shrugg(?:ed|ing)|slipp(?:ed|ing)|slips|shrugs|wriggled|climbed) out of(?! the)|\b(?:let|lets|letting)\b(?=(?: [a-z'-]+){1,4}? (?:fall|drop|slide|slip)\b)|\b(?:unwound|unwinds|unwrapped|unfastened|unclasped)\b|\bremov(?:ed|es|ing)\b|\bunti(?:ed|es)\b|\buntying\b|\bundid\b|\bundoes\b|\bstripp(?:ed|ing)\b|\bstrips\b|\bundress(?:ed|es|ing)\b|\bshed\b|\bdiscard(?:ed|s|ing)\b/gi],
['off',/\b(?:help(?:ed|s|ing) [a-z]+ (?:out of|take off|remove)|(?:slid|fell|slipped|falls|slides) (?:from|off|down|to))\b/gi],
['on',/\b(?:put|puts|putting|pull(?:ed|s|ing)|slipp?(?:ed|s|ing)|threw|throws|shrugg?(?:ed|s|ing)|toss(?:ed|es))\b(?=(?: [a-z'-]+){0,6}? on\b(?! (?:the|a) (?:chair|floor|bed|table|hook|rack|sofa)))|\b(?:shrugg(?:ed|ing)|shrugs) into\b|\b(?:put|puts|hung|threw|settled|placed|pulled|slid|slipped|tied)\b(?= (?:[a-z'-]+ ){1,4}?(?:around|over|about|onto) (?:her|his|my|your|[a-z]+'s) (?!head\b))|\b(?:wears|wore|wearing|donn(?:ed|ing)|dons)\b|\b(?:dressed|clad) in\b|\bwrapp(?:ed|ing)\b|\bwraps\b|\bdrap(?:ed|es|ing)\b|\bbuttoned up\b|\b(?:is|was|stood|sat|appeared|arrived|came|walked|emerged|stepped|returned|reappeared)(?: [a-z]+){0,6} in (?=(?:a|an|her|his|their|(?:[a-z]+ )?(?:pajamas|pyjamas|uniform|sleepwear)) |(?:[a-z]+ )?(?:pajamas|pyjamas|uniform|sleepwear)\b)/gi],
['state',/\b(?:soaked|drenched|wet|damp|torn|tore|ripped|stained|muddy|bloodied|dirtied|unbutton(?:ed|s|ing)|crumpled)\b/gi],
];
const EN_HAIR=/\b(?:tied|ties|tying|pulled|put|pinned|braided|braids|gathered|let|cut|undid|loosened)\b(?: up| back)? (?:her|his|my|your|their|[A-Z][a-z]+'s)(?: [a-z]+){0,2} hair\b/gi;
const EN_NOT=/(?:\b(?:not|never|n't|nearly|almost|would|could|should|might|may|must|will|'ll|if|unless|without|instead of|before|about|of|from|imagin\w+|dream\w+|remember\w*|recall\w*|regret\w*|mind|avoid\w*|refus\w+|considered|suggest\w*|wish\w*|used to|going to|want\w* to|tried to|try to|told \w+ to|asked \w+ to)\b(?: \w+){0,2} )$|(?:\b(?:yesterday|last (?:night|week|year|time)|tomorrow|someday|once|years ago)\b[^,;]*)$/i;
const EN_AFTER=/\b(?:yesterday|last (?:night|week|year)|tomorrow|someday|years ago|in (?:her|his|my) (?:dream|memory|mind))\b/i;
const EN_OTHER=/\b(?:(?:the |a )?(?:mannequin|someone|somebody|stranger|clerk|customer|passerby|statue|doll|model|crowd|people)|(?:another|other) (?:girl|boy|man|woman|person))\b/gi;
const EN_PERSON='(?:wait(?:er|ress)|clerk|doctor|nurse|teacher|professor|(?:old |young |tall |blonde? )?(?:wo)?man|girl|boy|lady|gentleman|friend|brother|sister|mother|father|guard|driver|butler|maid|manager|stranger|customer|guest|student|soldier|knight|king|queen|prince|princess|bartender|barista|captain|officer|assistant|boss|neighbou?r)',EN_WHO=new RegExp(`(?:^|[,;] |\\b(?:and|as|while|when|but) )((?:[Tt]he|[Aa]n?|[Aa]nother|[Oo]ne|[Hh]er|[Hh]is|[Mm]y|[A-Z][a-z]+'s) ${EN_PERSON}|(?:Mr|Mrs|Ms|Dr|Miss|Sir|Lady|Lord|Professor|Captain)\\.? [A-Z][a-z]+|[A-Z][a-z]+(?= [a-z]+(?:ed|s)\\b| (?:took|put|wore|threw|stood|sat|came|went|said|let|got|held|ran|was|had|did|began)\\b))(?![a-z'])`,'g'),EN_NEAR=new RegExp(`(?:(?:^|[,;] |\\b(?:and|as|while|when|but) )((?:[Tt]he|[Aa]n?|[Aa]nother) (?:[a-z]+ )?(?!(?:and|or|but|as|to) )[a-z]+|[A-Z][a-z]+)|\\b((?:the|an?) ${EN_PERSON})) (?:(?:had|has|then|just|also|already|[a-z]+ly) ){0,2}$`);
const EN_START=/^(?:(?:Then|Now|Soon|Finally|Still|Without|After|Before|While|When|As|By|Having|Once|Almost|Just|Instead|Also|She|He|I|You|It|We|They|Her|His|My|Your|Their|Both|And|But|So|Inside|Outside|Again|Rain|Snow|Sunlight|Moonlight|Silence|Music|Laughter|Steam|Light|Darkness|Heat|Warmth|Time|Night|Morning|Evening|Dust|Smoke|Wind|Water|Tears|Thunder|Lightning|Nothing|Something|Everything|Everyone|This|That|What|Who|There|Here)$|(?:\w+ly|\w+ing)$|(?:the|an?) (?:\w+ )?(?:moment|second|minute|time|night|day|way|door|room|light|lights|air|wind|rain|heat|sun|skin|shoulders?|floor|edge|weight|fabric|silence)$)/i,EN_GIRL=/^(?:woman|girl|lady|waitress|sister|mother|queen|princess|maid)$/,EN_BOY=/^(?:man|boy|gentleman|waiter|brother|father|king|prince|butler)$/;
const EN_ITEM=ITEMS.map(x=>({c:x,re:new RegExp(`(?<![A-Za-z])(?:${x.enSrc})(?![A-Za-z])`,'gi')}));
const enItems=part=>{const out=[];for(const {c,re} of EN_ITEM)for(const m of part.matchAll(re)){if(/\b(?:over|under|beneath|above|around|against) (?:[a-z']+ ){0,3}$/i.test(part.slice(0,m.index)))continue;if(/^ties?$/i.test(m[0])&&/^ (?:her|his|up|back)/.test(part.slice(m.index+m[0].length)))continue;out.push({c,word:SPECIFIC.has(c.slot)?wordOf(m[0]):'',raw:m[0],at:m.index,end:m.index+m[0].length});}return out.filter((x,i,l)=>!l.some((y,k)=>k!==i&&y.at<=x.at&&y.end>=x.end&&(y.end-y.at>x.end-x.at)));};
function readRight(s,ctx,emit){
    const named=mentions(s,ctx.people),acts=[...named.map(m=>({...m,owner:/^(?:'s|’s|s')/.test(s.slice(m.end))}))];
    for(const m of s.matchAll(/\b(she|he|her|his|him|I|my|me|you|your|they|their)\b/gi)){const w=m[1].toLowerCase(),girl=/^(?:she|her)$/.test(w),boy=/^(?:he|his|him)$/.test(w);acts.push({pron:girl?'girl':boy?'boy':'',word:w,owner:/^(?:his|my|your|their)$/.test(w)||w==='her'&&/^ [a-z-]/.test(s.slice(m.index+3)),object:/^(?:him|me)$/.test(w),key:/^(?:i|my|me)$/.test(w)?ctx.me??null:/^you/.test(w)?ctx.you??null:undefined,at:m.index,end:m.index+m[0].length});}
    for(const m of s.matchAll(EN_OTHER))acts.push({key:null,far:'no',at:m.index,end:m.index+m[0].length,owner:/^'s/.test(s.slice(m.index+m[0].length))});
    for(const a of acts)if(a.key===undefined){if(a.pron){const own=pick(a.pron,ctx);Object.assign(a,{got:own.key,far:own.far});}else a.got=null;}
    const settle=(a,subject)=>{if(!a)return null;if(a.key!==undefined)return a.key;if(subject&&a!==subject){const sk=settle(subject);if(sk&&ctx.people.find(p=>p.key===sk)?.kind===a.pron)return sk;if(sk&&!ctx.people.find(p=>p.key===sk)?.kind)return sk;}return a.got;};
    const found=[];for(const [kind,re] of EN_VERBS)for(const m of s.matchAll(re))if(!found.some(f=>f.at<m.index+m[0].length&&f.end>m.index))found.push({kind,at:m.index,end:m.index+m[0].length,verb:m[0].toLowerCase()});
    // I take off · you put on (현재형 일인칭 · 이인칭)
    for(const m of s.matchAll(/\b(?:I|you)\b (?:[a-z]+ly )?(take|pull|slip|remove|strip|put|wear|change|throw)\b/gi)){const at=m.index+m[0].length-m[1].length,w=m[1].toLowerCase(),after=s.slice(at);const kind=w==='change'?'all':/^(?:remove|strip)$/.test(w)||/^\w+(?: [a-z'-]+){0,6}? off\b/i.test(after)?'off':w==='wear'||/^\w+(?: [a-z'-]+){0,6}? on\b/i.test(after)?'on':'';if(kind)found.push({kind,at,end:at+w.length,verb:w});}
    for(const m of s.matchAll(EN_HAIR))found.push({kind:'hair',at:m.index,end:m.index+m[0].length,verb:m[0]});
    found.sort((a,b)=>a.at-b.at);let carry=null,prevOff=null;
    // 등록 안 된 주어: 문장 첫머리의 'The waiter · Jiwoo · Mr. Park', 또는 옷 동사 바로 앞의 사람
    const free=(at,end)=>!acts.some(a=>a.at<end&&a.end>at),stranger=(m,at)=>{const word=m.trim(),noun=word.split(' ').at(-1).toLowerCase();if(!free(at,at+word.length)||enItems(word).length||EN_START.test(word))return;const any=/^(?:the|her|his|my) (?:\w+ )?(?:woman|man|girl|boy|lady|gentleman|professor|teacher|doctor|nurse|maid|butler|knight|prince|princess|king|queen)$/i.test(word);acts.push({key:null,far:any?'any':/^[A-Z]/.test(word)&&!/^(?:The|A|An|Another|Some|One|Her|His|My)\b/.test(word)?'named':'no',kind:EN_GIRL.test(noun)?'girl':EN_BOY.test(noun)?'boy':'',at,end:at+word.length});};
    for(const m of s.matchAll(EN_WHO))stranger(m[1],m.index+m[0].length-m[1].length);
    for(const f of found){const m=s.slice(0,f.at).match(EN_NEAR);if(!m)continue;const word=m[1]??m[2],at=m.index+m[0].indexOf(word);stranger(word,at);if(m[2]){const own=acts.find(a=>a.at===at&&a.far);if(own)own.far='no';}}
    acts.sort((a,b)=>a.at-b.at);
    for(const [i,f] of found.entries()){
        if(EN_NOT.test(s.slice(0,f.at))||EN_AFTER.test(s.slice(f.end)))continue;
        const stop=s.slice(f.end).search(/[;,]|\b(?:and then|then|while|before|as|but|when)\b/),next=found[i+1]?.at??s.length,end=Math.min(stop<0?s.length:f.end+stop,next),after=s.slice(f.end,end);let own=enItems(after);const clothes=CLOTHES.en.test(after)||/^(?:stripp|strips|undress)/.test(f.verb);
        const passive=f.kind==='off'&&/\b(?:was|were|is|are|been|being) $/.test(s.slice(0,f.at));if(f.kind==='state'||passive||/^(?:slid|fell|slipped|falls|slides)/.test(f.verb)){const back=enItems(s.slice(Math.max(0,f.at-50),f.at));if(back.length)own=back;}
        if(f.kind==='state'&&!own.length&&/\b(?:eyes?|cheeks?|lips?|face|hair|lashes|voice|hands?|street|ground|grass|floor|letters?|papers?|pages?|envelope)\b/i.test(s.slice(Math.max(0,f.at-30),f.end+30)))continue;
        if(!own.length&&/\b(?:it|them)\b/.test(after)){const last=enItems(s.slice(0,f.at)).sort((a,b)=>a.at-b.at).at(-1);own=last?[last]:carry??ctx.garment??[];}
        if(f.kind!=='hair'&&f.kind!=='all'&&f.kind!=='state'&&!own.length&&!clothes)continue;
        const before=acts.filter(a=>a.at<f.at),subject=before.filter(a=>!a.owner&&!a.object).at(-1)??null,inside=acts.filter(a=>a.at>=f.end-(f.kind==='hair'?f.verb.length:0)&&a.at<end),owner=inside.find(a=>a.owner&&own.some(x=>f.end+(x.at??0)>a.at))??(f.kind==='hair'?inside[0]:null)??(f.kind==='state'||passive||/^(?:slid|fell|slipped)/.test(f.verb)?acts.filter(a=>a.owner&&Math.abs(a.at-f.at)<60).at(-1):null),target=s.slice(f.end,end).match(/\b(?:over|around|on|onto|about) ([^,;.]+)/);
        let who=subject,give=null;
        if(f.kind==='on'&&/^(?:put|pull|slip|threw|throw|toss|wrap|drap)/.test(f.verb)&&target){const at=f.end+target.index,to=inside.filter(a=>a.at>at).find(a=>!(a===owner&&a.at<at));if(to){const key=settle(to,subject),sk=settle(subject);if(key&&key!==sk||to.pron&&ctx.people.find(p=>p.key===sk)?.kind&&to.pron!==ctx.people.find(p=>p.key===sk)?.kind){who=to;give=owner&&owner.at<at?settle(owner,subject):prevOff===sk?sk:null;}}}
        else if(f.kind==='off'||f.kind==='state'||f.kind==='hair')who=(/^help/.test(f.verb)?null:owner)??(/^help/.test(f.verb)?acts.find(a=>a.at>=f.at&&a.at<end&&!a.owner)??{key:null}:subject);
        // 'Mr. Park took off his jacket': his는 그 사람
        if(who&&who!==subject&&who.key===undefined&&subject?.far&&subject.key===null)who=subject;
        const key=who?who===subject?settle(who):settle(who,subject):ctx.carry,weak=!who,far=key?null:who?who.far:ctx.alien?.far;
        if(far==='no'||far==='named'&&!ctx.unseen)continue;
        if(f.kind==='state'&&!own.length&&!/\b(?:to the (?:skin|bone)|through)\b/.test(after)&&!who)continue;
        emit({kind:f.kind,items:f.kind==='hair'?[{c:HAIR,word:'',raw:f.verb}]:strip(own),clothes:clothes&&!own.length,who:key??null,...(far?{far}:{}),...(give&&give!==key?{give}:{}),weak,still:f.kind==='on'&&/^(?:wear|wore|dressed|clad|is|was|stood|sat|appeared|arrived|came|walked|emerged|stepped|returned|reappeared)/.test(f.verb)});if(own.length)carry=own;prevOff=f.kind==='off'?key:prevOff;
    }
    if(!found.length){const g=enItems(s);if(g.length){const owner=acts.filter(a=>a.owner&&a.at<g[0].at&&g[0].at-a.end<20).at(-1);if(owner&&!owner.far&&settle(owner,acts.find(a=>!a.owner))&&!/\b(?:bought|buy|store|shop|closet|wardrobe|hung|hanging|looked at|stared at|thought|imagin|dream|remember|said|folded|laundry|held|holding|reached for|pretty)\b/i.test(s))emit({kind:'show',items:strip(g),clothes:false,who:settle(owner,acts.find(a=>!a.owner)),weak:false,still:true});}}
    const g=enItems(s);if(g.length)ctx.garment=strip(g);
    const subject=acts.filter(a=>!a.owner&&!a.object).at(0);if(subject){const key=settle(subject);if(key||subject.far)follow(ctx,{...subject,key});}
    for(const a of named)ctx.last.push(a.key);
}

// '3년 전에 산 코트'처럼 옛일이 옷을 꾸미는 말
const got=(part,ctx)=>!!part&&KO_GOT.test(open(ctx.people.reduce((t,p)=>p.re?t.replace(p.re,m=>'#'.repeat(m.length)):t,part).replace(/#+은/g,'#')));
// 문장이 지금 일이 아닌지: 습관 · 오래전 · 사진이나 꿈속. '그때 · 그날 저녁'은 앞 문장이 회상일 때만.
function notNow(s,lang,ctx){
    if(lang==='en')return EN_PAST.test(s)||EN_RECALL.test(s)&&/\bhad\b|ing\b/.test(s);if(lang==='ja')return JA_PAST.test(s);
    const ago=s.match(KO_AGO),back=ctx.recall&&/^(?:그때|그날|당시)/.test(s)||/그때\s그/.test(s)||/^그때[^,]*(?:입|걸치|쓰|신|두르)(?:고|은 채) 있었/.test(s);
    ctx.recall=KO_RECALL.test(s)||back;
    return back||KO_HABIT.test(s)||KO_FRAME.test(s)&&!/깨어|깼|눈을 떴/.test(s)||!!ago&&!got(ago[1],ctx);
}
// 본문 한 덩이에서 옷에 일어난 일을 차례로.
// me: 이 글에서 '나'인 사람, you: '너'인 사람, unseen: 본문에 이름이 한 번도 안 나온 인물이 있음(본문은 카엘, 등록은 Kael)
// ctx를 주면 앞 문단에서 이야기하던 사람 · 옷을 이어서 봅니다.
export function readEvents(value,{proofs,people,me=null,you=null,carry=null,last=[],unseen=false,ctx={people,me,you,carry,main:carry,last,unseen,garment:null,alien:null,off:null,recall:false}}={}){
    const out=[];
    // 줄표로 시작하는 줄은 대사(지문답게 '다.'로 끝나는 줄은 빼고)
    for(const s of sentences(narration(value).replace(/^\s*[-–—]\s?(?![^\n]*다[.!…]*\s*$)[^\n]*$/gm,m=>/[가-힣]/.test(m)?'':m))){
        const lang=langOf(s);if(s.length>1200)continue;
        const proof=proofs&&{s,quoteKey:loose(s),lang,ctx:{people:ctx.people,me:ctx.me,you:ctx.you,carry:ctx.carry,main:ctx.main,last:ctx.last.slice(-6),alien:ctx.alien,unseen:ctx.unseen},events:[]};
        if(!lang){if(proof)proofs.push(proof);continue;}
        const past=notNow(s,lang,ctx),emit=past?()=>{}:e=>{out.push({...e,src:s});if(proof)proof.events.push(e);};
        if(proof&&!past)proofs.push(proof);
        if(lang==='en')readRight(s,ctx,emit);else readLeft(s,lang,ctx,emit);
    }
    return out;
}
// 뒤에 반대 일이 있으면 앞의 것은 지나간 일: 걸쳤다 … 벗었다
export const standing=events=>events.filter((e,i)=>!['on','off'].includes(e.kind)||!events.some((x,k)=>k>i&&['on','off'].includes(x.kind)&&x.kind!==e.kind&&(x.who===e.who||!x.who&&!x.far&&x.give!==e.who||!e.who)&&e.items.some(a=>x.items.some(b=>matches(a,b)))));
export const inStory=(quote,story)=>{const q=loose(quote);return q.length>=3&&loose(story).includes(q);};
export const unknownTongue=value=>!langOf(text(value));
export const unseenIn=(value,people)=>people.some(p=>p.re&&String(value).search(p.re)<0);

// ---- 지금 옷 정하기 ----
const loose=value=>text(value).toLowerCase().replace(/[\s"'“”‘’「」『』`.,!?…:;()\-—–]+/g,'');
// 통옷은 자리만 같다고 같은 옷이 아님(교복 ≠ 드레스): 본문 낱말, 태그 낱말, AI가 옷을 안 적었을 때 쓸 기본 태그
const PAIR=[[/교복|制服|セーラー服|uniform/i,/uniform|serafuku|gakuran|sailor|school/,'school uniform'],[/드레스|ドレス|(?<!\w)dress|(?<!night ?)gown/i,/dress|gown/,'dress'],[/원피스|ワンピース|sundress/i,/dress/,'dress'],[/잠옷|파자마|パジャマ|寝間着|pajamas|pyjamas|night ?gown/i,/pajamas|pyjamas|nightgown|nightwear|sleepwear|loungewear/,'pajamas'],[/가운|ガウン|robe/i,/robe|gown/,'bathrobe'],[/정장|양복|スーツ|(?<!\w)suit/i,/suit|tuxedo/,'suit'],[/수영복|비키니|水着|ビキニ|swimsuit|bikini/i,/swim|bikini/,'swimsuit'],[/한복|hanbok/i,/hanbok/,'hanbok'],[/기모노|着物|kimono/i,/kimono/,'kimono'],[/유카타|浴衣|yukata/i,/yukata/,'yukata'],[/갑옷|鎧|armou?r/i,/armou?r/,'armor']];
const pairOf=g=>g.c?.slot==='one'?PAIR.find(([a])=>a.test(g.raw??'')):null;
const matches=(x,g)=>!!x.c&&x.c===g.c&&(!x.word||!g.word||x.word===g.word)&&(!x.key||(pairOf(g)?.[1].test(x.key)??true))||!!x.c&&/겉옷|上着/.test(g.raw??'')&&['mid','over'].includes(x.c.slot);
// 이야기는 잠옷인데 드레스라고 적은 것처럼 서로 어긋남
const clashes=(e,tags)=>e.items.some(pairOf)&&tags.some(x=>x.c?.slot==='one')&&!tags.some(x=>e.items.some(g=>matches(x,g)));
const covers=(events,x)=>events.some(e=>e.clothes&&x.c?.slot!=='hair'||e.items.some(g=>matches(x,g))||!x.c&&e.items.length===0);
const sameTag=(a,b)=>a.key===b.key,BASE=['top','bottom','one'];
const clash=(a,b)=>a.c&&b.c&&(a.c===b.c&&!['jewel','carry','under'].includes(a.c.slot)&&!(a.word&&b.word&&a.word!==b.word&&a.c.slot==='tie')||a.c.slot==='one'&&['top','bottom'].includes(b.c.slot)||b.c.slot==='one'&&['top','bottom'].includes(a.c.slot));
const put=(worn,x,layer=false)=>[...worn.filter(y=>!sameTag(x,y)&&(layer||!clash(x,y))),x];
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
// 'change'는 옷 이름을 번역하는 실마리입니다. 동사만 알아도 처음 보는 옷을 받을 수 있게,
// 인용한 부분이 아니라 그 부분이 속한 지문 전체에서 거절할 근거를 확인합니다.
// 이미 주어와 옷을 알아낸 문장에서는 다른 사람·다른 물건으로 바꿔 쓸 수 없습니다.
function denied(s,lang){
    if(/[?？]\s*$/.test(s))return true;
    if(lang==='ko'){
        if(KO_INDIRECT.test(s)||/(?:마네킹|진열|옷걸이|쇼윈도|회상|상상|떠올|기억|계획|예정|고민|망설|입어 볼|고 싶|려고|기로 했|지\s*(?:는\s*)?(?:않|못|말)|아니었|아닌|(?:^|\s)(?:안|못)\s|(?:라|다)고 (?:했|말|명|물)|(?:으|하|되|라|려)면\s|기 전|할까|었다면|었다고|였던|었던|입을|입던|벗을)/.test(s))return true;
        for(const [,re] of KO_VERBS)for(const m of s.matchAll(re)){
            const tail=open(s.slice(m.index+m[0].length-1)).slice(1);
            if(KO_NOT.test(tail)||KO_NOT2.test(tail)||KO_ORDER.test(tail)||/^(?:은|는|N)/.test(tail)&&KO_WATCH.test(s.slice(m.index+m[0].length)))return true;
        }
    }else if(lang==='en')return EN_AFTER.test(s)||/\b(?:not|never|would|could|should|will|if|unless|mannequin|display|wish\w*|plan\w*|imagin\w*|remember\w*|recalled|dream\w*|wanted|considered|asked|told)\b|n't\b/i.test(s);
    else if(lang==='ja')return JA_BEFORE.test(s)||/マネキン|想像|思い出|つもり|予定|なかった|ない|たい|たら|ようと|て(?:ほし|欲し|ください)|はめ[ずぬろ]/.test(s);
    return false;
}
function sameWearer(row,key){
    const {s,lang,ctx}=row;
    const known=lang==='ko'||lang==='ja'?actors(s,lang,ctx):mentions(s,ctx.people);
    if(known.some(a=>a.key&&a.key!==key||a.far==='no'))return false;
    if(lang==='ko'||lang==='ja'){
        const others=strangers(s,lang,ctx,known);
        if(others.some(a=>a.far==='no'||!known.length&&a.far==='named'&&!ctx.unseen))return false;
    }
    return true;
}
function supportedChange(ch,row,key,items){
    const {s,lang,events}=row;
    if(denied(s,lang))return false;
    const kind=ch.kind;
    if(events.length){
        const related=events.filter(e=>!e.who||e.who===key);
        if(!related.length||!sameWearer(row,key)&&!related.some(e=>e.who===key))return false;
        const available=related.filter(e=>e.kind==='all'||(kind==='remove'?e.kind==='off':kind==='state'?e.kind==='state':['on','show','hair'].includes(e.kind)));
        if(!available.length)return false;
        // 정장을 'suit' 대신 재킷·바지로 풀어 쓴 경우도 포함합니다.
        return available.some(e=>!clashes(e,items)&&(!e.items.length||items.every(x=>!x.c||e.items.some(g=>matches(x,g)||
            /정장|양복|교복|제복|スーツ|制服|suit|uniform/i.test(g.raw)&&['top','bottom','mid','tie'].includes(x.c.slot)))));
    }
    if(!sameWearer(row,key))return false;
    if(lang==='ja'&&JA_UNREAL.test(s))return false;
    // 대사·무관한 문장(“웃었다”)을 근거로 제출해도 새 옷이 되지 않습니다.
    if(!lang)return true;
    const pieces=lang==='en'?enItems(s):garmentsIn(s,lang);
    if(pieces.length&&items.some(x=>x.c&&!pieces.some(g=>matches(x,g))))return false;
    if(kind==='remove')return /벗[었어고겨]|풀[었어]|빼냈|벗어던|벗겨|脱い|外し|\b(?:removed|took off|shed)\b/i.test(s);
    if(kind==='state')return /젖|찢|축축|흠뻑|濡れ|破れ|\b(?:wet|soaked|torn)\b/i.test(s);
    // 드문 옷·동사는 사전에 양쪽이 모두 있을 필요가 없습니다. 진열·소지·바라보기 등은 입은 것이 아닙니다.
    if(/(?:벽|의자|옷장|옷걸이|바닥|진열대|탁자)(?:에|에서|\s)|구매|샀다|쓰다듬|매만|만졌|쥐었|걸려|갖고|찾았|필요|바라|구경|쳐다|골랐|손에 (?:들|든)|사고 싶|읽었|준비|세탁|고르|내려놓|개어|벗었|벗어|벗고|脱い|飾っ|買っ|購入|手に持|見つめ|眺め|手に取|選ん|探し|売り場|陳列|\b(?:bought|held|saw|took off|removed|looking at)\b/i.test(s))return false;
    // 인용한 지문에 같은 옷이 있고 모순이 없으면, 낯선 착용 표현이어도 받습니다.
    if(pieces.length&&items.every(x=>pieces.some(g=>matches(x,g))))return true;
    return /차림|복장|뒤집어[쓰썼]|입었|입고|착용|걸쳤|걸치고|둘렀|두른|끼웠|꼈다|장착|변신|환복|갈아입|身に[付つ]け|姿で|着た|着替え|\b(?:clad|wore|wearing|dressed|donned|put on|changed into)\b/i.test(s);
}
export function confirmsChange(ch,rows,key){
    const q=loose(ch.quote),items=outfitItems(ch.tags);
    if(q.length<3||!items.length)return false;
    const hits=rows.filter(row=>row.quoteKey.includes(q));
    return hits.length===1&&supportedChange(ch,hits[0],key,items);
}
// 첫 등장 때도 AI가 장갑·신발 같은 부속품만 적으면 등록된 기본 옷을 바탕으로 삼습니다.
export function onlyAccessories(ask){
    const items=outfitItems(ask.outfit||ask.change.map(x=>x.tags).join(', '));
    return items.length>0&&items.every(x=>x.c&&['hands','shoes','head','scarf','tie','jewel','eyes','carry','waist','face'].includes(x.c.slot));
}
const COVER=/^(?:completely |fully )?(?:nude|naked)$|^(?:topless|bottomless|shirtless)$/i;
// prev: 앞 장면의 옷, null이면 아직 정해지지 않음. ask: {outfit, change}. events: 이 사람에게 일어났을 수 있는 일(readEvents 가운데 who가 이 사람이거나 모르는 것)
// confirm(change): 이번 칸까지의 지문에서 이 사람의 근거를 확인합니다.
export function decideOutfit(prev,ask,events,{confirm=()=>false}={}){
    const outfit=tagText(ask.outfit).trim(),changes=ask.change??[];
    if(prev===null||prev===undefined)return{outfit:outfit||null,by:'first'};
    const start=outfitItems(prev);let worn=start;
    // 누구인지 모르는 사람에게 일어난 일은, AI가 이 사람이라고 그 문장을 짚었거나 새 옷이 꼭 맞을 때만 봅니다.
    const said=changes.map(c=>loose(c.quote)).filter(q=>q.length>2),goal=outfitItems(outfit),fresh=goal.filter(x=>!start.some(y=>sameTag(x,y)));
    events=events.filter(e=>!e.far||said.some(q=>{const t=loose(e.src);return t.includes(q)||q.includes(t);})||e.kind!=='off'&&e.items.some(g=>fresh.some(x=>matches(x,g))));
    // '갈아입었다'면 AI가 어떻게 적었든(add · remove) 옷 전체가 바뀝니다. 앞 옷을 그대로 적은 것은 새 옷이 아닙니다.
    // '장갑만 갈아입었다'처럼 한 부위만 바꾸면 교복이나 원피스를 벗기지 않습니다.
    const partial=e=>e.items.length&&e.items.every(g=>g.c.slot!=='one')&&
        !(e.items.some(g=>g.c.slot==='top')&&[...e.items,...goal].some(g=>g.c?.slot==='bottom'));
    events=events.map(e=>e.kind==='all'&&partial(e)?{...e,kind:'on'}:e);
    const adds=changes.filter(c=>c.kind==='replace'||c.kind==='add').flatMap(c=>outfitItems(c.tags)),told=(e,tags)=>tags.some(x=>e.items.some(g=>matches(x,g))),turned=events.filter(e=>e.kind==='all');
    if(turned.length){const e=turned.at(-1),isNew=tags=>tags.length&&!clashes(e,tags)&&(tags.some(x=>!start.some(y=>sameTag(x,y)))||told(e,tags));
        if(isNew(goal))return{outfit,by:'all',use:new Set(turned)};
        const has=slot=>adds.some(x=>x.c?.slot===slot);if(isNew(adds)&&(has('one')||has('top')&&has('bottom')||adds.some(x=>!x.c)))return{outfit:say(adds.filter((x,i)=>adds.findIndex(y=>sameTag(x,y))===i)),by:'all',use:new Set(turned)};
        // 셔츠로만 갈아입음: 그 자리만
        events=events.map(x=>x.kind!=='all'?x:!x.items.length||clashes(x,adds)?null:{...x,kind:'on'}).filter(Boolean);
    }
    const of=(...kinds)=>events.filter(e=>kinds.includes(e.kind)),want=outfitItems(outfit),use=new Set(),mark=list=>list.forEach(e=>use.add(e));
    const bySource=(list,quote)=>{const q=loose(quote);if(q.length<3)return list;const own=list.filter(e=>{const s=loose(e.src);return s.includes(q)||q.includes(s);});return own.length?own:list;};
    const whole=()=>{const on=of('on','show').filter(e=>e.items.some(g=>g.c.slot==='one'&&!worn.some(x=>x.c?.slot==='one'&&!g.word&&wordless(x,g))&&want.some(x=>matches(x,g))));return on;};
    const wordless=(x,g)=>g.raw&&(x.c===g.c)&&!!pairOf(g)?.[1].test(x.key);
    let touched=false;
    for(const ch of changes){
        const items=outfitItems(ch.tags),given=confirm(ch);
        const wholeChange=items.some(x=>x.c?.slot==='one'||!x.c)||items.some(x=>['mid','top'].includes(x.c.slot))&&items.some(x=>x.c.slot==='bottom');
        if(ch.kind==='replace'&&wholeChange){
            const on=of('on','show').filter(e=>items.concat(want).some(x=>x.c?.slot==='one'&&e.items.some(g=>matches(x,g))));
            if(given||on.length){
                mark(on);
                worn=want.length&&(!given||items.every(x=>want.some(y=>sameTag(x,y))))?want:items;
                touched=true;continue;
            }
        }
        if(ch.kind==='remove')for(const x of items)if(given||covers(bySource(of('off'),ch.quote),x)||x.c?.slot==='hair'&&of('hair').length){worn=drop(worn,x);touched=true;}
        if(ch.kind==='add'||ch.kind==='replace')for(const x of items)if(given||covers(of('on','show'),x)||x.c?.slot==='hair'&&of('hair').length){worn=put(worn,x,ch.kind==='add'&&x.c?.slot==='over'&&/raincoat|poncho/.test(x.key));touched=true;}
        if(ch.kind==='state')for(const x of items)if(given||of('state').some(e=>!e.items.length||e.items.some(g=>matches(x,g)))){worn=soak(worn,x);touched=true;}
    }
    if(!want.length)return finish();
    // 옷을 통째로 적음: 본문이 말하는 만큼만 받습니다.
    const full=whole();if(full.length&&!touched){mark(full);return{outfit,by:'all',use};}
    const offs=of('off'),bare=offs.some(e=>e.clothes);
    if(bare&&!touched&&(want.some(x=>COVER.test(x.key)||x.c?.slot==='under')||of('on').some(e=>want.some(x=>x.c&&e.items.some(g=>matches(x,g)))))){mark(offs);return{outfit,by:'undress',use};}
    for(const y of worn)if(!want.some(x=>sameTag(x,y))&&covers(offs,y)){worn=worn.filter(z=>z!==y);mark(offs.filter(e=>e.clothes));}
    for(const x of want){
        const base=worn.find(y=>sameTag(x,y));if(base){if(x.state&&x.state!==base.state&&(of('state').some(e=>!e.items.length||e.items.some(g=>matches(x,g)))))worn=soak(worn,x);continue;}
        if(x.state&&of('state').some(e=>!e.items.length||e.items.some(g=>matches(x,g)))&&worn.some(y=>y.c&&y.c===x.c)){worn=soak(worn,x);continue;}
        if(x.c?.slot==='hair'&&of('hair').length||x.c&&covers(of('on','show'),x)){if(!worn.some(y=>y.c===x.c&&!y.word&&!x.word&&of('on').every(e=>e.still)))worn=put(worn,x);continue;}
        // 아직 안 정해진 속옷차림 자리: 코트를 벗은 뒤의 셔츠처럼 비어 있는 상의 · 하의는 채웁니다.
        const body=worn.filter(y=>!y.c||BASE.includes(y.c.slot));
        if(x.c&&BASE.includes(x.c.slot)&&!body.some(y=>!y.c||y.c.slot==='one'||y.c.slot===x.c.slot||x.c.slot==='one'))worn=[...worn,x];
    }
    return finish();
    function finish(){const now=say(worn);return{outfit:now===say(start)?tagText(prev).trim():now,by:touched?'change':'text',use};}
}
const OUTER=new Set(['mid','over','shoes','head','scarf','hands','tie']);
// 글이 분명히 말한 것은 AI가 빠뜨려도 적용합니다: 벗은 옷을 빼고, 남에게 걸쳐 준 옷은 옮기고, 다시 입으면 되돌립니다.
// state: {이름:{outfit, spare:[벗어 둔 옷], bare:[외형에서 뺄 것]}}. fallback(이름): 등록된 복장. 바뀐 이름을 돌려줍니다.
export function applyEvents(state,events,fallback=()=>''){
    const touched=new Set(),get=name=>outfitItems(state[name]?.outfit??fallback(name)),save=(name,worn,spare)=>{state[name]={...state[name],outfit:say(worn),...(spare?.length?{spare:spare.slice(-4)}:{})};if(!spare?.length)delete state[name].spare;touched.add(name);};
    for(const e of events){
        // '옷을 벗었다': 무엇이 남는지는 몰라도 겉에 걸친 것은 벗었습니다.
        if(e.who&&e.kind==='off'&&e.clothes){const worn=get(e.who),gone=worn.filter(x=>OUTER.has(x.c?.slot));if(gone.length)save(e.who,worn.filter(x=>!gone.includes(x)),[...(state[e.who]?.spare??[]),...gone.map(x=>x.tag)]);}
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

// '잠옷으로 갈아입었다'인데 AI가 옷을 안 적었을 때: 등록된 옷 가운데 맞는 것, 없으면 기본 낱말(pajamas)
export function plainOutfit(e,saved=[]){
    if(!e.items.length||!e.items.every(pairOf))return'';
    const fit=outfit=>outfitItems(outfit).some(x=>e.items.some(g=>matches(x,g)));return saved.find(x=>x&&fit(x))??[...new Set(e.items.map(g=>pairOf(g)[2]))].join(', ');
}
export const wearsIt=(outfit,e)=>outfitItems(outfit).some(x=>e.items.some(g=>matches(x,g)));
// 글에는 나왔지만 아직 그림에 못 쓴 일을 짧게 저장했다가 다음 그림에서 다시 봅니다.
export const packEvent=e=>({k:e.kind,i:e.items.map(g=>[g.c.slot,g.raw]),...(e.clothes?{c:1}:{}),...(e.still?{t:1}:{}),s:e.src.slice(0,120)});
export function unpackEvent(d,who){
    if(!d||!['all','on','off'].includes(d.k))return null;
    return{kind:d.k,items:(Array.isArray(d.i)?d.i:[]).filter(Array.isArray).map(([slot,raw])=>({c:ITEMS.find(x=>x.slot===slot),word:SPECIFIC.has(slot)?wordOf(String(raw)):'',raw:String(raw)})).filter(x=>x.c),clothes:!!d.c,who,weak:false,still:!!d.t,src:String(d.s??'')};
}
