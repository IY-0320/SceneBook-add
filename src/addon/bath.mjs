// 씬북+ · 씻는 장면 (이어 그리기)
// 이어 그리기는 본문에 근거가 없는 새 옷을 받지 않습니다. 그런데 글은 보통 '샤워를 하고 있었다'라고만 하고 '옷을 벗었다'는 안 적어서,
// 외출복을 입은 채 씻는 그림이 나왔습니다. 그래서 그 사람이 씻는 중이면 AI가 적은 씻을 때 차림을, 씻고 나왔으면 AI가 적은 새 옷을 받습니다.
// 씻기 전의 옷은 worn[이름].bath에 적어 두고, 다시 옷을 입으면 지웁니다.
import { narration } from './outfit-proof.mjs';
import { splitTags } from '../prompt-order.mjs';

const SOMEONE='(?<!(?:손|얼굴|발|그릇|접시|컵|쌀|채소|과일|옷|이|입|상처|빨래|눈|차|칼|머리|머리카락)(?:을|를)?\\s(?:\\S+\\s){0,2})(?<![가-힣])';
const BATH=new RegExp([
    // 한국어
    '샤워(?:를|을)?\\s?(?:\\S+\\s)?(?:하(?=[고며는던면였])|한(?=다)|했|중|즐[기겼긴])','샤워기\\s?(?:아래|밑)','(?:샤워기|샤워)[^.]{0,14}물(?:줄기)?(?:을|를|이|가|에)\\s?[^.]{0,12}(?:맞|몸|쏟|적[시셨]|흘러)',
    '목욕(?:을)?\\s?(?:하(?=[고며는던면였])|한(?=다)|했|중|즐[기겼긴])','(?:욕조|온천|온탕|열탕|목욕물|탕(?=\\s?(?:안|속|에)))\\s?(?:안|속|물)?(?:에|에서)\\s?(?:\\S+\\s){0,3}?(?:몸을|들어가\\s?(?:있|앉|눕|누)|들어갔|앉아|앉았|기대|기댔|누워|누웠|잠겨|잠긴|담그|담갔|담근)',
    `${SOMEONE}(?:몸을\\s(?:\\S+\\s){0,2}|온몸을\\s|땀을\\s)?씻(?:고\\s?있|었|는다|는\\s중|으며|으면서|기\\s시작)`,
    // 일본어
    'シャワー(?:を|で)[^、。]{0,8}(?:浴び|流し|流す|洗)','シャワー中|入浴(?:し|中)|湯(?:浴|あ)み','(?:風呂|湯船|浴槽|温泉|お湯|(?<![一-鿿])湯|バスタブ)(?:に|の中[にで])[^、。]{0,12}(?:入っ|入り|入る|浸か|つか|沈|身を)','(?:体|身体|からだ|全身)を[^、。]{0,8}洗',
    // 영어
    '\\b(?:tak(?:ing|es?)|took|having|enjoy(?:ing|ed)|in|under)\\s(?:an?\\s|the\\s|her\\s|his\\s|their\\s|my\\s|your\\s)?(?:(?!baby|bridal|meteor|rain|light)\\w+\\s){0,2}(?:shower|bath|bathtub)\\b(?!\\s(?:room|robe|towel|curtain|mat|house))','\\bshower(?:ing|ed)\\b(?!\\s(?:her|him|them|me|you|with))','\\bbath(?:ing|ed)\\b(?!\\s(?:in\\b(?!\\s(?:the\\s)?(?:tub|bath|hot|warm|spring|water))|suit))','\\b(?:soak\\w*|sank|lay|sat|reclin\\w*|relax\\w*)\\b[^.]{0,30}\\b(?:bathtub|tub|bath|hot\\sspring)\\b','\\bwash(?:ing|ed)\\s(?:her|his|my|their|your)(?:self|selves|\\sbody)\\b',
].join('|'),'gi');
const DONE=new RegExp([
    '(?:샤워|목욕)(?:를|을)?\\s?(?:\\S+\\s)?(?:마치|마친|마쳤|끝내|끝낸|끝냈|끝나|끝난)','(?:샤워|목욕)(?:를|을)?\\s?하고\\s?(?:나[오온왔와서니]|난)','씻고\\s?(?:나[오온왔와서니자]|난|돌아)','다\\s씻','(?:욕실|욕조|샤워실|샤워\\s?부스|탕|온천|목욕탕)에서\\s?(?:\\S+\\s){0,2}?(?:나[오온왔와]|걸어\\s?나)','(?:몸을|몸의\\s물기를|물기를)\\s(?:\\S+\\s){0,2}?(?:닦|말리|말렸)',
    '(?:風呂|湯船|浴槽|温泉|(?<![一-鿿])湯|シャワー|浴室|風呂場|バスルーム|入浴)(?:から|を)[^、。]{0,8}(?:上が|あが|出[たてる]|終え|済ませ|止め)','(?:風呂|湯|シャワー)上がり|浴び終|洗い終|入り終','(?:体|身体|からだ|水気)を[^、。]{0,6}拭',
    '\\b(?:after|finish\\w*|done\\swith|out\\sof|fresh\\sfrom|left|turned\\soff)\\s(?:an?\\s|the\\s|her\\s|his\\s|my\\s|their\\s)?(?:\\w+\\s)?(?:shower|bath|tub|bathtub|bathroom)\\b','\\b(?:toweled|towelled|toweling|dried)\\s(?:off|herself|himself|themselves|myself|dry)\\b',
].join('|'),'gi');
// 아직 안 씻음 · 안 씻음 · 예전 일
const UNREAL_TAIL=/^[^.。!?,、]{0,6}?(?:려고|려던|러\s|싶|지\s?(?:않|못|말|도)|기로|기\s?전|까\b|자고|라고|겠다고|는\s?(?:상상|꿈|생각|시늉|척)|면\s|た[いか]|ない|なかった|ず[に、]|よう(?:と|か)|たら|れば|ふり|夢|つもり|前に)/,UNREAL=/(?:어제|그제|내일|나중에|언젠가|예전|옛날|매일|항상|늘)\s|꿈에서|昨日|明日|後で|いつか|以前|毎日|毎晩|夢の中|\b(?:not|never|want\w*|would|should|will|need\w*|going\sto|about\sto|if|yesterday|tomorrow|always|every|used\sto|imagin\w*|dream\w*|remember\w*)\b|n't\b/i;
const JOIN=/^(?:이)?\s?(?:과|와|랑|이랑|하고|と|、|,|and|&)[\s,]*(?:and\s|함께\s|같이\s)?$/i;
// 글을 차례로 읽어 마지막 상태를 봅니다. 돌려주는 값: [{who:[이름]|null(주어 없음), done:씻기를 마침}]
export function bathScenes(value,people=[]){
    const out=[];
    for(const s of narration(value).split(/(?<=[.!?。！？…])\s*|\n+/)){
        if(!s||UNREAL.test(s))continue;
        const hits=[...[...s.matchAll(BATH)].map(m=>({at:m.index,end:m.index+m[0].length,done:false})),...[...s.matchAll(DONE)].map(m=>({at:m.index,end:m.index+m[0].length,done:true}))].filter(h=>!UNREAL_TAIL.test(s.slice(h.end))).sort((a,b)=>a.at-b.at||a.done-b.done);
        if(!hits.length)continue;
        const names=people.flatMap(p=>p.re?[...s.matchAll(p.re)].map(m=>({key:p.key,at:m.index,end:m.index+m[0].length})):[]).sort((a,b)=>a.at-b.at);
        for(const h of hits){
            const before=names.filter(n=>n.at<h.at);let i=before.length-1;const who=i<0?[]:[before[i].key];for(;i>0&&JOIN.test(s.slice(before[i-1].end,before[i].at));i--)who.push(before[i-1].key);
            out.push({who:who.length?who:null,done:h.done});
        }
    }
    return out;
}
// 이 사람이 지금 씻는 중('in') · 씻고 나옴('out') · 아님(''). named: 본문이 이 사람이라고 이름을 적음
export function bathOf(scenes,key){const own=scenes.filter(x=>!x.who||x.who.includes(key)),last=own.at(-1);return{state:!last?'':last.done?'out':'in',named:own.some(x=>x.who)};}

const SKIN=/\b(?:nude|naked|topless|bottomless|undressed|unclothed|towel|bathrobe|swimsuits?|bikini|swim ?(?:trunks|wear)|bathing suit|underwear|covered (?:by|in) (?:steam|foam|bubbles|water|soap)|soap (?:suds|bubbles)|foam|bubbles)\b/i,CLOTH=/\b(?:dress|shirt|t-shirt|blouse|sweater|hoodie|cardigan|jacket|coat|blazer|suit|uniform|skirt|pants|trousers|jeans|shorts|kimono|hanbok|serafuku|vest|boots|shoes|socks|stockings|pantyhose|necktie)\b/i;
// 씻을 때의 차림인지: 수건 · 수영복 · 맨몸이고, 평소 옷은 섞이지 않음
export const bathWear=value=>{const tags=splitTags(String(value??''));return tags.some(x=>SKIN.test(x))&&!tags.some(x=>CLOTH.test(x)&&!SKIN.test(x));};
// 씻는 중인데 AI가 옷을 그대로 두었을 때
export const BATH_TOWEL='bath towel';
