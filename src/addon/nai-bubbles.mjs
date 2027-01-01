// 씬북+ · 만화 · 웹툰에서 말풍선을 막는 글 빼기 (65차)
// no text, textless, -1::text::, UC의 speech bubble 같은 말이 그림체 · 프리셋 · UC · AI 글에 섞이면 NovelAI가 말풍선을 안 그립니다.
// 만화 · 웹툰(칸이 있는 그림)에만 씁니다. 보통 삽화는 이 파일을 지나지 않습니다.
// - 가중치(1.3::…::) · 괄호({{…}}) 묶음에서는 그 태그만 뺍니다. 워터마크 · 로고 · 서명은 그대로 둡니다.
// - 'Text:' 뒤의 대사와 positive의 'speech bubble'은 절대 건드리지 않습니다.
// - 뺄 것이 없으면 글자 하나 안 바꿉니다.
const LANG='korean|english|japanese|chinese|foreign|any|written|readable|unreadable|visible|background|overlaid|extra|random|floating|garbled|gibberish|romaji|cyrillic|translated|all|other|the';
const NOUN=new RegExp(`^(?:(?:${LANG})\\s+)*(?:texts?(?: focus| box(?:es)?| bubbles?)?|textbox(?:es)?|(?:speech|thought|word|dialogue|text) (?:bubble|balloon)s?|dialog(?:ue)?s?(?: box(?:es)?)?|letterings?|letters|captions?|subtitles?|subtitled|sound effects?|sfx|onomatopoeia|typography|words|hangul|말풍선|텍스트|글자|글씨|대사|자막|효과음)$`);
const PLACE='(?:\\s+(?:anywhere|at all|visible|present|whatsoever|(?:in|on|inside|within)\\s+(?:the |this |any |each |every )?(?:image|picture|panel|panels|frame|scene|page|artwork|background)))*';
const plain=tag=>tag.toLowerCase().replace(/_/g,' ').replace(/^[\s(]+/,'').replace(/(?::-?[\d.]+)?[\s).]*$/,'').replace(/\s+/g,' ').trim();
const lettering=tag=>NOUN.test(plain(tag));
const LIST=/\s*(?:\/|&|\b(?:and|or|nor)\b)\s*/i;
const NO=new RegExp(`^(?:with |there (?:is|are) )?(?:no|without(?: any)?|free of|zero)\\s+(.+?)${PLACE}$`,'i');
const TAIL=new RegExp(`^([\\s\\S]*\\S)\\s+(?:with no|without(?: any)?|and no)\\s+([^,.;]+?)${PLACE}\\s*$`,'i');
const ENDS=new RegExp(`^(?:(.+?)\\s+)?(?:and|or|nor)\\s+(.+?)${PLACE}$`,'i');
// UC(또는 마이너스 가중치) 한 조각에서 남는 글
function fromNegative(tag,drop){
    if(lettering(tag)||drop?.has(plain(tag)))return'';
    const parts=tag.split(LIST);if(parts.length<2)return tag;
    const left=parts.filter(part=>part.trim()&&!lettering(part));
    return left.length===parts.length?tag:left.join(' and ');
}
// 보통 프롬프트 한 조각에서 남는 글
function fromPrompt(tag){
    const said=plain(tag);if(/^(?:textless(?: version)?|text[- ]free|wordless|speechless panel|bubble[- ]free)$/.test(said))return'';
    const no=said.match(NO);
    if(no){const parts=no[1].split(LIST),left=parts.filter(part=>!lettering(part));return left.length===parts.length?tag:left.length?`no ${left.join(' or ')}`:'';}
    const tail=tag.match(TAIL);return tail&&tail[2].split(LIST).every(lettering)?tail[1]:tag;
}
const PIECE=/(-?(?:\d+\.?\d*|\.\d+))::|::|[{}[\]]|,|;|\n|\.(?=\s|$)|(?:(?!-?(?:\d+\.?\d*|\.\d+)::|::|\.(?:\s|$))[^{}[\],;\n])+/g;
function strip(text,negative,drop=null){
    const source=String(text??'');if(!source)return source;
    const list=[];let weight=1,hit=false;
    for(const match of source.matchAll(PIECE)){
        const t=match[0];
        if(match[1]!==undefined){weight=Number(match[1]);list.push({k:'open',t});}
        else if(t==='::'){weight=1;list.push({k:'close',t});}
        else if(/^[{[]$/.test(t))list.push({k:'in',t});
        else if(/^[}\]]$/.test(t))list.push({k:'end',t});
        else if(/^[,;\n.]$/.test(t))list.push({k:'sep',t});
        else if(t.trim())list.push({k:'tag',t,neg:negative||weight<0});
    }
    const change=(piece,left)=>{if(left===piece.t)return;hit=true;if(!left){piece.k='gone';return;}piece.t=piece.t.match(/^\s*/)[0]+left.trim()+piece.t.match(/\s*$/)[0];};
    const tags=list.filter(x=>x.k==='tag'||x.k==='sep'&&x.t!==',');
    tags.forEach((piece,i)=>{
        if(piece.k!=='tag')return;
        if(piece.neg)return change(piece,fromNegative(piece.t,drop));
        const no=plain(piece.t).match(NO);
        // 'no speech bubbles, captions, or text'처럼 쉼표로 늘어놓은 문장은 끝까지 함께
        if(no&&no[1].split(LIST).every(lettering)){
            for(let j=i+1;j<tags.length&&tags[j].k==='tag';j++){
                const end=plain(tags[j].t).match(ENDS);
                const all=end?.slice(1).filter(Boolean)??[],left=all.filter(part=>!lettering(part));
                if(left.length<all.length){for(let n=i+1;n<j;n++)change(tags[n],'');change(tags[j],left.length?`no ${left.join(' or ')}`:'');break;}
                if(!lettering(tags[j].t))break;
            }
        }
        change(piece,fromPrompt(piece.t));
    });
    if(!hit)return source;
    // 비어 버린 묶음과 겹친 쉼표 정리
    const left=list.filter(x=>x.k!=='gone');
    for(let i=0;i<left.length;){
        const a=left[i],b=left[i+1];let cut=0,at=i;
        if(a.k==='in'&&b?.k==='end'||a.k==='open'&&b?.k==='close')cut=2;
        else if(a.k==='open'&&(!b||b.k==='open'))cut=1;
        else if((a.k==='in'||a.k==='open')&&b?.k==='sep'){cut=1;at=i+1;}
        else if(a.k==='sep'&&(i===0||!b||b.k==='close'||b.k==='end'))cut=1;
        else if(a.k==='sep'&&b.k==='sep'){cut=1;if(b.t!=='.')at=i+1;}
        if(cut){left.splice(at,cut);i=Math.max(0,i-2);}else i++;
    }
    return left.map((x,i)=>x.k==='tag'&&['in','open'].includes(left[i-1]?.k)?x.t.trimStart():x.t).join('').replace(/,(?=\S)/g,', ').replace(/ {2,}/g,' ').trim();
}
// drop: 함께 뺄 태그(소문자 낱말 모음). 마이너스 가중치 안에서만 봅니다.
export function openPrompt(text,drop=null){
    const parts=String(text??'').split(/(\bText:[\s\S]*?(?=\. (?:First|Second|Third|Fourth|Fifth|Sixth) panel\b|$))/);
    return parts.map((part,i)=>{
        if(i%2)return part;
        const made=strip(part,false,drop);if(made===part)return part;
        const head=/^\. /.test(part)?'. '+made.replace(/^[.,\s]+/,''):made;
        return i<parts.length-1&&head?head.replace(/[,\s]*$/,', '):head;
    }).join('');
}
export const openNegative=(text,drop=null)=>strip(text,true,drop);

