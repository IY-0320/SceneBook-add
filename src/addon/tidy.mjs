// 씬북+ · 화면 정리
// 갤러리 위쪽: 1줄 검색 + 고르기(아이콘) + 더 보기(아이콘), 2줄 범위·형식 반반.
// 휴대폰 폭에서는 갤러리 인물 칩과 프롬프트 탭 그림체 칩을 한 줄로 두고 옆으로 밀어 봅니다.
// 원본 style.css는 건드리지 않고 여기서 스타일을 넣습니다.

const ONE_LINE='.ap2-gallery-people .ap2-chips[role=radiogroup],.ap2-chips[role=radiogroup][aria-label="그림체"]';
const CSS=`
.ap2-dialog .ap2-gallery-toolbar.ap2-gallery-toolbar{grid-template-columns:calc(50% - 3px) minmax(0,1fr) auto auto}
.ap2-dialog .ap2-gallery-toolbar>input{grid-row:1;grid-column:1/3}
.ap2-dialog .ap2-gallery-toolbar>.ap2-button{grid-row:1;grid-column:3}
.ap2-dialog .ap2-gallery-toolbar>.ap2-action-menu{grid-row:1;grid-column:4}
.ap2-dialog .ap2-gallery-toolbar>select{grid-row:2;grid-column:1;min-width:0}
.ap2-dialog .ap2-gallery-toolbar>select~select{grid-column:2/5}
.ap2-dialog .ap2-gallery-toolbar>.ap2-button>span{display:none}
.ap2-gallery-tray .ap2-actions{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
.ap2-gallery-tray .ap2-actions>.ap2-button,.ap2-gallery-tray .ap2-menu-trigger{min-height:34px;padding-inline:10px}
@media (max-width:650px){
  ${ONE_LINE}{flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding-bottom:2px}
  .ap2-gallery-people .ap2-chips[role=radiogroup]::-webkit-scrollbar,.ap2-chips[role=radiogroup][aria-label="그림체"]::-webkit-scrollbar{display:none}
  ${ONE_LINE.replaceAll(',',' > .ap2-chip-button,')} > .ap2-chip-button{flex:none}
  .ap2-gallery-tray-count{flex-basis:100%}
}
`;
function addStyle(){if(document.getElementById('ap2-plus-tidy-css'))return;const style=document.createElement('style');style.id='ap2-plus-tidy-css';style.textContent=CSS;document.head.append(style);}

// 고른 칩이 보이게 한 줄 칩을 그 자리로 옮깁니다(휴대폰 폭에서만).
function scrollToChosen(row){
    const chip=row.querySelector('[aria-checked=true]');if(!chip||row.scrollWidth<=row.clientWidth)return;
    row.scrollLeft=Math.max(0,chip.offsetLeft-row.offsetLeft-(row.clientWidth-chip.offsetWidth)/2);
}
const narrow=()=>matchMedia('(max-width: 650px)').matches;
function watchDialog(dialog){
    if(dialog._plusTidy)return;dialog._plusTidy=true;
    const seen=new WeakSet();
    const look=()=>{if(!narrow())return;for(const row of dialog.querySelectorAll(ONE_LINE)){if(seen.has(row))continue;seen.add(row);requestAnimationFrame(()=>scrollToChosen(row));}};
    new MutationObserver(look).observe(dialog,{childList:true,subtree:true});look();
}

let started=false;
export function initTidy(){
    if(started)return;started=true;addStyle();
    // 씬북 창(dialog)이 열릴 때만 그 안을 지켜봅니다. 채팅 화면은 건드리지 않습니다.
    new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)if(node instanceof HTMLDialogElement&&node.classList.contains('ap2-dialog'))watchDialog(node);}).observe(document.body,{childList:true});
}
export function tidyGallery(page){addStyle();page.classList.add('ap2-plus-tidy');}
