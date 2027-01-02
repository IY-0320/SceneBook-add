// 씬북+ · 크게 보기의 [원본 | 씬북+ | 번역] 전환 (68 · 69차)
// 대사를 다시 써넣은 그림에만 나오고, [번역]은 한국어 번역이 있는 그림에만 나옵니다. 그림만 바꾸므로 확대 배율과 보던 자리는 그대로이고, AI 요청도 안라스도 없습니다.
import { el } from '../ui.mjs';
import { plusChoices, plusShow, plusView, plusSides, plusShownUrl, plusBroken, plusIsBroken } from './original-view.mjs';
import { plusPlainOf } from './lettered-fallback.mjs';
import { plusSideUrl } from './bubble-sides.mjs';

const CSS=`
.ap2-plus-flip{position:absolute;left:10px;bottom:10px;z-index:2;display:flex;padding:3px;border-radius:999px;background:#000000a6;backdrop-filter:blur(8px)}
.ap2-plus-flip[hidden],.ap2-plus-flip button[hidden]{display:none}
.ap2-plus-flip button{all:unset;box-sizing:border-box;min-width:48px;min-height:32px;padding:0 11px;border-radius:999px;color:#ffffffb8;font-size:13px;line-height:32px;text-align:center;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ap2-plus-flip button[aria-pressed=true]{background:#f4f2ee;color:#1d2230;font-weight:700}
.ap2-plus-flip button[aria-busy=true]{color:#fff;animation:ap2-plus-flip-wait .9s ease-in-out infinite alternate}
.ap2-plus-flip button:focus-visible{outline:2px solid #fff;outline-offset:1px}
@keyframes ap2-plus-flip-wait{to{opacity:.45}}
`;
const VIEWS=[['plain','원본','NovelAI가 그린 그대로 보기'],['ours','씬북+','원문 대사를 다시 써넣은 그림 보기'],['ko','번역','한국어 번역 대사로 보기']];
// area: 그림이 보이는 영역, img: 그림, link(): 지금 [저장] 링크. set(job)으로 보고 있는 그림을 알려 줍니다.
export function plusFlip(area,img,link){
    if(!document.getElementById('ap2-plus-flip-css')){const css=el('style');css.id='ap2-plus-flip-css';css.textContent=CSS;document.head.append(css);}
    const bar=el('div','ap2-plus-flip');bar.setAttribute('role','group');bar.setAttribute('aria-label','원본 · 씬북+ · 번역 바꿔 보기');bar.hidden=true;
    let job=null,turn=0;
    const buttons=VIEWS.map(([view,label,hint])=>{const b=el('button','',label);b.type='button';b.title=hint;b.addEventListener('click',()=>pick(view));bar.append(b);return[view,b];});
    const busy=view=>{for(const [name,b] of buttons)if(name===view)b.setAttribute('aria-busy','true');else b.removeAttribute('aria-busy');};
    const mark=()=>{const now=plusView(job),list=plusChoices(job);bar.hidden=!list.length;for(const [view,b] of buttons){b.hidden=!list.includes(view);b.setAttribute('aria-pressed',String(view===now));}};
    // 화면의 그림과 [저장]을 함께 바꿈
    const put=url=>{plusPlainOf(img,job);if(url===job.url)delete img.dataset.plusPlain;img.src=url;link()?.dispatchEvent(new CustomEvent('ap2-plus-href',{detail:{to:url}}));};
    const load=async url=>{const ready=new Image();ready.src=url;await ready.decode();}; /* 다 읽은 다음 바꿔 깜빡이지 않게 */
    const pick=async view=>{
        const target=job,mine=++turn;busy('');if(!target||plusView(target)===view)return; /* 기다리던 것이 있었으면 그만둠 */
        busy(view);
        try{
            let url=await plusSideUrl(target,view);
            try{await load(url);}catch{
                if(view==='plain')throw new Error('원본 그림을 불러오지 못했습니다.');
                plusBroken(url);url=await plusSideUrl(target,view); /* 파일이 없어진 것이면 남은 대사로 다시 만듦 */
                try{await load(url);}catch{throw new Error('그림을 불러오지 못했습니다. 다시 눌러 주세요.');}
            }
            if(mine!==turn||target!==job)return;
            plusShow(target,view);if(img.getAttribute('src')!==url)put(url);
        }catch(error){if(mine===turn&&target===job)globalThis.toastr?.warning?.(error.message,'씬북+');}
        finally{if(mine===turn){busy('');if(target===job)mark();}}
    };
    area.append(bar);
    // 그림 파일을 못 불러와 원본이 나오거나 연결이 돌아오면, 단추 · 그림 · [저장]을 함께 맞춤
    const follow=()=>{if(!job||!bar.isConnected)return;mark();const url=plusShownUrl(job);if(url&&img.getAttribute('src')!==url)put(url);};
    document.addEventListener('ap2-plus-shown',follow);
    area.closest('dialog')?.addEventListener('close',()=>document.removeEventListener('ap2-plus-shown',follow),{once:true}); /* 닫은 창이 메모리에 남지 않게 */
    return{set(next){
        job=next;turn++;busy('');mark();if(bar.hidden)return;
        // 누르면 바로 바뀌게, 보이는 그림을 다 받은 뒤 이미 만들어 둔 다른 쪽도 미리 받아 둠
        const warm=()=>{if(job!==next)return;const now=plusView(next),sides=plusSides(next);for(const url of [now!=='plain'&&next.url,now!=='ours'&&sides.ours.url,now!=='ko'&&sides.ko.url])if(url&&!plusIsBroken(url))new Image().src=url;};
        if(img.complete)warm();else img.addEventListener('load',warm,{once:true});
    }};
}
// 말풍선 · 효과음 창: 자리가 모자라 대사를 못 넣은 말풍선 표시
export function plusKeptRow(row,kept,side='ours'){if(kept)row.append(el('p','ap2-muted ap2-plus-kept',side==='ko'?'번역이 들어갈 자리가 모자랍니다. 대사를 줄이면 들어갑니다.':'자리가 모자라 원래 그림 그대로 두었습니다. 대사를 줄이면 들어갑니다.'));}
export const plusKeptNotice=({side,kept})=>!kept?.length?'':`말풍선 ${kept.map(i=>i+1).join(', ')}은(는) ${side==='ko'?'번역을 넣을 자리가 모자라 원문이나 원래 그림으로':'대사를 넣을 자리가 모자라 원래 그림 그대로'} 두었습니다. 대사를 줄이면 들어갑니다.`;
