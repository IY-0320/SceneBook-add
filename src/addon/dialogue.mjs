// 씬북+ · 말풍선 대사 (65차): AI에게 하는 부탁, AI가 적은 대사 읽기, 원문 대사 찾기
// - 대사는 늘 '인물 태그, speech bubble, Text: 대사' 모양으로 맨 끝에 둡니다(NovelAI는 Text: 뒤를 모두 글자로 읽음).
// - AI는 인물의 line 칸에 대사만 적습니다. 예전처럼 action 안에 섞어 적어도, 칸 글이나 panel.dialogue에 적어도 옮겨 담습니다.
// - 빠진 대사 채우기는 dialogue-fill.mjs. (comic.mjs에서 불러 쓰므로 여기서는 아무것도 import하지 않습니다.)
const clean=value=>typeof value==='string'?value.replace(/\s+/g,' ').trim():'';
export const loose=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
const esc=x=>String(x).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// 글 전체를 감싼 따옴표만 벗깁니다. 낱말만 감싼 것('운명'이라니)은 그대로, 짝이 없는 것은 뺍니다.
const SIDE={'"':'"“”','“':'"“”','”':'"“”',"'":"'‘’",'‘':"'‘’",'「':'「」','『':'『』','«':'«»'};
export function unquote(value){
    let x=String(value??'').trim();
    if(/^(?:["“][^"“”]+["”][\s,/]*){2,}$/.test(x))return x.match(/[^"“”]*[^"“”\s,/][^"“”]*/g).map(y=>y.trim()).join(' ');
    for(let set=SIDE[x[0]];x.length>2&&set?.includes(x.at(-1))&&![...x.slice(1,-1)].some(c=>set.includes(c));set=SIDE[x[0]])x=x.slice(1,-1).trim();
    for(const set of ['"“”','‘’','「」','『』','«»'])if([...x].filter(c=>set.includes(c)).length===1)x=set.includes(x[0])?x.slice(1).trim():set.includes(x.at(-1))&&x.at(-1)!=='’'?x.slice(0,-1).trim():x;
    return x;
}

// ---- 저장된 글 읽기 · 쓰기 ----
const SPOKEN=/,?\s*(speech|thought) bubble,?\s*Text:\s*([\s\S]*?)\s*$/i;
export const splitTalk=prompt=>{const text=String(prompt??''),hit=text.match(SPOKEN);return{tags:hit?text.slice(0,hit.index).trim():text,line:hit?.[2]??'',voice:hit?.[1].toLowerCase()==='thought'?'thought':'speech'};};
// 그림 쪽에 홀로 있는 speech bubble 태그는 대사를 붙일 때 뺍니다(말풍선이 두 개가 되지 않게).
const BARE=/(^|,)\s*[{[(]{0,6}(?:\d+(?:\.\d+)?::\s*)?(speech|thought) (?:bubbles?|balloons?)(?::\d+(?:\.\d+)?)?(?:\s*::)?[}\])]*\s*(?=,|$)/gi;
export const joinTalk=(tags,line,voice='speech')=>clean(line)?`${String(tags??'').replace(BARE,'').trim().replace(/^[,\s]+|[,\s]+$/g,'')}, ${voice==='thought'?'thought':'speech'} bubble, Text: ${clean(line)}`.replace(/^, /,''):String(tags??'').trim();

// ---- AI에게 하는 부탁 (말풍선을 켰을 때만) ----
export function talkRule(format='text',translate=''){
    const where=format==='text'?'on its own "line:" line under that person\'s char, after pos':'in a "line" field of that character',voice=format==='text'?'a "voice: thought" line':'"voice":"thought"';
    return `DIALOGUE IS PART OF THE PAGE: the reader follows this page through speech bubbles. Whenever somebody speaks in the part of the reply you draw, put the lines that carry the story into the panels; a page without any line is right only when nobody speaks there. Write each line ${where}, in a panel where the person who says it is visible, in story order. Copy the words of the reply in its original language. Shorten a long line to its key sentence (about 20 characters in Korean, Japanese or Chinese, about 10 words in other languages) and keep its meaning and tone. Never invent a line and never give it to somebody else.${translate} At most one line per person and two per panel; a panel of pure action, arrival or silence has none. For a thought that the reply itself gives, add ${voice}. Titles, signs, letters and words quoted only for emphasis are not speech. The app builds the bubble from that field: write no "Text:", no dialogue and no bubble words in action, in the panel text or in prompt.`;
}

// ---- AI가 적은 대사를 line 칸으로 ----
// 그림 글과 섞이면 NovelAI가 명령으로 읽는 기호를 바꿉니다. [ko: 번역] 표시는 그대로 둡니다.
const safe=line=>{const note=line.match(/\s*[[［【(（]\s*(?:ko|kr|kor|korean|한국어)\s*[:：][\s\S]*$/i)?.[0]??'',own=note?line.slice(0,-note.length):line;return clean(unquote(own).replace(/[{}|]/g,' ').replace(/\[/g,'(').replace(/\]/g,')').replace(/:{2,}/g,':'))+(note?` ${clean(note)}`:'');};
const BUB='[{[]{0,6}\\b(speech|thought|dialogue|speaking) (?:bubbles?|balloons?)\\b[}\\]]*',WITH='(?:\\s+(?:with|saying|containing|(?:that )?(?:says|reads))(?:\\s+(?:the\\s+)?(?:text|words?|line|dialogue))?)?',OPEN='(?=["“「『])';
// 차례로: (말풍선,) Text: 대사 · 말풍선 "대사" · 말풍선: 대사 / 말풍선 saying 대사 · saying "대사". (text:1.2) 같은 세기 표시는 아님.
const INLINE=new RegExp([`,?\\s*(?:${BUB}${WITH}\\s*[,:]?\\s*)?\\b(Text|Dialogue|Line)\\s*[:：](?![:：]|\\s*[\\d.]+\\s*\\))\\s*`,`,?\\s*${BUB}${WITH}\\s*[:：]?\\s*${OPEN}`,`,?\\s*${BUB}(?:\\s*[:：](?![:：\\d.])\\s*|\\s+(?:saying|containing|(?:that )?(?:says|reads)|with (?:the )?(?:text|words?|line))\\s*[:：]?\\s+)(?=[^\\s,])`,`,?\\s*\\b(?:saying|says|said|whispering|shouting|yelling|asking)\\s*[,:：]?\\s*${OPEN}`].join('|'),'gi');
// 간판 · 화면 · 편지에 적힌 글은 사람이 한 말이 아닙니다.
const SIGNS=/\b(?:signs?|signboard|billboard|placard|plaque|(?:smart)?phone|screen|monitor|display|messages?|letter|note|memo|poster|banner|book|notebook|newspaper|label|(?:t-?)?shirt|hoodie|cap|card|menu|envelope|sticker|(?:black|white)?board|paper|wall|door|cover|badge|title|caption|logo)\b/i,HELD=/\b(?:signs?|signboard|billboard|phone|screen|messages?|letter|note|poster|banner|newspaper)\b/i;
const onSign=(before,hit)=>{const part=before.replace(/[,\s]+$/,'').split(/[,.;]/).at(-1),apart=/,\s*$/.test(before)||/^\s*,/.test(hit);return apart?!/say|said|whisper|shout|yell|ask/i.test(hit)&&HELD.test(part)&&!/\w{2,}ing\b/.test(part):SIGNS.test(part)&&!/\b(?:leaning|against|near|beside|behind)\b|\b(?:holding|using|on)\s+(?:\w+\s+)?(?:smart)?phone\s*$/i.test(part);};
// 대사 뒤에 이어 적은 그림 태그. 짧은 영어 대답(no, ok, please ...)은 대사입니다.
const TAG=/^[\s{[(]*(?:(?:\w+ly )?(?!(?:(?:no|some|any|every)?th|morn|even|dur|k|s|r|br|be|go|com|do)ing\b)[a-z]+ing\b|smile\b|blush\b|pout\b|frown\b|grin\b|tears?\b|sweat|(?:open|closed|parted|half-closed|clenched) |upper body|full body|close-?up|cowboy shot|from (?:above|below|behind|side)|(?:hands?|arms?|head|eyes?) |\d?(?:girl|boy)s?\b|solo\b|profile\b|indoors\b|outdoors\b)/i;
const REPLY=/^(?:no|yes|yeah|yep|nope|ok(?:ay)?|hey|hi|hello|bye|please|let'?s|sorry|thanks?|wait|what|why|well|oh|ah|um|come|go|stop|i|i'm|you|we|my|it'?s|don'?t|really|so|and|but|maybe|sure)\b/i;
const tagsFrom=parts=>parts.findIndex((x,i)=>i>0&&parts.slice(i).every(y=>!/[^\x00-\x7f]|[!?]|\.(?!\d|$)/.test(y)&&!REPLY.test(y))&&(/[^\x00-\x7f]/.test(parts[0])?TAG.test(x)||/^[a-z{[]/.test(x)&&(parts.length-i>1||/\s/.test(x)):/[.!?…~]["”]?$/.test(parts[i-1])&&TAG.test(x)));
const AGAIN=/,?\s*[{[]{0,6}\b(?:speech|thought) (?:bubbles?|balloons?)\b[}\]]*(?:\s+with)?\s*,?\s*Text\s*[:：]/i;
// 글 안의 대사 → {tags:대사를 뺀 글, line, voice}. 대사가 없으면 null. 대사 뒤에 붙은 태그는 알아볼 수 있을 때만 태그로 돌려놓습니다.
// shared: 칸 글처럼 여러 사람의 것. 말풍선이라는 말 없이 Text:만 있으면 누구의 말도 아닙니다(쌍점만 빼서 그림에 남김).
export function pullTalk(value,shared=false){
    let text=String(value??''),hit,sign=false;INLINE.lastIndex=0;
    while((hit=INLINE.exec(text))&&!(hit[1]||hit[3]||hit[4])){
        const before=text.slice(0,hit.index);if(!onSign(before,hit[0])&&!(shared&&/^text$/i.test(hit[2]??'')))break;
        const flat=hit[0].replace(/\s*[:：]\s*$/,' ');text=before+flat+text.slice(hit.index+hit[0].length);INLINE.lastIndex=hit.index+flat.length;sign=true;
    }
    if(!hit)return sign?{tags:text,line:'',voice:'speech'}:null;
    let tags=text.slice(0,hit.index),rest=text.slice(hit.index+hit[0].length).trim(),tail='';
    const quoted=rest.match(/^["“「『]([^"”」』]+)["”」』]((?:\s*[[［【(（]\s*(?:ko|kr|kor|korean|한국어)\s*[:：][^\]］】)）]*[\]］】)）])?)\s*[,.]?\s*([\s\S]*)$/i),noted=rest.match(/^([\s\S]*?[[［【(（]\s*(?:ko|kr|kor|korean|한국어)\s*[:：][^\]］】)）]*[\]］】)）])\s*,\s*([\s\S]+)$/i);
    if(quoted&&!/^[^\x00-\x7f“「『]/.test(quoted[3])){rest=quoted[1]+quoted[2];tail=quoted[3];for(let m;(m=tail.match(/^["“「『]([^"”」』]+)["”」』]\s*[,.]?\s*([\s\S]*)$/));tail=m[2])rest+=` ${m[1]}`;}
    else if(noted){rest=noted[1];tail=noted[2];}
    else{
        const at=rest.search(AGAIN),next=at>0?rest.slice(at):'',parts=(next?rest.slice(0,at):rest).split(/\s*,\s*/),cut=tagsFrom(parts);
        rest=parts.slice(0,cut<0?parts.length:cut).join(', ');tail=[...(cut<0?[]:parts.slice(cut)),next].filter(Boolean).join(', ');
    }
    const more=tail?pullTalk(tail,shared):null;
    if(more){tail=more.tags;if(more.line)rest=`${rest.replace(/[,\s]+$/,'')} ${more.line}`;}
    tags=[tags,tail].map(x=>x.replace(/^[,\s]+|[,\s]+$/g,'')).filter(Boolean).join(', ');
    const line=safe(rest);return{tags,line:/[\p{L}\p{N}!?…~♡♥]/u.test(line)?line:'',voice:/thought/i.test(hit[1]??hit[3]??hit[4]??'')?'thought':'speech'};
}
// ---- 이름표('민준: 찾았어?') ----
const nameParts=x=>String(x??'').split(/[\s()（）[\]/|·,]+/).map(loose).filter(p=>p.length>1),given=x=>/^[가-힣]{3}$/.test(x)?x.slice(1):x;
// '서연 엄마' · '서연의 친구' · "Mina's mother" · '美咲の母': 그 사람이 아니라 그 사람의 누구
export const ofSomeone=name=>/[가-힣](?:의\s*\S.*|(?:네)?\s+(?:엄마|어머니|아빠|아버지|아들|딸|남편|아내|이모|삼촌|고모|(?:남자\s?|여자\s?)?친구|비서|하녀|집사|경호원))$|[a-z]['’]s\s+[a-z]|\b(?:mother|father|friend|sister|brother|son|daughter|wife|husband|maid|guard) of\s|の(?:母|父|兄|姉|弟|妹|友|夫|妻|息子|娘|彼)/i.test(String(name??''));
// 이름표가 그 사람인지. '서연 엄마'는 서연이 아닙니다.
export function sameName(name,label){
    const a=loose(name),b=loose(label),own=nameParts(name),parts=nameParts(label);if(!a||!b)return false;
    return a===b||own.includes(b)||given(a)===b||given(b)===a||b.replace(/(?:이|씨|님|군|양|선배님?|대리|과장|팀장|선생님?)$/,'')===a||/^[a-z]/.test(a)&&parts.length<4&&parts[0]===a;
}
const LABEL=/^["“]?\s*(\p{L}[^:：\n"“「『[\].!?。！？…(（]{0,24}?)\s*([(（][^)）:：]{0,20}[)）])?\s*[:：](?![:：/\d])(\s*)(.+)$/u,KIND=/^(?:text|dialog(?:ue)?|line|speech|says?|thoughts?|speech bubble|thought bubble|대사|말풍선|말)$/i;
const KO_NOTE=/\s*[[［【(（]\s*(?:ko|kr|kor|korean|한국어)\s*[:：]\s*([\s\S]*?)\s*[\]］】)）]\s*$/i;
const attach=(a,b)=>{const x=a.match(KO_NOTE),y=b.match(KO_NOTE);return clean(x||y?`${a.replace(KO_NOTE,'')} ${b.replace(KO_NOTE,'')} [ko: ${[x?.[1],y?.[1]].filter(Boolean).join(' ')}]`:`${a} ${b}`);};
// 대사 글 → [{who, line}]. names에 있는 이름표로 나눕니다. open이면 모르는 이름표도 이름표로 봅니다(그 말은 아무에게도 안 줌).
export function turns(value,names=[],open=false){
    const out=[];
    for(const one of Array.isArray(value)?value:[value]){
        let text=typeof one==='string'?one.replace(/\r/g,''):words(one);
        if(/[:：]/.test(text)){for(const n of new Set(names.flatMap(n=>[n,given(n)])))if(n&&text.includes(n))text=text.replace(new RegExp(`[\\s/]+(?=${esc(n)}\\s*[:：])`,'g'),'\n');text=text.replace(/\s*\/\s*(?=\p{L}[^\n:：/"“「『]{0,24}[:：])/gu,'\n');}
        for(const row of text.split('\n')){
            const m=row.match(LABEL),known=!!m&&names.some(n=>sameName(n,m[1])),kind=!!m&&!known&&KIND.test(m[1]),who=known||m&&!kind&&open&&(m[3]||/^["“「『]/.test(m[4])||/：/.test(row))&&m[1].split(/\s+/).length<4?m[1]:'',line=safe(who||kind?m[4]:row);
            if(!line)continue;
            if(who||!out.length)out.push({who,line,voice:/생각|속으로|thought|thinking/i.test(m?.[2]??'')?'thought':''});else out.at(-1).line=attach(out.at(-1).line,line);
        }
    }
    return out;
}
const FIELDS=['line','lines','dialogue','dialog','speech','says','say','bubble','spoken','speechbubble','speechbubbles'],MIND=['thought','thoughts','thoughtbubble','thoughtbubbles'],MANY=['dialogues','dialogs','bubbles'],ENTRY=['line','text','content','dialogue','speech','says','say','quote','bubble','message','words',...MIND];
const plainKey=key=>key.toLowerCase().replace(/[\s_-]/g,''),pick=(o,keys)=>{const own=Object.keys(o);for(const key of keys)for(const k of own)if(plainKey(k)===key&&words(o[k]))return k;return'';};
const words=value=>Array.isArray(value)?value.map(words).filter(Boolean).join(' '):value&&typeof value==='object'?words(value.line??value.text??value.content??value.dialogue):clean(typeof value==='string'?value:'');
const NONE=/^(?:none|no(?:ne)? dialogue|null|n\/?a|silent|silence|empty|없음|-+|\.+)$/i,INNER=/\bthoughts?\b|\bthink|\binner\b|생각|독백|속(?!삭)/i;
// 칸 하나: 인물마다 line · voice를 채우고, 대사는 action · 칸 글에서 뺍니다. 원본은 바꾸지 않습니다. others: 다른 칸에 나오는 이름
export function shapeTalk(panel,others=[]){
    if(!panel||typeof panel!=='object')return panel;
    const people=Array.isArray(panel.characters)?panel.characters:[],names=[...new Set([...people.map(c=>c?.name),...others].filter(x=>typeof x==='string'&&x.trim()))],moved=[];
    const cast=people.map(c=>{
        if(!c||typeof c!=='object')return c;
        const key=pick(c,[...FIELDS,...MIND]),next={...c};let line=key?c[key]:'',voice=INNER.test(String(c.voice??c[key]?.type??''))||MIND.includes(plainKey(key))?'thought':'';
        for(const k of ['action','prompt']){const own=typeof next[k]==='string'?pullTalk(next[k]):null;if(own){next[k]=own.tags;if(!words(line))line=own.line;if(own.voice==='thought')voice='thought';}}
        if(typeof line==='string'&&/^\s*[{[]*(?:(?:speech|thought) bubble|(?:text|dialogue|line)\s*[:：])/i.test(line))line=pullTalk(line)?.line||line;
        if(typeof line==='string')line=line.replace(new RegExp(AGAIN,'gi'),' ');
        if(/\bthought bubble/i.test(next.action??'')&&!/\bspeech bubble/i.test(next.action??''))voice='thought';
        for(const k of Object.keys(next))if([...FIELDS,...MIND,'voice'].includes(plainKey(k)))delete next[k];
        const mine=[];for(const t of turns(line,names))if(!t.who||sameName(c.name,t.who))mine.push(t);else moved.push(t);
        line=mine.map(t=>t.line).reduce((a,b)=>a?attach(a,b):b,'');if(NONE.test(line))line='';
        return line?{...next,line,...(voice||mine.some(t=>t.voice)?{voice:'thought'}:{})}:next;
    });
    const give=(line,who='',voice='')=>{
        if(!line||NONE.test(line))return;
        const exact=who?cast.filter(c=>loose(c?.name)===loose(who)):[],named=exact.length?exact:who?cast.filter(c=>sameName(c?.name,who)):[],to=named.length===1?named[0]:!who&&cast.length===1?cast[0]:null;
        if(!to||typeof to!=='object')return;
        if(!to.line){to.line=line;if(INNER.test(voice))to.voice='thought';}
        else if(INNER.test(voice)===!!to.voice&&!loose(to.line).includes(loose(line))&&!loose(line).includes(loose(to.line)))to.line=attach(to.line,line); /* 같은 사람의 둘째 마디는 이어 붙임 */
    };
    for(const t of moved)give(t.line,t.who,t.voice);
    const speaker=typeof panel.speaker==='string'?panel.speaker:'',rest={},hear=(value,who,voice='')=>{for(const t of turns(value,names,true))give(t.line,t.who||who,voice||t.voice);};
    for(const [key,list]of Object.entries(panel)){
        const k=plainKey(key),mind=MIND.includes(k)?'thought':'';if(k==='speaker'||!mind&&!FIELDS.includes(k)&&!MANY.includes(k)){rest[key]=list;continue;}
        for(const x of Array.isArray(list)?list:[list]){
            if(typeof x==='string')hear(x,speaker,mind);
            else if(x&&typeof x==='object'){const own=pick(x,ENTRY),by=x.speaker??x.name??x.character??x.who??'';if(own)hear(x[own],typeof by==='object'?String(by?.name??'?'):String(by)||speaker,mind||(MIND.includes(plainKey(own))?'thought':String(x.voice??x.kind??x.type??'')));else for(const [who,line]of Object.entries(x))if(words(line))give(safe(words(line)),who,mind);}
        }
    }
    let text=panel.text;const own=typeof text==='string'?pullTalk(text,true):null;
    if(own){text=own.tags;if(own.line)hear(own.line,'',own.voice);}
    return{...rest,...(text===undefined?{}:{text}),characters:cast};
}
// 읽은 인물의 글 맨 끝에 대사를 붙입니다.
export function sayLine(made,raw){if(!made||!raw?.line)return made;const {line:_,voice:__,...rest}=made;return{...rest,prompt:joinTalk(splitTalk(made.prompt).tags,raw.line,raw.voice)};}

// ---- 원문의 대사 ----
const SPEECH=/"([^"\n]{1,400})"|“([^”\n]{1,400})”|「([^」]{1,400})」|『([^』]{1,400})』|«([^»\n]{1,400})»|„([^“”\n]{1,400})[“”]/g;
// 닫는 따옴표 바로 뒤가 이러면 말이 아니라 낱말(이름 · 제목 · 강조)
const TERM=/^(?:라는|이라는|란|이란|의|은|는|이|가|을|를|와|과|로|으로|에|도|만|처럼|같은|という|って(?:いう|言葉)|の|は|が|を|に|と(?:いう|は|呼)|的|这|這)/;
const SAID=/^(?:라고|이라고|하고|고\s|라며|라면서|と(?:言|い|答|叫|呟|つぶや|尋|聞)|[,.]?\s*(?:he|she|they|i|[a-z]+) (?:said|asked|replied|whispered|muttered|shouted))/i;
const SIGN=/적혀|적힌|쓰여|쓰인|씌어|적었|썼다|새겨|제목|간판|표지|인용|구절|書かれ|書いて|\b(?:written|read|reads|wrote|engraved|printed|titled)\b/i;
const THOUGHT=/생각|속으로|속마음|마음속|되뇌|독백|心の|想|thought|thinking|wondered|to (?:him|her|my)self/i;
const MEMORY=/떠올[렸리랐라]|회상|기억(?:났|나|해|했|하|이 나|속)|뇌리|머릿속|\b(?:remember(?:ed|s)?|recall(?:ed|s)?)\b|思い出|回想|想起|回忆|回憶/i;
const NOTE=/(?:문자|메시지|메세지|편지|쪽지|메모|화면|휴대폰|핸드폰|스마트폰|알림|일기|간판|표지판)[^.!?]*(?:읽|적|썼|쓰|보았|봤|보며|내려다|들여다|도착|떴|떠|왔|확인)|(?:이렇게|글을)\s*(?:적|썼|쓰)|적혀|적힌|쓰여|쓰인|\b(?:letter|note|message|texts?|screen|email|sign|diary|phone)\b[^.!?]*\b(?:read|reads|buzzed|lit|showed|arrived|appeared|wrote)\b|\b(?:read|reading|glanced at|looked (?:down )?at|stared at|wrote|checked|opened)\b[^.!?]*\b(?:letter|note|message|texts?|screen|email|sign|diary|phone)\b|(?:手紙|メッセージ|メモ|画面|スマホ|メール|看板|日記)[^。]*[読見届書]|(?:短信|消息|屏幕|手机|纸条)[^。]*[读看写收]/i;
const END=/[.!?。！？…~〜♡♥ー—]["”]?$/;
// [{block, text, sure, at, end}] sure: 말한 것이 분명함
export function spokenIn(blocks){
    const out=[];
    for(const block of blocks??[]){
        const text=String(block.content??'');
        for(const m of text.matchAll(SPEECH)){
            const line=m.slice(1).find(Boolean).trim();if(!/[\p{L}\p{N}]/u.test(line))continue;
            const after=text.slice(m.index+m[0].length),before=text.slice(0,m.index),near=after.slice(0,40).split(/\n/)[0],starts=!before.trim()||/[\n\r]\s*$/.test(before),alone=starts&&(!after.trim()||/^\s*\n/.test(after)),title=m[0][0]==='『';
            const think=/^と[^。！？「『]{0,10}(?:思っ|思い|考え|心の中)/.test(near)||THOUGHT.test(near)&&!/말|물|said|asked|言/.test(after.slice(0,20)),sign=SIGN.test(near.slice(0,30))||/(?:간판|편지|쪽지|표지판|메모|문자|제목|책|sign|note|letter|title)(?:에는|에|은|는|이|가|의|:)?\s*$/i.test(before);
            const lead=sentenceBefore(quoteless(before.slice(before.lastIndexOf('\n')+1))),tail=quoteless(near0(after)),told=saysIn(tail)&&!THOUGHT.test(tail),silent=!told&&(THOUGHT.test(lead)||MEMORY.test(lead)||NOTE.test(lead)||MEMORY.test(tail)||NOTE.test(tail)); /* 앞 문장이 생각 · 떠올린 말 · 읽은 글이면 소리 낸 말이 아님 */
            out.push({block:block.index,text:line,at:m.index,end:m.index+m[0].length,sure:!think&&!sign&&!silent&&(SAID.test(after)||!TERM.test(after)&&(/^と/.test(tail)&&told||END.test(line)||alone||starts&&!title)||/[가-힣A-Za-z一-鿿ァ-ヿぁ-ん]\s*[:：]\s*$/.test(before))});
        }
    }
    return out;
}
// ---- 누가 말했는지 ----
// 말했다는 말(물었다, said ...)의 주어이거나, 옆에 그 사람 하나만 있을 때만 정합니다. 모르는 사람 · 대명사 · '나'가 끼면 정하지 않습니다.
const quoteless=text=>text.replace(SPEECH,m=>'◆'.repeat(Math.min(3,m.length)));
const near0=text=>text.split(/[.!?。！？\n"“「『«„]/)[0],sentenceBefore=text=>text.replace(/[.!?。！？…\s]+$/,'').split(/[.!?。！？◆]/).at(-1)??'';
const SAY={
    ko:/(?:말했|말한다|말하(?:며|면서|고|자|더니|였)|말을 (?:건넸|걸었|이었|꺼냈|했)|물었|묻는다|물으|묻자|묻고|묻더니|물어왔|답했|답하(?:며|고|자|더니)|되물|속삭(?:였|이며|이자|인다|이더니)|외쳤|외치(?:며|자|고|더니)|외친다|소리쳤|소리치|소리를 질|고함|호통|중얼거|중얼댔|웅얼|내뱉|뱉었|덧붙|투덜|재촉했|명령했|타일렀|부탁했|불렀|부르(?:며|자|더니)|읊조|쏘아붙|받아쳤|입을 열었|사과했|인사했|제안했|설명했|다그쳤|달랬|꾸짖|비아냥|칭얼)(?!던|을|다는|다고|다면|는지)/g,
    ja:/言[っいう]|答え|尋ね|訊[いねく]|聞き返|叫[んび]|呟[いく]|つぶや[いく]|囁[いく]|ささや[いく]|怒鳴|告げ|問[いう]|呼[んび]|口を開/g,
    zh:/[说說问問喊叫]|回?答|低[语語]|道(?=[，。：:,]|$)/g,
    en:/\b(?:said|says|asked|asks|replied|replies|answered|answers|whispered|whispers|muttered|mutters|murmured|murmurs|shouted|shouts|yelled|yells|cried|cries|called|calls|snapped|snaps|growled|growls|hissed|hisses|added|adds|continued|continues|demanded|demands|exclaimed|exclaims|told|tells|declared|stammered|stuttered|mumbled|mumbles|announced|insisted|remarked|breathed|groaned)\b/gi};
const tongue=text=>/[\u3040-\u30ff]/.test(text)?'ja':/[가-힣]/.test(text)?'ko':/[\u4e00-\u9fff]/.test(text)?'zh':'en';
const saysIn=text=>text.search(SAY[tongue(text)])>=0;
const HEARS=/돌아보|놀라|놀랐|움찔|멈칫|바라보|쳐다보|듣고|듣는|대답하지|대답이 없|대답도 없|말이 없|침묵|\b(?:looked at|turned|flinched|froze|heard|listened|stared|silent|said nothing|did not answer|didn't answer)\b|振り返|黙/i;
// 남의 말을 들은 뒤의 반응: '그 말에 민준이 웃었다'
const ECHO=/(?:말|목소리|소리|질문|물음|대답|고백|한마디|외침|속삭임|부름)에(?![가-힣])|(?:말|소리|목소리|이야기|얘기|대답|질문)[을를]?\s?(?:듣|들은|들었|들으)|\bat (?:his|her|the|that|those|their) (?:words?|voice|question|remark)|(?:言葉|声|問い)[にを](?:聞|驚)?|[听聽][到见見了]|[闻聞]言/i;
const NODS=/끄덕|저었|저으|가로저|내저|\bnod|\bshook (?:his|her|their) head|首を[振縦横]|頷|うなず|[点點搖摇]了?[点點]?[头頭]/i,ANSWER=/^["“'\s]*(?:응|그래|네|예|아니|싫|좋|알|안\s|yes|no|yeah|okay|ok|sure|うん|はい|いや|嗯|好|不)/i;
// 한국어 주어 가운데 말할 수 없는 것(몸 · 물건)과 주어가 아닌 말
const THING=/(?:얼굴|고개|입가|입술|꼬리|눈빛|눈물|눈썹|눈가|눈동자|어깨|심장|가슴|머리|머리카락|미소|웃음|한숨|기분|마음|표정|손끝|손가락|시선|바람|햇살|침묵|정적|분위기|시간)$|것$/,NOUN=/(?:아이|누나|언니|머니|버지|아내|사내|마녀|하녀|소녀|그녀|여자|남자|부하|동료|기사)$/;
const LONE=/^(?:그|그녀|그들|나|내|저|제|너|네|우리|당신|누구|누군|둘|셋|왕|형|딸)$/,ADVERB=/(?:나직|깊숙|가까|같|많|없|높|깊|느긋|빙긋|생긋|벙긋|방긋|반듯|곰곰|굳|더욱|멀찍|물끄러|묵묵|지긋|새삼|틈틈|겹겹|똑같|일찍|뚫어져라)$/,VERBAL=/[하리이보기오가있없지치나내르우주쉬들앉서되키시추트쓰않웃걷잡듣묻먹받에로게세니며러려]$/,TIME=/(?:오늘|지금|이번|이제|내일|처음|순간|다음|한동안|그날|사실|에|서|로|같|많|낯익|낯설|젊|좋|싶|않|없|있|때|후|뒤)$/;
function stranger(stem,josa){
    if(LONE.test(stem))return true;
    if(stem.length<2||THING.test(stem)||/[다인닌]$/.test(stem)&&josa==='가'||/^(?:어딘|뭔|언젠)$/.test(stem))return false;
    return josa==='이'?!ADVERB.test(stem):josa==='가'||josa==='께서'?true:!TIME.test(stem)&&(josa==='은'||NOUN.test(stem)||!VERBAL.test(stem));
}
// '민준이 건넨 컵'의 민준은 그 문장의 주어가 아닙니다.
const GAVE=/^\s*(?:[가-힣]*[^이가은는\s]\s)?(?:건넨|건네준|준|내민|보낸|만든|가져온|남긴|던진|말한|따라준|사준|[가-힣]*던)\s/;
const PLACE='(?:이|가|은|는|도|께서)',CALLED='(?:\\s?(?:씨|님|양|군|선배|형|누나|언니|오빠|대리|과장|팀장|선생님?|공작|왕자|공주))?';
const made=new Map(),nameRule=(name,lang)=>{
    const key=`${lang} ${name}`,n=esc(name);if(!made.has(key)){if(made.size>400)made.clear();made.set(key,
        lang==='ko'?new RegExp(`(?<!\\p{L})${n}이?${CALLED}${PLACE}(?![가-힣])`,'gu'):lang==='ja'?new RegExp(`${name.length===1?'(?<![一-鿿々])':''}${n}(?:さん|くん|君|ちゃん|様|先輩|先生)?[はがも]`,'g'):lang==='zh'?new RegExp(`(?<![对對向着著和跟给給把被朝与與])${n}(?![的和与與])`,'g')
        :new RegExp(`(?<!\\p{L})(?<!\\b(?:behind|beside|near|with|at|to|of|from|for|by|past|towards?|like) )${n}(?!['’]s|\\p{L})(?:(?=\\s+(?:[a-z]+ly\\s+)?(?:said|says|asks|told|[a-z]+ed|[a-z]+s)\\b)|(?<=(?:^[\\s,]*|[,;]\\s*|\\b(?:[Aa]nd|[Aa]s|[Ww]hile|[Ww]hen|but|then|before|[Aa]fter)\\s+)${n})(?=\\s*,|\\s+(?!(?:and|or|of|in|at|with|to|from)\\b)[a-z]))`,'gu'));}
    return made.get(key);
};
const WHO={
    ja:/(?:彼女?|私|俺|僕|誰か|[\u4e00-\u9fff\u30a0-\u30ffー]{1,10})(?:たち)?[はが]/g,zh:/[他她我你](?![的们們])|有人|某人/g,
    en:/(?<![\p{L}'’])(?:he|she|they|we|i|someone|somebody)(?![\p{L}])|(?:^|[,;]|\b(?:and|as|while|when|but))\s*you\b|^[\s,]*(?:the|an?|another|some|one of)\s+[a-z-]+/giu};
const EN_NEAR=new RegExp(`(?:\\b(?:the|an?|another|his|her|their|my|your)\\s+|['’]s\\s+)(?:(?!and\\b|then\\b|but\\b)[a-z-]+\\s+){1,2}?(?=${SAY.en.source})|(?<!\\p{L})\\p{Lu}[\\p{L}-]+(?=\\s+(?:[a-z]+ly\\s+)?${SAY.en.source})`,'gu');
// 글에 주어로 나온 사람들(앞에서부터). key가 ''이면 누구인지 모르는 사람
function subjects(text,people,lang=tongue(text)){
    const out=[],add=(m,key)=>{if(!out.some(x=>m.index<x.end&&x.at<m.index+m[0].length))out.push({at:m.index,end:m.index+m[0].length,key});};
    for(const p of people)for(const name of p.names.map(x=>lang==='en'?x[0].toUpperCase()+x.slice(1):x).sort((a,b)=>b.length-a.length))if(text.includes(name))for(const m of text.matchAll(nameRule(name,lang))){
        if(lang==='ko'&&GAVE.test(text.slice(m.index+m[0].length))){add(m,null);continue;}
        add(m,lang==='ko'&&/[가-힣](?:과|와|랑)\s+$/.test(text.slice(0,m.index))?'':p.key);
    }
    if(lang==='ko'){for(const m of text.matchAll(/(?<![가-힣])([가-힣]{1,8}?)(이|가|은|는|께서)(?=[\s,]|$)|(?<![가-힣])(?:난|넌)(?=\s)/g))if(!m[1]||stranger(m[1],m[2]))add(m,'');}
    else for(const re of [WHO[lang],...(lang==='en'?[EN_NEAR]:[])])for(const m of text.matchAll(re))if(!(lang==='ja'&&/^[目口頬顔手頭涙声]+[はが]$/.test(m[0])))add(m,'');
    return out.filter(x=>x.key!==null).sort((a,b)=>a.at-b.at);
}
// 말했다는 말의 주어: 이름 · ''(모름) · null(주어를 안 씀) · undefined(말했다는 말이 없음)
function teller(text,people,from=0,last=false){
    const lang=tongue(text),verbs=[...text.matchAll(SAY[lang])].filter(m=>m.index>=from),verb=last?verbs.at(-1):verbs[0];if(!verb)return;
    const head=text.slice(0,verb.index);
    if(lang==='en'&&/^[\s,—-]*$/.test(head)){const rest=text.slice(verb.index+verb[0].length),hit=people.filter(p=>p.names.some(n=>new RegExp(`^\\s+${esc(n)}(?!['’]s|\\p{L})`,'iu').test(rest)));return hit.length===1?hit[0].key:'';}
    const all=subjects(text,people,lang),list=all.filter(x=>x.at<verb.index);if(last&&all.length>list.length)return;
    if(!list.length)return lang==='ko'?null:/\p{L}/u.test(head.replace(/^\s*と/,''))?'':null;
    const near=list.at(-1),gap=head.slice(near.end);if(!near.key)return'';
    if(lang==='ko'&&/(?<![혼남여의모상림각])자(?=[\s,])|을 때(?=[\s,])/.test(gap))return''; /* '서연이 다가서자 물었다': 물은 사람은 다른 사람 */
    if(list.some(x=>x.key!==near.key)&&!(lang==='en'?/^\s+(?:\S+\s+){0,2}$/.test(gap):lang==='ko'?/(?:자|며|고|서|데|지만|더니|때|면|니|다가|,)\s*$/.test(head.slice(0,near.at)):/[、，,てでとらば]\s*$/.test(head.slice(0,near.at))))return'';
    return near.key;
}
// {who, told}: told는 '말했다'처럼 글에 분명히 적힌 것. AI가 적은 대사를 옮길 때는 told만 믿습니다.
export function sayerOf(item,block,people){
    const text=String(block?.content??''),start=text.lastIndexOf('\n',item.at-1)+1,stop=text.indexOf('\n',item.end),row=text.slice(start,stop<0?text.length:stop),later=quoteless(row.slice(item.end-start)),after=later.split(/[.!?。！？◆]/)[0],before=quoteless(row.slice(0,item.at-start)),none={who:'',told:false};
    const script=before.match(/(?:^|[.!?。！？◆]\s*)([^\s:："“][^:："“]{0,24})\s*[:：]\s*$/)?.[1]?.replace(/^\*+|\*+$/g,'').trim();
    if(script){const own=people.filter(p=>p.names.some(n=>loose(n)===loose(script)));if(own.length===1)return{who:own[0].key,told:true};}
    const lead=before.trim().endsWith('◆')?'':sentenceBefore(before),open=!!lead.trim()&&!/[.!?。！？…]\s*$/.test(before),tagged=!!lead.trim()&&!open&&before.slice(0,before.lastIndexOf(lead)).trim().endsWith('◆'),next=/^[^.!?。！？◆]*[.!?。！？]*\s*◆/.test(later),asks=/[?？]$/.test(item.text);
    const was=lead.trim()?teller(lead,people,0,true):undefined,echo=ECHO.test(after);
    let now=echo?undefined:open&&was===undefined&&saysIn(after)?teller(`${lead} ${after}`,people,lead.length):teller(after,people);
    if(now&&asks&&next&&/답|answer|repl|答/i.test(after))return none; /* "갈래?" 서연이 대답했다. "응." */
    if(now==='')return none;
    if(open&&was)return{who:was,told:true}; /* Kael said, "Hi." */
    if(now)return was!==undefined&&was!==null&&was!==now&&(!tagged||next)?none:{who:now,told:true};
    const A=subjects(after,people),known=list=>{const keys=new Set(list.map(x=>x.key));return keys.size===1?list[0].key:'';};
    if(was==='')return none;
    if(was){ /* 앞의 '누가 말했다'가 그 앞 대사의 것일 수 있음: 물음 뒤라면 '대답했다'일 때만 */
        if(!tagged)return{who:was,told:true};
        const asked=/[?？].$/.test([...row.slice(0,item.at-start).matchAll(SPEECH)].at(-1)?.[0]??'');return A.some(x=>x.key!==was)||echo||asked&&!/답|answer|repl|答/i.test(lead)?none:{who:was,told:asked};
    }
    if(echo||tongue(after)!=='ko'&&/\p{L}/u.test(after)&&!A.length)return none;
    if(before.trim()){const own=known(subjects(lead,people));return own&&!HEARS.test(lead)&&A.every(x=>x.key===own)?{who:own,told:false}:none;}
    const own=known(A);return own&&!next&&!asks&&!HEARS.test(after)&&(!NODS.test(after)||ANSWER.test(item.text))?{who:own,told:false}:none;
}
export const speakerOf=(item,block,people)=>sayerOf(item,block,people).who;
// 말풍선에 넣을 만큼 짧은 문장. 말을 바꾸지 않고 문장 하나를 통째로 고르며, 모두 길면 빈 글.
export function shortLine(text){
    const wide=/[\u3040-\u30ff\u4e00-\u9fff가-힣]/.test(text),max=wide?34:80,all=clean(text);if(all.length<=max)return all;
    const parts=all.match(/[^.!?。！？…~]+[.!?。！？…~]*/g)?.map(x=>x.trim()).filter(x=>/[\p{L}\p{N}]/u.test(x))??[];
    return parts.filter(x=>x.length<=max).sort((a,b)=>b.length-a.length)[0]??'';
}
