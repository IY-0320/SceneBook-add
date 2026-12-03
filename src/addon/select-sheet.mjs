// 씬북+ · 씬북 디자인 선택창
// 터치 화면(휴대폰)에서 씬북 창 안의 선택 칸(<select>)을 누르면 폰 기본 선택창 대신
// 아래에서 올라오는 씬북 모양 창을 띄웁니다. 고르면 선택 칸 값이 바뀌고 원래처럼 저장됩니다.
// PC(마우스)와 키보드는 기본 선택창 그대로입니다. 여러 개 고르는 칸은 건드리지 않습니다.
import { el, modal } from '../ui.mjs';

const STYLE=`
.ap2-plus-select-sheet .ap2-body{display:flex;flex-direction:column;gap:4px;padding-bottom:calc(14px + env(safe-area-inset-bottom))}
.ap2-plus-select-group{margin:10px 4px 2px;font-size:.8em;opacity:.65}
.ap2-plus-select-option{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;min-height:46px;padding:10px 14px;border-radius:12px;background:var(--ap2-1);color:var(--ap2-fg);cursor:pointer;-webkit-tap-highlight-color:transparent}
.ap2-plus-select-option>span{flex:1;min-width:0;overflow-wrap:anywhere}
.ap2-plus-select-option>i{flex:none;width:18px;text-align:center;color:var(--ap2-fg)!important;opacity:0}
.ap2-plus-select-option[aria-checked=true]{background:var(--ap2-fg);color:var(--ap2-on);font-weight:600}
.ap2-plus-select-option[aria-checked=true]>i{opacity:1;color:var(--ap2-on)!important}
.ap2-plus-select-option:disabled{opacity:.4;cursor:default}
.ap2-plus-select-option:focus-visible{outline:2px solid var(--ap2-fg);outline-offset:2px}
`;
function addStyle(){if(document.getElementById('ap2-plus-select-css'))return;const style=document.createElement('style');style.id='ap2-plus-select-css';style.textContent=STYLE;document.head.append(style);}

const coarse=()=>matchMedia('(pointer: coarse)').matches;
function wanted(target){
    const select=target instanceof Element?target.closest('select'):null;
    if(!select||select.multiple||select.disabled||select.size>1||select.dataset.plusNative!==undefined)return null;
    if(!select.closest('.ap2-dialog,#ap2-settings')||select.closest('.ap2-plus-select-sheet'))return null;
    return select;
}
// 칸 이름: 화면에 보이는 칸 이름 → aria-label → 처음 항목
function titleOf(select){
    const byFor=select.id?document.querySelector(`label[for="${CSS.escape(select.id)}"]`):null;
    const caption=byFor??select.closest('.ap2-field')?.querySelector('.ap2-field-label');
    return(caption?.textContent||select.getAttribute('aria-label')||select.title||'선택').trim();
}

export function openSelectSheet(select){
    addStyle();
    const {dialog,body}=modal(titleOf(select));dialog.classList.add('ap2-compact','ap2-plus-select-sheet');
    body.setAttribute('role','radiogroup');body.setAttribute('aria-label',titleOf(select));
    let first=null;
    const row=option=>{
        const chosen=option.value===select.value&&option.selected;
        const b=el('button','ap2-plus-select-option');b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-checked',String(chosen));b.disabled=option.disabled;
        const tick=el('i','fa-solid fa-check');tick.setAttribute('aria-hidden','true');b.append(el('span','',option.textContent.trim()),tick);
        b.addEventListener('click',()=>{
            dialog.close();if(chosen)return;
            select.value=option.value;
            select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));
        });
        if(chosen)first=b;return b;
    };
    for(const child of select.children){
        if(child instanceof HTMLOptGroupElement){body.append(el('p','ap2-plus-select-group',child.label));for(const option of child.children)if(option instanceof HTMLOptionElement&&!option.hidden)body.append(row(option));}
        else if(child instanceof HTMLOptionElement&&!child.hidden)body.append(row(child));
    }
    requestAnimationFrame(()=>{first?.scrollIntoView({block:'center'});(first??body.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});});
    return dialog;
}

let started=false;
export function initSelectSheet(){
    if(started)return;started=true;
    let touch=null,opened=0;
    const open=select=>{if(performance.now()-opened<600)return;opened=performance.now();openSelectSheet(select);};
    // 손가락으로 톡: 움직이지 않았을 때만(밀어서 내리는 중이면 그대로 둠)
    document.addEventListener('touchstart',e=>{const select=wanted(e.target);touch=select&&e.touches.length===1?{select,x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{capture:true,passive:true});
    document.addEventListener('touchend',e=>{
        const t=touch;touch=null;if(!t||wanted(e.target)!==t.select)return;
        const p=e.changedTouches[0];if(p&&Math.hypot(p.clientX-t.x,p.clientY-t.y)>10)return;
        e.preventDefault();open(t.select);
    },{capture:true,passive:false});
    // 기본 선택창은 누르는 순간 열리므로 mousedown에서 막습니다.
    document.addEventListener('mousedown',e=>{if(!coarse())return;const select=wanted(e.target);if(!select)return;e.preventDefault();open(select);},true);
    document.addEventListener('click',e=>{if(!coarse())return;if(wanted(e.target))e.preventDefault();},true);
}