// --- 이미 완성된 글로 저장된 만화(손보기 · 예전 그림 · 최종 프롬프트를 직접 고친 그림) ---
const PAGE=/^\s*(?:a (?:\S+)-panel (?:black and white manga|full color comic) page\b|a vertical webtoon strip of\b)/i;
export const isPagePrompt=prompt=>PAGE.test(String(prompt??''));
// 예전 씬북이 스스로 넣던 글만: 품질 태그 끝의 no text, UC 끝의 speech bubble, text, sound effects
const ownPrompt=text=>String(text??'').replace(/(masterpiece)\s*,\s*no text(?=\s*(?:,|$))/gi,'$1');
const ownNegative=text=>String(text??'').replace(/(^|,\s*)speech bubble, text, sound effects(?=\s*(?:,|$))/gi,'').replace(/^[,\s]+/,'');
/**
 * 완성된 글로 저장된 만화 장면을 다시 쓸 때. 사람이 칸에 직접 쓴 말은 되도록 남깁니다.
 * - 이 기능이 생긴 뒤에 그린 그림(plusOpen)은 이미 깨끗하므로 그대로 둡니다. 거기 있는 no text는 사람이 쓴 것입니다.
 * - 칸 정보로 만든 그림은 모두 코드가 합친 글이라 전부 거릅니다.
 * - 손보기 창이나 최종 프롬프트 칸을 거친 그림은 씬북이 넣었던 글만 뺍니다(제외 글은 손보기에서 고칠 수 없어 전부).
 */
export function openFlat(job,scene=job?.scene){
    if(!scene?.finalPrompt||scene.page||job?.plusOpen||!isPagePrompt(scene.prompt))return scene;
    const built=!!job?.pageScene,typed=!built||!!job.edit;
    // 그림 설정에서 온 글(그림체 · UC)은 그림에 함께 저장되어 있어, 그 부분은 씬북이 넣은 것으로 봅니다.
    const swap=(text,part,clean)=>{const own=String(part??'').trim(),all=String(text??'');return own&&all.includes(own)?all.replace(own,()=>clean(own)).replace(/,(\s*,)+/g,',').replace(/^[,\s]+/,''):all;};
    const prompt=typed?ownPrompt(swap(scene.prompt,job.config?.style,openPrompt)):openPrompt(scene.prompt),negative=built?openNegative(scene.negative):ownNegative(swap(scene.negative,job.config?.negative,openNegative));
    const characters=(scene.characters??[]).map(c=>built?{...c,prompt:openPrompt(c.prompt),negative:openNegative(c.negative)}:c);
    return{...scene,prompt,negative,characters};
}
// 그림이 도착했을 때: 이 그림의 글은 이미 걸렀다는 표시
export function markOpen(job){if(job?.scene?.finalPrompt&&isPagePrompt(job.scene.prompt))job.plusOpen=1;}
