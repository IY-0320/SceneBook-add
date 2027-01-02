// 씬북+ · 말풍선 대사 한국어 번역본
// '한국어 번역본 생성하기'를 켜면 장면을 쓰는 AI가 한국어가 아닌 대사 뒤에 [ko: 번역]을 함께 적습니다.
// 이 번역은 NovelAI에 보내기 전에 지우고(그림에는 원래 대사만), 말풍선 · 효과음 창에서
// '원문 / 한국어'를 나눠 고치고, 크게 보기의 [번역]으로 볼 수 있게 합니다. 추가 AI 호출은 없습니다.
import { el, button } from '../ui.mjs';
import { unquote } from './dialogue.mjs';
import { plusKeptRow } from './original-switch.mjs';

// AI가 조금 다르게 적어도 찾습니다: [ko: …] · [ko：…] · (ko: …) · 【한국어: …】 · [kr: …] · 닫는 괄호를 빠뜨린 것(그 줄의 마지막 한글까지). (50차)
const LABEL='(?:ko|kr|kor|korean|한국어)\\s*[:：]\\s*';
const KO=new RegExp(`\\s*(?:[\\[［【]\\s*${LABEL}([^\\]］】\\[［【]*)[\\]］】]|[(（]\\s*${LABEL}([^)）\\[［【]*)[)）]|[\\[［【(（]\\s*${LABEL}([^\\n\\[［【]*[가-힣][.!?…~]*)["”'’」』]*)`,'i');
const HANGUL=/[가-힣]/;

// 장면 쓰기 지시에 덧붙이는 문장 (설정이 켜져 있을 때만)
export function plusKoRule(config){
    if(!config?.speechBubbles||config.bubbleLettering===false||config.bubbleTranslate!==true)return'';
    return' When that line is not in Korean, write its natural Korean translation right after it as " [ko: <Korean line>]"; this note is removed before drawing.';
}
// NovelAI에 보내는 인물 프롬프트에서 번역 표시를 뺍니다.
export const plusNoKo=prompt=>typeof prompt==='string'?prompt.replace(new RegExp(KO.source,'gi'),'').trimEnd():prompt;
// pageLines의 한 줄: 대사와 번역을 나눕니다. 대사가 이미 한국어면 번역은 비웁니다.
export function plusKoLine(line){
    const raw=String(line.text??''),match=raw.match(KO);
    const text=unquote(match?raw.replace(match[0],''):raw),ko=match&&!HANGUL.test(text)?unquote(match[1]??match[2]??match[3]):'';
    return{...line,text,ko};
}

// 말풍선 · 효과음 창 위쪽의 '원문 / 한국어' 바꾸기 (69차부터 두 쪽을 따로 고치고 따로 기억합니다).
// two={side, ours:[원문], ko:[번역|null], kept:{ours,ko}}. null인 번역은 번역이 없는 말풍선이라 원문을 그대로 보여 줍니다.
// 돌려주는 read(): [적용]할 때 {side, ours, ko}. 번역이 없는 그림이면 null을 돌려주고 아무것도 안 그립니다.
const STYLE=`
.ap2-plus-lang{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px}
.ap2-plus-lang>p{flex:1 1 100%;margin:0;font-size:.85em;opacity:.7}
.ap2-plus-lang>button{flex:1 1 0;min-width:0}
.ap2-plus-lang>button[aria-pressed=true]{box-shadow:inset 0 0 0 2px currentColor;font-weight:700}
`;
const tidy=text=>String(text??'').replace(/\s+/g,' ').trim();
export function plusLangSwitch(body,list,inputs,two){
    if(!two||!inputs.length)return null;
    if(!document.getElementById('ap2-plus-lang-css')){const style=document.createElement('style');style.id='ap2-plus-lang-css';style.textContent=STYLE;document.head.append(style);}
    const ours=inputs.map((_,i)=>tidy(two.ours[i])),ko=inputs.map((_,i)=>two.ko[i]==null?null:tidy(two.ko[i]));let side=two.side==='ko'?'ko':'ours';
    const value=i=>side==='ko'?ko[i]??ours[i]:ours[i];
    const keep=()=>{for(const [i,input] of inputs.entries()){const text=tidy(input.read());if(text===value(i))continue;if(side==='ko')ko[i]=text;else ours[i]=text;}};
    const choose=next=>{
        if(next)keep();side=next??side;
        for(const [name,b] of [['ours',source],['ko',korean]])b.setAttribute('aria-pressed',String(name===side));
        for(const [i,input] of inputs.entries()){input.input.value=value(i);input.input.dispatchEvent(new Event('input',{bubbles:true}));input.wrap.querySelector('.ap2-plus-kept')?.remove();plusKeptRow(input.wrap,two.kept[side].includes(i),side);}
    };
    const source=button('원문',()=>choose('ours'),false,'fa-language'),korean=button('한국어',()=>choose('ko'),false,'fa-closed-captioning'),bar=el('div','ap2-plus-lang');
    bar.append(el('p','','원문과 한국어 대사를 따로 고칩니다. [적용]을 누르면 둘 다 저장되고, 지금 고른 쪽이 그림에 보입니다.'),source,korean);list.before(bar);choose();
    return{read(){keep();return{side,ours:[...ours],ko:[...ko]};}};
}

// 말풍선 순서대로 원문 · 한국어 대사. 말풍선 짝짓기는 위치로만 하므로 같은 짝을 두 번 만들어 맞춥니다.
export function plusLangs(boxes,lines,cells,canvas,pairLines){
    if(!boxes?.length||!lines?.some(line=>line.ko))return null;
    const source=pairLines(boxes,lines,cells,canvas.width,canvas.height).texts;
    const ko=pairLines(boxes,lines.map(line=>({...line,text:line.ko||line.text})),cells,canvas.width,canvas.height).texts;
    return{source,ko};
}
