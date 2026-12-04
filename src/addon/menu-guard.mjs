// 씬북+ · ⋯ 메뉴(휴대폰에서 아래에서 올라오는 창) 지킴이
// 1) 메뉴가 떠 있을 때 뒤로가기는 메뉴만 닫습니다. 그냥 두면 확장 칸 전체가 닫힙니다.
//    - PC: Escape 키를 메뉴에서 멈춥니다.
//    - 휴대폰(가장자리 밀기): Escape가 아니라 브라우저 뒤로가기(history)로 옵니다.
//      메뉴가 열릴 때 history에 한 칸을 쌓아 두고, 뒤로가기가 그 칸을 빼면 메뉴만 닫고 멈춥니다.
//      다른 방법으로 닫히면 그 칸을 조용히 치웁니다.
// 2) 바깥을 눌러 메뉴를 닫을 때, 그 누름이 아래에 있던 버튼·접힌 구역까지 눌리지 않게 합니다.
//    (⋯ 버튼을 다시 눌러 닫을 때도 닫히기만 하고 다시 열리지 않습니다.)
//    휴대폰 브라우저는 누르는 순간 우리보다 먼저 메뉴를 닫기도 하므로, '방금 바깥 누름으로 닫힘'도 봅니다.
const ANY='.ap2-action-panel',PANEL=`${ANY}:popover-open`,WINDOW=600;
let started=false;
export function initMenuGuard(){
    if(started)return;started=true;
    let swallowUntil=0,closedAt=0,quiet=false,ours=false,dropping=0;
    const isPanel=t=>t instanceof Element&&t.matches(ANY);
    const openPanels=()=>[...document.querySelectorAll(PANEL)];
    const closeQuietly=()=>{quiet=true;try{for(const panel of openPanels())panel.hidePopover();}finally{quiet=false;}};
    document.addEventListener('keydown',e=>{
        if(e.key!=='Escape'||!openPanels().length)return;
        e.preventDefault();e.stopImmediatePropagation();closeQuietly();
    },true);
    // 뒤로가기(history)
    document.addEventListener('toggle',e=>{
        if(!isPanel(e.target))return;
        if(e.newState==='open'){if(!ours){ours=true;history.pushState({ap2PlusMenu:true},'');}return;}
        if(ours&&!openPanels().length){ours=false;if(history.state?.ap2PlusMenu){dropping++;history.back();}}
    },true);
    window.addEventListener('popstate',e=>{
        if(dropping){dropping--;e.stopImmediatePropagation();return;}
        if(!ours||history.state?.ap2PlusMenu)return;
        ours=false;e.stopImmediatePropagation();closeQuietly();
    },true);
    // 바깥 누르기
    // 메뉴 밖을 누른 직후 닫혔으면 '바깥 누름으로 닫힘'(항목을 눌러 닫힌 것은 누른 곳이 메뉴 안이라 빠짐)
    let outsideDown=0;
    document.addEventListener('beforetoggle',e=>{
        if(!isPanel(e.target)||e.newState!=='closed'||quiet)return;
        if(outsideDown&&performance.now()-outsideDown<1000)closedAt=performance.now();
    },true);
    document.addEventListener('pointerdown',e=>{
        const inside=e.target instanceof Element&&!!e.target.closest(ANY),open=document.querySelector(PANEL);
        outsideDown=inside?0:performance.now();
        swallowUntil=open&&!inside?performance.now()+WINDOW:0;
    },true);
    document.addEventListener('click',e=>{
        const now=performance.now(),armed=(swallowUntil&&now<=swallowUntil)||(closedAt&&now-closedAt<=WINDOW);
        swallowUntil=0;closedAt=0;
        if(!armed||(e.target instanceof Element&&e.target.closest(PANEL)))return;
        e.preventDefault();e.stopImmediatePropagation();
    },true);
}
