// 씬북+ · 말풍선 대사 (65차): AI에게 하는 부탁, AI가 적은 대사 읽기, 원문 대사 찾기
// - 대사는 늘 '인물 태그, speech bubble, Text: 대사' 모양으로 맨 끝에 둡니다(NovelAI는 Text: 뒤를 모두 글자로 읽음).
// - AI는 인물의 line 칸에 대사만 적습니다. 예전처럼 action 안에 섞어 적어도, 칸 글이나 panel.dialogue에 적어도 옮겨 담습니다.
// - 빠진 대사 채우기는 dialogue-fill.mjs. (comic.mjs에서 불러 쓰므로 여기서는 아무것도 import하지 않습니다.)
const clean=value=>typeof value==='string'?value.replace(/\s+/g,' ').trim():'';
export const loose=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
const QUOTE_ENDS=/^["“”'‘’「」『』«»\s]+|["“”'‘’「」『』«»\s]+$/g;

// ---- 저장된 글 읽기 · 쓰기 ----
const SPOKEN=/,?\s*(speech|thought) bubble,?\s*Text:\s*([\s\S]*?)\s*$/i;
export const splitTalk=prompt=>{const text=String(prompt??''),hit=text.match(SPOKEN);return{tags:hit?text.slice(0,hit.index).trim():text,line:hit?.[2]??'',voice:hit?.[1].toLowerCase()==='thought'?'thought':'speech'};};
export const joinTalk=(tags,line,voice='speech')=>clean(line)?`${String(tags??'').trim().replace(/[,\s]+$/,'')}, ${voice==='thought'?'thought':'speech'} bubble, Text: ${clean(line)}`.replace(/^, /,''):String(tags??'').trim();

// ---- AI에게 하는 부탁 (말풍선을 켰을 때만) ----
export function talkRule(format='text',translate=''){
    const where=format==='text'?'on its own "line:" line under that person\'s char, after pos':'in a "line" field of that character',voice=format==='text'?'a "voice: thought" line':'"voice":"thought"';
    return `DIALOGUE IS PART OF THE PAGE: the reader follows this page through speech bubbles. Whenever somebody speaks in the part of the reply you draw, put the lines that carry the story into the panels; a page without any line is right only when nobody speaks there. Write each line ${where}, in a panel where the person who says it is visible, in story order. Copy the words of the reply in its original language. Shorten a long line to its key sentence (about 20 characters in Korean, Japanese or Chinese, about 10 words in other languages) and keep its meaning and tone. Never invent a line and never give it to somebody else.${translate} At most one line per person and two per panel; a panel of pure action, arrival or silence has none. For a thought that the reply itself gives, add ${voice}. Titles, signs, letters and words quoted only for emphasis are not speech. The app builds the bubble from that field: write no "Text:", no dialogue and no bubble words in action, in the panel text or in prompt.`;
}

// ---- AI가 적은 대사를 line 칸으로 ----
// 그림 글과 섞이면 NovelAI가 명령으로 읽는 기호를 바꿉니다. [ko: 번역] 표시는 그대로 둡니다.
const safe=line=>{const note=line.match(/\s*[[［【(（]\s*(?:ko|kr|kor|korean|한국어)\s*[:：][\s\S]*$/i)?.[0]??'',own=note?line.slice(0,-note.length):line;return clean(own.replace(QUOTE_ENDS,'').replace(/[{}|]/g,' ').replace(/\[/g,'(').replace(/\]/g,')').replace(/:{2,}/g,':'))+(note?` ${clean(note)}`:'');};
const INLINE=/,?\s*(?:[{[]*\b(speech|thought|dialogue|speaking) (?:bubbles?|balloons?)\b[}\]]*(?:\s+(?:with|saying|containing|that (?:says|reads))(?:\s+(?:the\s+)?(?:text|words?|line|dialogue))?)?\s*[,:]?\s*)?\b(?:Text|Dialogue|Line)\s*[:：]\s*|,?\s*[{[]*\b(speech|thought) bubbles?\b[}\]]*(?:\s+(?:with|saying|containing|that (?:says|reads))(?:\s+(?:the\s+)?(?:text|words?|line))?)?\s*[:：]?\s*(?=["“「『])/i;
// 글 안의 대사 → {tags:대사를 뺀 글, line, voice}. 대사가 없으면 null. 대사 뒤에 붙은 태그는 알아볼 수 있을 때만 태그로 돌려놓습니다.
export function pullTalk(value){
    const text=String(value??''),hit=text.match(INLINE);if(!hit)return null;
    let tags=text.slice(0,hit.index),rest=text.slice(hit.index+hit[0].length).trim(),tail='';
    const quoted=rest.match(/^["“「『]([^"”」』]+)["”」』]((?:\s*[[［【(（]\s*(?:ko|kr|kor|korean|한국어)\s*[:：][^\]］】)）]*[\]］】)）])?)\s*[,.]?\s*([\s\S]*)$/i),noted=rest.match(/^([\s\S]*?[[［【(（]\s*(?:ko|kr|kor|korean|한국어)\s*[:：][^\]］】)）]*[\]］】)）])\s*,\s*([\s\S]+)$/i);
    if(quoted){rest=quoted[1]+quoted[2];tail=quoted[3];}
    else if(noted){rest=noted[1];tail=noted[2];}
    else{
        // 한국어 · 일본어 · 중국어 대사 뒤의 영어 소문자 태그
        const parts=rest.split(/\s*,\s*/),other=/[^\x00-\x7f]/;
        if(parts.length>1&&other.test(parts[0])){const at=parts.findIndex((x,i)=>i>0&&/^[a-z{[]/.test(x)&&parts.slice(i).every(y=>!other.test(y)));if(at>0&&(parts.length-at>1||/\s|^(?:sitting|standing|smiling?|blush(?:ing)?|crying|lying|kneeling|pout)$/.test(parts[at]))){tail=parts.slice(at).join(', ');rest=parts.slice(0,at).join(', ');}}
    }
    const more=tail?pullTalk(tail):pullTalk(rest);
    if(more){if(tail)tail=more.tags;else rest=more.tags;rest=`${rest.replace(/[,\s]+$/,'')} ${more.line}`;}
    tags=[tags,tail].map(x=>x.replace(/^[,\s]+|[,\s]+$/g,'')).filter(Boolean).join(', ');
    const line=safe(rest);return{tags,line:/[\p{L}\p{N}!?…~♡♥]/u.test(line)?line:'',voice:/thought/i.test(hit[1]??hit[2]??'')?'thought':'speech'};
}
const FIELDS=['line','dialogue','dialog','speech','says','say','bubble','spoken'];
const words=value=>Array.isArray(value)?value.map(words).filter(Boolean).join(' '):value&&typeof value==='object'?words(value.line??value.text??value.content??value.dialogue):clean(typeof value==='string'?value:'');
const NONE=/^(?:none|no(?:ne)? dialogue|null|n\/?a|silent|silence|empty|없음|-+|\.+)$/i;
// 칸 하나: 인물마다 line · voice를 채우고, 대사는 action · 칸 글에서 뺍니다. 원본은 바꾸지 않습니다.
export function shapeTalk(panel){
    if(!panel||typeof panel!=='object')return panel;
    const cast=(Array.isArray(panel.characters)?panel.characters:[]).map(c=>{
        if(!c||typeof c!=='object')return c;
        const key=FIELDS.find(k=>c[k]!==undefined&&c[k]!==null),next={...c};let line=key?words(c[key]):'',voice=/thought|think|생각|속/i.test(String(c.voice??''))?'thought':'';
        for(const k of ['action','prompt']){const own=typeof next[k]==='string'?pullTalk(next[k]):null;if(own){next[k]=own.tags;if(!line)line=own.line;voice||=own.voice==='thought'?'thought':'';}}
        const inner=line?pullTalk(line):null;if(inner)line=`${inner.tags} ${inner.line}`.trim();
        line=safe(line);if(NONE.test(line))line='';
        for(const k of FIELDS)delete next[k];delete next.voice;
        return line?{...next,line,...(voice?{voice}:{})}:next;
    });
    const loosely=(a,b)=>{const x=loose(a),y=loose(b);return!!x&&!!y&&(x===y||x.length>1&&y.includes(x)||y.length>1&&x.includes(y));};
    const give=(line,who='',voice='')=>{
        const text=safe(words(line));if(!text||NONE.test(text))return;
        const named=who?cast.filter(c=>loosely(c?.name,who)):[],to=named.length===1?named[0]:!who&&cast.length===1?cast[0]:null;
        if(to&&typeof to==='object'&&!to.line){to.line=text;if(/thought|생각/i.test(voice))to.voice='thought';}
    };
    for(const k of ['dialogue','dialogues','lines','speech','bubbles']){
        const list=panel[k];if(list===undefined||list===null)continue;
        for(const x of Array.isArray(list)?list:[list]){
            if(typeof x==='string'){const m=x.match(/^\s*([^:："“「『]{1,30})\s*[:：]\s*(.+)$/s);m&&cast.some(c=>loosely(c?.name,m[1]))?give(m[2],m[1]):give(x);}
            else if(x&&typeof x==='object'){if('line' in x||'text' in x||'content' in x||'dialogue' in x)give(x,x.speaker??x.name??x.character??x.who??'',String(x.voice??x.kind??x.type??''));else for(const [who,line]of Object.entries(x))give(line,who);}
        }
    }
    let text=panel.text;const own=typeof text==='string'?pullTalk(text):null;
    if(own){text=own.tags;give(own.line,'',own.voice);}
    const {dialogue:_,dialogues:__,lines:___,speech:____,bubbles:_____,...rest}=panel;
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
const END=/[.!?。！？…~〜♡♥ー—]["”]?$/;
// [{block, text, sure, at, end}] sure: 말한 것이 분명함
export function spokenIn(blocks){
    const out=[];
    for(const block of blocks??[]){
        const text=String(block.content??'');
        for(const m of text.matchAll(SPEECH)){
            const line=m.slice(1).find(Boolean).trim();if(!/[\p{L}\p{N}]/u.test(line))continue;
            const after=text.slice(m.index+m[0].length),before=text.slice(0,m.index),near=after.slice(0,40).split(/\n/)[0],starts=!before.trim()||/[\n\r]\s*$/.test(before),alone=starts&&(!after.trim()||/^\s*\n/.test(after)),title=m[0][0]==='『';
            const think=THOUGHT.test(near)&&!/말|물|said|asked|言/.test(after.slice(0,20)),sign=SIGN.test(near.slice(0,30))||/(?:간판|편지|쪽지|표지판|메모|문자|제목|책|sign|note|letter|title)(?:에는|에|은|는|이|가|의|:)?\s*$/i.test(before);
            out.push({block:block.index,text:line,at:m.index,end:m.index+m[0].length,sure:!think&&!sign&&(SAID.test(after)||!TERM.test(after)&&(END.test(line)||alone||starts&&!title)||/[가-힣A-Za-z]\s*[:：]\s*$/.test(before))});
        }
    }
    return out;
}
// 대사를 말한 사람. 같은 줄에서 따옴표 밖에 주어로 나온 사람이 딱 한 명일 때만. people: [{key, names:[본문에서 부르는 이름]}]
const quoteless=text=>text.replace(SPEECH,m=>'◆'.repeat(Math.min(3,m.length)));
const HEARS=/돌아보|놀라|놀랐|움찔|멈칫|바라보|쳐다보|듣고|듣는|(?:말|소리|목소리|이야기|얘기|대답)[을를]?\s?들(?:은|었|으)|대답하지|대답이 없|대답도 없|말이 없|침묵|\b(?:looked at|turned|flinched|froze|heard|listened|stared|did not answer|didn't answer)\b|振り返|聞いて|黙/;
const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function subjects(text,people){
    return people.filter(p=>p.names.some(name=>{const n=esc(name);return(/[가-힣]/.test(name)?new RegExp(`(?<![가-힣])${n}(?:이)?(?:\\s?(?:씨|님|양|군|선배|형|누나|언니|오빠|대리|과장|팀장|선생님?|공작|왕자|공주))?(?:이|가|은|는|도|께서)(?![가-힣])`)
        :/[\u3040-\u30ff\u4e00-\u9fff]/.test(name)?new RegExp(`${n}(?:さん|くん|君|ちゃん|様|先輩)?(?:は|が|も|说|說|问|問|道|笑)`)
        :new RegExp(`(?<![\\p{L}])${n}(?!['’]s|[\\p{L}])(?=\\s+(?:said|says|asked|asks|replied|whispered|muttered|shouted|murmured|answered|smiled|laughed|sighed|nodded|[a-z]+ed\\b))|^[\\s,]*(?:said|says|asked|asks|replied|whispered|muttered|shouted|murmured|answered)\\s+${n}(?![\\p{L}])`,'iu')).test(text);}));
}
export function speakerOf(item,block,people){
    const text=String(block?.content??''),start=text.lastIndexOf('\n',item.at-1)+1,stop=text.indexOf('\n',item.end),row=text.slice(start,stop<0?text.length:stop),after=quoteless(row.slice(item.end-start)).split(/[.!?。！？◆]/)[0],before=quoteless(row.slice(0,item.at-start));
    const script=before.match(/(?:^|[.!?。！？◆]\s*)([^\s:："“][^:："“]{0,24})\s*[:：]\s*$/)?.[1]?.replace(/^\*+|\*+$/g,'').trim();
    if(script){const own=people.filter(p=>p.names.some(n=>loose(n)===loose(script)));if(own.length===1)return own[0].key;}
    const hit=subjects(after,people);if(hit.length)return hit.length===1&&!HEARS.test(after)?hit[0].key:'';
    if(/[가-힣A-Za-z\u3040-\u9fff]/.test(after)&&!/^(?:라고|이라고|하고|라며|라면서)?\s*$/.test(after)&&/(?:^|\s)(?:그|그녀|그가|그는|그녀가|그녀는|누군가)(?:가|는|이)?\s|^\s*(?:he|she|they)\b|彼女?[はが]/i.test(after))return''; /* 대명사: 누구인지 모름 */
    const last=before.replace(/[.!?。！？\s]+$/,'').split(/[.!?。！？◆]/).at(-1)??'',own=before.trim().endsWith('◆')?[]:subjects(last,people);
    return own.length===1&&!HEARS.test(last)?own[0].key:'';
}
// 말풍선에 넣을 만큼 짧은 문장. 말을 바꾸지 않고 문장 하나를 통째로 고르며, 모두 길면 빈 글.
export function shortLine(text){
    const wide=/[\u3040-\u30ff\u4e00-\u9fff가-힣]/.test(text),max=wide?34:80,all=clean(text);if(all.length<=max)return all;
    const parts=all.match(/[^.!?。！？…~]+[.!?。！？…~]*/g)?.map(x=>x.trim()).filter(x=>/[\p{L}\p{N}]/u.test(x))??[];
    return parts.filter(x=>x.length<=max).sort((a,b)=>b.length-a.length)[0]??'';
}
