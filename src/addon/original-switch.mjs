// 씬북+ · 크게 보기의 [원본 | 씬북+] 전환 (68차)
// 말풍선 대사를 다시 써넣은 그림에만 나옵니다. 그림만 바꾸므로 확대 배율과 보던 자리는 그대로이고, AI 요청도 안라스도 없습니다.
import { el } from '../ui.mjs';
import { plusBoth, plusOriginal, plusShowOriginal } from './original-view.mjs';
import { plusPlainOf } from './lettered-fallback.mjs';

const CSS=`
.ap2-plus-flip{position:absolute;left:10px;bottom:10px;z-index:2;display:flex;padding:3px;border-radius:999px;background:#000000a6;backdrop-filter:blur(8px)}
.ap2-plus-flip[hidden]{display:none}
.ap2-plus-flip button{all:unset;box-sizing:border-box;min-width:54px;min-height:32px;padding:0 12px;border-radius:999px;color:#ffffffb8;font-size:13px;line-height:32px;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ap2-plus-flip button[aria-pressed=true]{background:#f4f2ee;color:#1d2230;font-weight:700}
.ap2-plus-flip button:focus-visible{outline:2px solid #fff;outline-offset:1px}
`;
// area: 그림이 보이는 영역, img: 그림, link(): 지금 [저장] 링크. set(job)으로 보고 있는 그림을 알려 줍니다.
export function plusFlip(area,img,link){
    if(!document.getElementById('ap2-plus-flip-css')){const css=el('style');css.id='ap2-plus-flip-css';css.textContent=CSS;document.head.append(css);}
    const bar=el('div','ap2-plus-flip');bar.setAttribute('role','group');bar.setAttribute('aria-label','원본과 씬북+ 그림 바꿔 보기');bar.hidden=true;
    let job=null,turn=0;
    const mark=()=>{const on=plusOriginal(job);for(const [b,is]of [[plain,on],[ours,!on]])b.setAttribute('aria-pressed',String(is));};
    const pick=async original=>{
        const target=job,mine=++turn;if(!target||plusOriginal(target)===original)return;
        const url=original?target.url:target.lettered;
        // 다 읽은 다음 바꿔 깜빡이지 않게. 파일이 없으면 보던 그림을 그대로 둠.
        const ready=new Image();ready.src=url;
        try{await ready.decode();}
        catch{if(mine===turn&&target===job)globalThis.toastr?.warning?.(original?'원본 그림 파일을 찾을 수 없습니다.':'대사를 써넣은 그림 파일이 없습니다. 더 보기 → 말풍선 · 효과음에서 [적용]을 누르면 다시 만듭니다.','씬북+');return;}
        if(mine!==turn||target!==job)return;
        plusShowOriginal(target,original);
        plusPlainOf(img,target).src=url;
        link()?.dispatchEvent(new CustomEvent('ap2-plus-href',{detail:{from:original?target.lettered:target.url,to:url}}));
        mark();
    };
    const choice=(label,original,hint)=>{const b=el('button','',label);b.type='button';b.title=hint;b.addEventListener('click',()=>pick(original));return b;};
    const plain=choice('원본',true,'NovelAI가 그린 그대로 보기'),ours=choice('씬북+',false,'대사를 다시 써넣은 그림 보기');
    bar.append(plain,ours);area.append(bar);
    return{set(next){
        job=next;turn++;bar.hidden=!plusBoth(next);if(bar.hidden)return;
        mark();
        // 누르면 바로 바뀌게 보이는 그림을 다 받은 뒤 다른 쪽도 미리 받아 둠
        const warm=()=>{if(job===next)new Image().src=plusOriginal(next)?next.lettered:next.url;};
        if(img.complete)warm();else img.addEventListener('load',warm,{once:true});
    }};
}
// 말풍선 · 효과음 창: 자리가 모자라 그림 그대로 둔 말풍선 표시
export function plusKeptRow(row,kept){if(kept)row.append(el('p','ap2-muted ap2-plus-kept','자리가 모자라 원래 그림 그대로 두었습니다. 대사를 줄이면 들어갑니다.'));}
export const plusKeptNotice=kept=>kept?.length?`말풍선 ${kept.map(i=>i+1).join(', ')}은(는) 대사를 넣을 자리가 모자라 원래 그림 그대로 두었습니다. 대사를 줄이면 들어갑니다.`:'';
