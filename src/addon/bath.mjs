// 씬북+ · 씻는 장면 (이어 그리기)
// 이어 그리기는 본문에 근거가 없는 새 옷을 받지 않습니다. 그런데 글은 보통 '샤워를 하고 있었다'라고만 하고 '옷을 벗었다'는 안 적어서,
// 외출복을 입은 채 씻는 그림이 나왔습니다. 그래서 본문에 씻는 말이 있으면 AI가 적은 씻을 때 차림과, 씻은 뒤의 새 옷을 받습니다.
// 낱말만 보고 옷을 벗기지는 않습니다(딸기 씻기 · 남을 기다리기 같은 글이 많음). 누가 어떤 차림인지는 AI가 적은 것을 따르고, 본문은 확인만 합니다.
// AI가 그 사람의 동작을 '목욕 중'으로 적고도 입던 옷을 그대로 두었을 때만 수건으로 바꿉니다.
// 씻기 전의 옷은 worn[이름].bath에 적어 두고, 다시 옷을 입으면 지웁니다.
import { narration } from './outfit-proof.mjs';
import { splitTags } from '../prompt-order.mjs';

const BATH=new RegExp([
    // 한국어
    '샤워(?:를|을)?\\s?(?:\\S+\\s)?(?:하(?=[고며는던면였])|한(?=다)|했|중|즐[기겼긴]|시작)','샤워기','목욕(?:을)?\\s?(?:하(?=[고며는던면였])|한(?=다)|했|중|즐[기겼긴]|시작)','(?:반신욕|거품\\s?목욕|입욕|온천욕)','(?:욕조|온천(?!\\s?(?:마을|거리|여행|지))|온탕|열탕|목욕물|탕(?=\\s?(?:안|속|에)))\\s?(?:안|속|물)?(?:에|에서)','(?:욕실|샤워실|욕조)에서\\s(?:\\S+\\s){0,2}?머리를\\s?감',
    '(?<![가-힣])(?<!(?:을|를|부터|까지|도|만)\\s(?:\\S+\\s){0,2})씻(?:고\\s?있|었|는다|는\\s중|으며|으면서|기\\s시작)','(?<![가-힣])(?:몸|온몸|몸의\\s땀|땀)을\\s(?:\\S+\\s){0,2}씻',
    // 일본어
    '(?<!の)シャワー(?:を|で)[^、。]{0,8}(?:浴び|流し|流す|洗)','シャワー(?:中|の下)','入浴(?:し|中)|半身浴|湯(?:浴|あ)み','(?:お?風呂|露天風呂|湯船|浴槽|温泉|お湯|(?<![一-鿿])湯|バスタブ)(?:に|の中[にで])[^、。]{0,12}(?:入っ|入り|入る|浸か|つか|沈|身を|い[たる])','(?:お?風呂|湯船|湯船の中|浴槽|温泉)で','(?<!の)(?:体|身体|からだ|全身)を[^、。]{0,8}洗','(?:浴室|風呂場|お?風呂|シャワー)で[^、。]{0,6}(?:髪|頭)を[^、。]{0,4}洗',
    // 영어
    '\\b(?:tak(?:ing|es?)|took|having|enjoy(?:ing|ed))\\s(?:an?|the|her|his|their|my|your)\\s(?:[\\w-]+,?\\s){0,3}?(?:shower|bath)\\b(?!\\s(?:room|robe|towel|curtain|mat|house))','\\b(?:in|into|under|inside)\\s(?:an?|the|her|his|their|my|your)\\s(?:(?:hot|warm|steaming|running|open-air|deep)\\s){0,2}(?:shower|bath|bathtub|tub|hot\\sspring|hot\\swater)\\b(?!\\s(?:of|room|robe|towel|curtain|mat|house))','\\bshower(?:ing|ed)\\b(?=\\s*(?:[.,;!?—-]|$|and\\b|off\\b|quickly\\b|slowly\\b|before\\b|after\\b|then\\b|while\\b|in\\b|at\\b|for\\b))','\\bbath(?:ing|ed)\\b(?=\\s*(?:[.,;!?—-]|$|and\\b|quickly\\b|slowly\\b|before\\b|after\\b|while\\b|in\\s(?:the\\s|a\\s)?(?:tub|bath|hot|warm|spring|water)))','\\bwash(?:ing|ed)\\s(?:her|his|my|their|your)(?:self|selves|\\sbody)\\b',
].join('|'),'gi');
const DONE=new RegExp([
    '(?:샤워|목욕)(?:를|을)?\\s?(?:\\S+\\s)?(?:마치|마친|마쳤|끝내|끝낸|끝냈|끝나|끝난)','(?:샤워|목욕)(?:를|을)?\\s?하고\\s?(?:나[오온왔와서니]|난)','씻고\\s?(?:나[오온왔와서니자]|난|돌아)','다\\s씻','(?:욕실|욕조|샤워실|샤워\\s?부스|탕|온천|목욕탕)에서\\s?(?:\\S+\\s){0,2}?(?:나[오온왔와]|걸어\\s?나)','(?:몸을|몸의\\s물기를|물기를)\\s(?:\\S+\\s){0,2}?(?:닦|말리|말렸)',
    '(?:風呂|湯船|浴槽|温泉|(?<![一-鿿])湯|シャワー|浴室|風呂場|バスルーム|入浴)(?:から|を)[^、。]{0,8}(?:上が|あが|出[たてる]|終え|済ませ|止め)','(?:風呂|湯|シャワー)上がり|浴び終|洗い終|入り終','(?:体|身体|からだ|水気)を[^、。]{0,6}拭',
    '\\b(?:after|finish\\w*|done\\swith|out\\sof|fresh\\sfrom|left|turned\\soff)\\s(?:an?\\s|the\\s|her\\s|his\\s|my\\s|their\\s)?(?:\\w+\\s)?(?:shower|bath|tub|bathtub|bathroom)\\b','\\b(?:toweled|towelled|toweling|dried)\\s(?:off|herself|himself|themselves|myself|dry)\\b',
].join('|'),'gi');
// 아직 안 씻음 · 안 씻음(바로 뒤) · 예전 일(앞)
const UNREAL_TAIL=/^(?:[가-힣]{0,2}\s?(?:려고|려던|러\s|싶|지\s?(?:않|못|말|도)|기로|기\s?전|까\b|자고|라고|겠다고|던\s?(?:기억|날|때)|냐|는\s?(?:상상|꿈|생각|시늉|척|것처럼|듯))|[ぁ-ん]{0,4}?(?:た[いか]|ない(?!ま)|なかった|ず[に、]|よう(?:と|に|か|健)|たら|れば|ふり|夢|つもり|前に|かどうか|ことに|のをやめ|ため|こと[をが]|頃|記憶))/,UNREAL_HEAD=/(?:어제|그제|내일|나중에|언젠가|예전|옛날|지난\s?\S+|매일|항상|늘)\s[^,]*$|(?:昨日|明日|後で|いつか|以前|昔|子供のころ|子供の頃|毎日|毎晩)[^、]*$|\b(?:not|never|want\w*|would|should|will|need\w*|going\sto|about\sto|if|yesterday|tomorrow|always|every|used\sto|imagin\w*|dream\w*|remember\w*|suggest\w*|thought|thinking|consider\w*|decided)\b[^,;]*$|n't\b[^,;]*$/i;
const PART=/(?:발|손|손가락|발끝)[을만부]|족욕|足湯|(?:足|手|指|指先)を|\b(?:feet|foot|hands?|fingers?|toes?)\b/i; /* 발만 담그기 · 손 씻기 */
const PRON=/(?<![가-힣])그(?:는|가|녀)|누군가|彼|誰か|\b(?:he|she|him|they|someone|somebody|who)\b/i,TOGETHER=/함께|같이|둘이|一緒|二人|ふたり|\b(?:together|both|with)\b/i;
// 뒤에서 꾸미는 이름: シャワーを浴びている健太 · 샤워하고 있는 민준
const ADNOM=/^[ぁ-ん]{0,6}(?:る|た|の|中の)$|^(?:[가-힣]{0,3}\s?){0,2}(?:는|은|던|인|한|있는|있던|중인)\s$/;
// 글에서 씻는 말 찾기: [{who:[이름]|null(모름 → AI가 적은 대로), done:씻기를 마침}]
export function bathScenes(value,people=[]){
    const out=[];
    for(const s of narration(value).split(/(?<=[.!?。！？…])\s*|\n+/)){
        if(!s)continue;
        const hits=[...[...s.matchAll(BATH)].map(m=>({at:m.index,end:m.index+m[0].length,done:false})),...[...s.matchAll(DONE)].map(m=>({at:m.index,end:m.index+m[0].length,done:true}))].filter(h=>!UNREAL_TAIL.test(s.slice(h.end))&&!UNREAL_HEAD.test(s.slice(0,h.at))&&(h.done||!PART.test(s))).sort((a,b)=>a.at-b.at||a.done-b.done);
        if(!hits.length)continue;
        const names=people.flatMap(p=>p.re?[...s.matchAll(p.re)].map(m=>({key:p.key,at:m.index,end:m.index+m[0].length})):[]).sort((a,b)=>a.at-b.at);
        for(const h of hits){
            const before=names.filter(n=>n.at<h.at),last=before.at(-1),next=names.find(n=>n.at>=h.end);let who=null;
            if(!h.done&&next&&(ADNOM.test(s.slice(h.end,next.at))||next.at===h.end&&/[るた]$/.test(s.slice(0,h.end))))who=[next.key];
            else if(last&&!PRON.test(s.slice(last.end,h.at)))who=TOGETHER.test(s)?[...new Set(before.map(n=>n.key))]:before.filter((n,i)=>before.slice(i+1).every((m,k)=>/^(?:이)?\s?(?:과|와|랑|이랑|하고|と|、|,|and|&)[\s,]*(?:and\s)?$/i.test(s.slice(before[i+k].end,m.at)))).map(n=>n.key);
            out.push({who,done:h.done});
        }
    }
    return out;
}
// 이 사람이 씻는 중이거나('in') 씻고 나왔을 수 있음('out'), 아님('')
export function bathOf(scenes,key){const last=scenes.filter(x=>!x.who||x.who.includes(key)).at(-1);return!last?'':last.done?'out':'in';}

