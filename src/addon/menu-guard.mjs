// 씬북+ · ⋯ 메뉴(휴대폰에서 아래에서 올라오는 창) 지킴이
// 1) 메뉴가 떠 있을 때 뒤로가기는 메뉴만 닫습니다. 그냥 두면 확장 칸 전체(큰 창)가 닫힙니다.
//    - 뒤로가기는 Escape 키로 오기도 하고(휴대폰은 브라우저가 메뉴를 먼저 닫은 뒤 Escape가 옴),
//      브라우저 history 뒤로가기로 오기도 합니다. 둘 다 '메뉴가 떠 있거나 방금 닫혔으면' 멈춥니다.
//    - history: 메뉴가 열릴 때 한 칸을 쌓아 두고, 뒤로가기가 그 칸을 빼면 메뉴만 닫고 멈춥니다. 다른 방법으로 닫히면 그 칸을 조용히 치웁니다.
// 2) 바깥(어두운 배경)을 눌러 메뉴를 닫을 때, 그 누름은 메뉴를 닫기만 합니다.
//    아래에 있던 버튼 · 접힌 구역 · 입력 칸(키보드)이 눌리지 않습니다. ⋯ 버튼을 다시 눌러도 닫히기만 합니다.
//    휴대폰 브라우저는 누르는 도중 우리보다 먼저 메뉴를 닫기도 하고, 입력 칸은 click 전에 선택되므로
//    한 번의 누름(손 대기 → 떼기 → click) 전체를 막습니다.
const ANY='.ap2-action-panel',PANEL=`${ANY}:popover-open`,TAP=1500,AFTER=600;
let started=false;
export function initMenuGuard(){
    if(started)return;started=true;
    let tap=null,goneAt=0,quiet=false,ours=false,dropping=0;
    const now=()=>performance.now();
    const isPanel=t=>t instanceof Element&&t.matches(ANY);
    const inPanel=t=>t instanceof Element&&!!t.closest(ANY);
    const openPanels=()=>[...document.querySelectorAll(PANEL)];
    const closeQuietly=()=>{quiet=true;try{for(const panel of openPanels())panel.hidePopover();}finally{quiet=false;}};
    const justGone=()=>goneAt&&now()-goneAt<AFTER;
    const stop=e=>{e.preventDefault();e.stopImmediatePropagation();};
    // 뒤로가기: Escape
    document.addEventListener('keydown',e=>{
        if(e.key!=='Escape'&&e.key!=='Esc'&&e.keyCode!==27)return;
        if(!openPanels().length&&!justGone())return;
        stop(e);closeQuietly();goneAt=0;
    },true);
    // 뒤로가기: history
    document.addEventListener('toggle',e=>{
        if(!isPanel(e.target))return;
        if(e.newState==='open'){if(!ours){ours=true;history.pushState({ap2PlusMenu:true},'');}return;}
        if(ours&&!openPanels().length){ours=false;if(history.state?.ap2PlusMenu){dropping++;history.back();}}
    },true);
    window.addEventListener('popstate',e=>{
        if(dropping){dropping--;e.stopImmediatePropagation();return;}
        if(history.state?.ap2PlusMenu)return;
        // 메뉴를 닫은 터치와 별개의 뒤로가기입니다. 실리가 창을 닫으려고 보낸 클릭을 막지 않습니다.
        if(!ours&&!justGone()){tap=null;return;}
        ours=false;e.stopImmediatePropagation();closeQuietly();goneAt=0;
    },true);
    // 메뉴가 닫힌 시각(항목을 눌러 닫힌 것은 빼고)
    document.addEventListener('beforetoggle',e=>{
        if(!isPanel(e.target)||e.newState!=='closed'||quiet)return;
        const fresh=tap&&now()-tap.t<TAP;
        if(fresh&&tap.inside)return;
        goneAt=now();if(fresh)tap.armed=true;
    },true);
    // 바깥 누르기: 누름 하나 전체를 막음
    const armed=()=>!!tap?.armed&&now()-tap.t<TAP;
    document.addEventListener('pointerdown',e=>{
        const inside=inPanel(e.target);
        tap={t:now(),inside,armed:!inside&&(openPanels().length>0||(goneAt&&now()-goneAt<80))}; /* 브라우저가 이 누름으로 먼저 닫았어도 */
        if(tap.armed&&e.pointerType!=='touch')e.preventDefault(); /* 마우스: 입력 칸 선택 막기 */
    },true);
    document.addEventListener('touchend',e=>{if(!armed())return;if(e.cancelable)e.preventDefault();closeQuietly();},{capture:true,passive:false}); /* 키보드 · 뒤따르는 click 막기, 메뉴는 우리가 닫음 */
    document.addEventListener('mousedown',e=>{if(armed()){e.preventDefault();closeQuietly();}},true);
    document.addEventListener('focusin',e=>{if(armed()&&!inPanel(e.target)&&e.target instanceof HTMLElement&&e.target.matches('input,textarea,select,[contenteditable]'))e.target.blur();},true);
    document.addEventListener('click',e=>{
        const swallow=armed()&&!e.target?.closest?.(PANEL);tap=null;
        if(swallow){stop(e);closeQuietly();}
    },true);
}
