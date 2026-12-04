// 씬북+ · ⋯ 메뉴(휴대폰에서 아래에서 올라오는 창) 지킴이
// 1) 메뉴가 떠 있을 때 뒤로가기(Escape)는 메뉴만 닫습니다. 키가 SillyTavern까지 가면 확장 칸 전체가 닫힙니다.
// 2) 어두운 배경을 눌러 메뉴를 닫을 때, 그 누름이 아래에 있던 버튼·접힌 구역까지 눌리지 않게 합니다.
//    (⋯ 버튼을 다시 눌러 닫을 때도 닫히기만 하고 다시 열리지 않습니다.)
const PANEL='.ap2-action-panel:popover-open';
let started=false;
export function initMenuGuard(){
    if(started)return;started=true;
    let swallowUntil=0;
    document.addEventListener('keydown',e=>{
        if(e.key!=='Escape')return;
        const open=[...document.querySelectorAll(PANEL)];if(!open.length)return;
        e.preventDefault();e.stopImmediatePropagation();
        for(const panel of open)panel.hidePopover();
    },true);
    document.addEventListener('pointerdown',e=>{
        const open=document.querySelector(PANEL);
        swallowUntil=open&&!(e.target instanceof Element&&e.target.closest('.ap2-action-panel'))?performance.now()+600:0;
    },true);
    document.addEventListener('click',e=>{
        if(!swallowUntil)return;
        const late=performance.now()>swallowUntil;swallowUntil=0;
        if(late||(e.target instanceof Element&&e.target.closest(PANEL)))return;
        e.preventDefault();e.stopImmediatePropagation();
    },true);
}
