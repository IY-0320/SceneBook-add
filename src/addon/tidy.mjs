// 씬북+ · 화면 정리
// 갤러리 위쪽: 1줄 검색 + 고르기(아이콘) + 더 보기(아이콘), 2줄 범위·형식 반반.
// 휴대폰 폭에서는 갤러리 인물 칩과 프롬프트 탭 그림체 칩을 한 줄로 두고 옆으로 밀어 봅니다.
// 확장 칸(설정 서랍)의 메뉴 탭은 한 줄 알약 탭으로 두고 옆으로 밀어 봅니다(⛶·?는 오른쪽 끝).
// 가운데 작은 창(.ap2-plus-center): 선택창·새 프리셋 저장처럼 짧은 창은 휴대폰에서도 화면 가운데에 띄웁니다.
// 갤러리 고르기: 고른 그림에만 ✓ 동그라미(사용자가 쓰던 모양).
// 원본 style.css는 건드리지 않고 여기서 스타일을 넣습니다.

const ONE_LINE='.ap2-gallery-people .ap2-chips[role=radiogroup],.ap2-chips[role=radiogroup][aria-label="그림체"]';
const CSS=`
:is(#ap2-settings,.ap2-dialog) .ap2-gallery-toolbar.ap2-gallery-toolbar{grid-template-columns:calc(50% - 3px) minmax(0,1fr) auto auto}
:is(#ap2-settings,.ap2-dialog) .ap2-gallery-toolbar>input{grid-row:1;grid-column:1/3}
:is(#ap2-settings,.ap2-dialog) .ap2-gallery-toolbar>.ap2-button{grid-row:1;grid-column:3}
:is(#ap2-settings,.ap2-dialog) .ap2-gallery-toolbar>.ap2-action-menu{grid-row:1;grid-column:4}
:is(#ap2-settings,.ap2-dialog) .ap2-gallery-toolbar>select{grid-row:2;grid-column:1;min-width:0}
:is(#ap2-settings,.ap2-dialog) .ap2-gallery-toolbar>select~select{grid-column:2/5}
:is(#ap2-settings,.ap2-dialog) .ap2-gallery-toolbar>.ap2-button>span{display:none}
.ap2-gallery-tray .ap2-actions{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
.ap2-gallery-tray .ap2-actions>.ap2-button,.ap2-gallery-tray .ap2-menu-trigger{min-height:34px;padding-inline:10px}
#ap2-settings .ap2-hostbar{align-items:center}
#ap2-settings .ap2-hostbar-tools{grid-auto-flow:column}
#ap2-settings .ap2-settings .ap2-nav{display:flex;flex-direction:row;flex-wrap:nowrap;gap:6px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:2px 0;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 22px),transparent)}
#ap2-settings .ap2-settings .ap2-nav::-webkit-scrollbar{display:none}
#ap2-settings .ap2-settings .ap2-nav .ap2-nav-item{flex:none;padding:0 15px;border-radius:999px}
.ap2-dialog.ap2-plus-center.ap2-plus-center{inset:0;width:min(380px,90vw);max-width:90vw;height:fit-content;max-height:80dvh;margin:auto;border:1px solid var(--ap2-line);border-radius:20px}
.ap2-plus-center .ap2-footer>.ap2-button{flex:1 1 0}
/* 갤러리 고르기 표시: 고른 그림에만 오른쪽 위 ✓ 동그라미(테두리·흐리게 없음). 안 고른 그림에는 아무것도 없음. z-index 1: 위에 붙는 선택 바(2)보다 아래 */
.ap2-gallery.is-selecting .ap2-gallery-check{display:none}
.ap2-gallery.is-selecting .ap2-gallery-item[aria-pressed=true] .ap2-gallery-check{display:flex;align-items:center;justify-content:center;z-index:1;top:6px;right:6px;width:24px;height:24px;background:var(--ap2-fg);box-shadow:none;pointer-events:none}
.ap2-gallery.is-selecting .ap2-gallery-item[aria-pressed=true] .ap2-gallery-check::after{content:'✓';position:static;width:auto;height:auto;border:0;transform:none;color:var(--ap2-on);font-size:.85em;font-weight:700;line-height:1}
.ap2-gallery .ap2-gallery-item[aria-pressed=true] img{opacity:1}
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

// 확장 칸 메뉴 탭: 고른 탭이 줄 가운데 오게(페이지는 움직이지 않음)
function centerTab(tab){
    const nav=tab?.closest('.ap2-nav');if(!nav||nav.scrollWidth<=nav.clientWidth)return;
    nav.scrollLeft=Math.max(0,tab.offsetLeft-nav.offsetLeft-(nav.clientWidth-tab.offsetWidth)/2);
}
const centerChosen=()=>requestAnimationFrame(()=>centerTab(document.querySelector('#ap2-settings .ap2-nav-item[aria-selected=true]')));

let started=false;
export function initTidy(){
    if(started)return;started=true;addStyle();
    // 씬북 창(dialog)이 열릴 때만 그 안을 지켜봅니다. 채팅 화면은 건드리지 않습니다.
    document.addEventListener('click',e=>{
        const target=e.target instanceof Element?e.target:null;
        if(target?.closest('#ap2-settings .ap2-nav-item'))centerChosen();
        else if(target?.closest('#ap2-settings > .inline-drawer-header'))setTimeout(centerChosen,250);
    });
    new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)if(node instanceof HTMLDialogElement&&node.classList.contains('ap2-dialog'))watchDialog(node);}).observe(document.body,{childList:true});
}
export function tidyGallery(page){addStyle();page.classList.add('ap2-plus-tidy');}