const SKIN=/\b(?:nude|naked|topless|bottomless|undressed|unclothed|towel|bathrobe|swimsuits?|bikini|swim ?(?:trunks|wear)|bathing suit|underwear|covered (?:by|in) (?:steam|foam|bubbles|water|soap)|soap (?:suds|bubbles)|foam|bubbles)\b/i,CLOTH=/\b(?:dress|shirt|t-shirt|blouse|sweater|hoodie|cardigan|jacket|coat|blazer|suit|uniform|skirt|pants|trousers|jeans|shorts|kimono|hanbok|serafuku|vest|boots|shoes|socks|stockings|pantyhose|necktie)\b/i;
// 씻을 때의 차림인지: 수건 · 수영복 · 맨몸이고, 평소 옷은 섞이지 않음
export const bathWear=value=>{const tags=splitTags(String(value??''));return tags.some(x=>SKIN.test(x))&&!tags.some(x=>CLOTH.test(x)&&!SKIN.test(x));};
// AI가 적은 동작이 그 사람의 목욕인지
const WASHING=/\b(?:bathing(?! suit)|showering|taking (?:an? )?(?:\w+ )?(?:shower|bath)|(?:in|inside) (?:the |an? )?(?:\w+ )?(?:bathtub|bath|tub|shower|hot spring|onsen)|under (?:the )?shower|washing (?:her |his |own )?(?:body|self|herself|himself)|soaking in)\b/i;
export const washing=action=>WASHING.test(String(action??''));
export const BATH_TOWEL='bath towel';
// 본문이 옷을 입었다고 말함
export const dressed=value=>/옷을\s?(?:\S+\s){0,2}?(?:입|걸[치쳤])|갈아\s?입|服を[^、。]{0,6}着|着替え|\b(?:got|get(?:ting)?|was|is)\sdressed\b|\bput on (?:her|his|some|their) clothes\b/i.test(narration(value));
