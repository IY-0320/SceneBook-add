// 씬북+ · 꾹 눌러 드래그로 순서 바꾸기
// - 메뉴 탭(시작 · 프롬프트 · … · 작업): 꾹 눌러 옆으로 끌면 순서가 바뀌고, 그 순서를 기억합니다(확장 칸 · 큰 창 같게).
// - 인물 탭의 인물 카드: 제목 줄을 꾹 눌러 위아래로 끌면 순서가 바뀌고 바로 저장됩니다(원본 ↑↓ 버튼과 같은 길, 되돌리기 가능).
// 0.45초 동안 거의 움직이지 않고 누르고 있어야 들어 올려집니다. 그 전에 손가락을 움직이면 평소처럼 스크롤됩니다.
// 들어 올린 동안: 원래 자리는 점선 빈칸, 손가락을 따라 떠 있는 복사본이 움직이고, 줄 끝에 가면 저절로 밀립니다.

const KEY='autopic2_tab_order';
const HOLD=450,SLOP=10,EDGE=44;
const CSS=`
.ap2-plus-sortable{-webkit-touch-callout:none}
.ap2-plus-sortable .ap2-nav-item,.ap2-plus-sortable>details.ap2-character>summary{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
.ap2-plus-drag-slot{outline:2px dashed var(--ap2-muted,#999)!important;outline-offset:-2px;background:transparent!important;color:transparent!important;box-shadow:none!important}
.ap2-plus-drag-slot>*{visibility:hidden}
.ap2-plus-drag-float{position:fixed!important;z-index:2147483000!important;margin:0!important;pointer-events:none!important;box-shadow:0 8px 22px rgba(0,0,0,.28)!important;transition:transform .12s;transform:scale(1.05)}
body.ap2-plus-dragging,body.ap2-plus-dragging *{-webkit-user-select:none!important;user-select:none!important;cursor:grabbing!important}
`;
function addStyle(){if(document.getElementById('ap2-plus-reorder-css'))return;const style=document.createElement('style');style.id='ap2-plus-reorder-css';style.textContent=CSS;document.head.append(style);}

const ctx=()=>{try{return SillyTavern.getContext();}catch{return null;}};

// 떠 있는 복사본: 원본 CSS가 조상 선택자에 걸려 있으므로 계산된 모양을 그대로 옮겨 적습니다.
function floatCopy(item){
    const copy=item.cloneNode(true),style=getComputedStyle(item),rect=item.getBoundingClientRect();
    const paint=(from,to)=>{const cs=getComputedStyle(from);for(const name of cs)to.style.setProperty(name,cs.getPropertyValue(name));[...from.children].forEach((c,i)=>to.children[i]&&paint(c,to.children[i]));};
    paint(item,copy); /* 안쪽 아이콘·글자 모양도 그대로 */
    copy.removeAttribute('id');copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
    // 테마 배경이 반투명이면 뒤 칸이 비쳐 보이므로, 불투명한 조상 배경을 깔고 그 위에 원래 배경을 겹칩니다.
    const alpha=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return 0;const v=m[1].split(/[ ,\/]+/).filter(Boolean);return v.length>3?parseFloat(v[3]):1;};
    let base='';for(let n=item.parentElement;n;n=n.parentElement){const bg=getComputedStyle(n).backgroundColor;if(alpha(bg)>=1){base=bg;break;}}
    copy.style.backgroundImage=`linear-gradient(${style.backgroundColor},${style.backgroundColor})`;copy.style.backgroundColor=base||'#fff';
    copy.classList.add('ap2-plus-drag-float');copy.setAttribute('aria-hidden','true');
    Object.assign(copy.style,{width:`${rect.width}px`,height:`${rect.height}px`,left:`${rect.left}px`,top:`${rect.top}px`,outline:`2px solid ${style.color}`,outlineOffset:'0'});
    (item.closest('dialog')??document.body).append(copy);
    return copy;
}
function scroller(node,axis){
    for(let n=node;n&&n!==document.documentElement;n=n.parentElement){
        const s=getComputedStyle(n),over=axis==='x'?s.overflowX:s.overflowY;
        if(/(auto|scroll)/.test(over)&&(axis==='x'?n.scrollWidth>n.clientWidth:n.scrollHeight>n.clientHeight))return n;
    }
    return document.scrollingElement;
}

let dragging=null,press=null;
// 휴대폰 크롬은 꾹 누르는 도중 누른 버튼이 손가락 붙잡기를 잃거나(lostpointercapture) 브라우저가 포인터를 가져가므로(pointercancel)
// 터치는 pointer 이벤트 대신 touch 이벤트로 끕니다. touch 이벤트는 그 뒤에도 계속 옵니다.
const touchOf=(e,id)=>[...e.changedTouches].find(t=>t.identifier===id);
function onTouchMove(e){
    if(dragging?.touch!=null){const t=touchOf(e,dragging.touch);if(!t)return;e.preventDefault();dragging.x=t.clientX;dragging.y=t.clientY;dragging.place();return;}
    if(press?.touch!=null){const t=touchOf(e,press.touch);if(t&&Math.hypot(t.clientX-press.x,t.clientY-press.y)>SLOP)cancelPress();}
}
function onTouchEnd(e){
    if(dragging?.touch!=null&&touchOf(e,dragging.touch)){dragging.finish(false);return;}
    if(press?.touch!=null&&touchOf(e,press.touch))cancelPress();
}
function cancelPress(){clearTimeout(press?.timer);press=null;}

/**
 * box 안의 항목을 꾹 눌러 끌어 순서를 바꿉니다.
 * items(box): 순서를 바꿀 항목 배열 · handle(target): 누른 곳에서 항목 찾기(없으면 무시) · drop(from,to,item)
 */
function sortable(box,{axis,items,handle,drop}){
    if(box._plusSort)return;box._plusSort=true;box.classList.add('ap2-plus-sortable');
    const mine=()=>press?.box===box;
    box.addEventListener('contextmenu',e=>{if(mine()||dragging?.box===box)e.preventDefault();});
    box.addEventListener('selectstart',e=>{if(mine()||dragging?.box===box)e.preventDefault();});
    const start=(item,x,y,touch,pointer)=>{cancelPress();press={box,item,x,y,touch,pointer,timer:setTimeout(lift,HOLD)};};
    box.addEventListener('touchstart',e=>{
        if(dragging||e.touches.length!==1)return;const t=e.changedTouches[0],item=handle(e.target);if(!item)return;
        start(item,t.clientX,t.clientY,t.identifier,null);
    },{passive:true});
    box.addEventListener('pointerdown',e=>{
        if(e.pointerType==='touch'||dragging||e.button!==0||!e.isPrimary)return; /* 터치는 touchstart에서 */
        const item=handle(e.target);if(!item)return;start(item,e.clientX,e.clientY,null,e.pointerId);
    });
    const lift=()=>{
        if(!mine())return;const {item,x,y,touch,pointer}=press,from=items(box).indexOf(item);press=null;if(from<0)return;
        const rect=item.getBoundingClientRect(),list=items(box);
        /* 줄이 두 줄 이상으로 감기면(큰 창 메뉴 탭) 위아래 · 좌우 어디로든 끕니다. */
        const free=axis==='x'&&list.some(n=>Math.abs(n.offsetTop-list[0].offsetTop)>2);
        dragging={box,item,from,axis,free,touch,pointer,copy:floatCopy(item),dx:x-rect.left,dy:y-rect.top,x,y,scroll:scroller(axis==='x'?box:box.parentElement,axis),raf:0,place,finish};
        item.classList.add('ap2-plus-drag-slot');document.body.classList.add('ap2-plus-dragging');
        if(pointer!=null)try{box.setPointerCapture(pointer);}catch{} /* 마우스만 */
        navigator.vibrate?.(15);
        dragging.raf=requestAnimationFrame(autoScroll);place();
    };
    function place(){
        const d=dragging;if(d?.box!==box)return;
        const {copy,item}=d;
        const s=d.scroll,r=s===document.scrollingElement?{left:0,top:0,right:innerWidth,bottom:innerHeight}:s.getBoundingClientRect(),w=copy.offsetWidth,h=copy.offsetHeight;
        const clamp=(v,lo,hi)=>Math.min(Math.max(v,lo),Math.max(lo,hi)); /* 줄 밖으로 나가 잘리지 않게 */
        if(d.free){
            const b=box.getBoundingClientRect();
            copy.style.left=`${clamp(d.x-d.dx,b.left,b.right-w)}px`;copy.style.top=`${clamp(d.y-d.dy,b.top,b.bottom-h)}px`;
            const others=items(box).filter(n=>n!==item);
            const before=others.find(n=>{const r=n.getBoundingClientRect();return d.y<r.top||(d.y<=r.bottom&&d.x<r.left+r.width/2);});
            if(before){if(item.nextElementSibling!==before)before.before(item);}
            else{const last=others.at(-1);if(last&&last.nextElementSibling!==item)last.after(item);}
            return;
        }
        if(d.axis==='x')copy.style.left=`${clamp(d.x-d.dx,r.left,r.right-w)}px`;else copy.style.top=`${clamp(d.y-d.dy,Math.max(0,r.top),Math.min(innerHeight,r.bottom)-h)}px`;
        const pos=d.axis==='x'?d.x:d.y;
        const others=items(box).filter(n=>n!==item);
        const before=others.find(n=>{const r=n.getBoundingClientRect();return pos<(d.axis==='x'?r.left+r.width/2:r.top+r.height/2);});
        if(before){if(item.nextElementSibling!==before)before.before(item);}
        else{const last=others.at(-1);if(last&&last.nextElementSibling!==item)last.after(item);}
    }
    const autoScroll=()=>{
        const d=dragging;if(d?.box!==box)return;
        if(d.free){d.raf=requestAnimationFrame(autoScroll);return;}
        const s=d.scroll,r=s===document.scrollingElement?{left:0,top:0,right:innerWidth,bottom:innerHeight}:s.getBoundingClientRect();
        const pos=d.axis==='x'?d.x:d.y,lo=d.axis==='x'?r.left:r.top,hi=d.axis==='x'?r.right:r.bottom;
        const step=pos<lo+EDGE?-Math.ceil((lo+EDGE-pos)/4):pos>hi-EDGE?Math.ceil((pos-(hi-EDGE))/4):0;
        if(step){if(d.axis==='x')s.scrollLeft+=step;else s.scrollTop+=step;place();}
        d.raf=requestAnimationFrame(autoScroll);
    };
    function finish(cancel){
        const d=dragging;if(d?.box!==box)return;dragging=null;
        cancelAnimationFrame(d.raf);d.copy.remove();d.item.classList.remove('ap2-plus-drag-slot');document.body.classList.remove('ap2-plus-dragging');
        // 놓은 직후의 click(탭 열기 · 카드 펼치기)은 막습니다.
        const stop=e=>{e.preventDefault();e.stopPropagation();};window.addEventListener('click',stop,true);setTimeout(()=>window.removeEventListener('click',stop,true),400);
        const to=items(box).indexOf(d.item);
        if(cancel||to===d.from){if(cancel)items(box)[d.from]?.before(d.item);box.dispatchEvent(new Event('ap2-plus-dropped'));return;}
        drop(d.from,to,d.item);box.dispatchEvent(new Event('ap2-plus-dropped')); /* 인물 폴더 줄 다시 맞추기 */
    }
    // 마우스(PC)
    box.addEventListener('pointermove',e=>{
        if(e.pointerType==='touch')return;
        if(mine()&&press.pointer===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>SLOP)return cancelPress();
        if(dragging?.box===box&&dragging.pointer===e.pointerId){dragging.x=e.clientX;dragging.y=e.clientY;place();}
    });
    box.addEventListener('pointerup',e=>{
        if(e.pointerType==='touch')return;
        if(mine())cancelPress();if(dragging?.box===box&&dragging.pointer===e.pointerId)finish(false);
    });
    box.addEventListener('pointercancel',e=>{if(e.pointerType!=='touch'&&mine())cancelPress();}); /* 터치는 브라우저가 보내도 무시 */
    box.addEventListener('lostpointercapture',e=>{if(e.target===box&&dragging?.box===box&&dragging.pointer===e.pointerId)finish(false);});
}

// 메뉴 탭 순서
function savedOrder(){const v=ctx()?.extensionSettings?.[KEY];return Array.isArray(v)?v:[];}
function applyOrder(nav){
    const order=savedOrder();if(!order.length)return;
    const tabs=[...nav.querySelectorAll(':scope > .ap2-nav-item')],rank=id=>{const i=order.indexOf(id);return i<0?order.length:i;};
    const sorted=tabs.map((t,i)=>[t,i]).sort((a,b)=>rank(a[0].dataset.page)-rank(b[0].dataset.page)||a[1]-b[1]).map(([t])=>t);
    if(sorted.some((t,i)=>t!==tabs[i]))nav.append(...sorted);
}
function setupNav(nav){
    if(nav._plusSort)return;applyOrder(nav);
    sortable(nav,{axis:'x',items:b=>[...b.querySelectorAll(':scope > .ap2-nav-item')],handle:t=>t.closest?.('.ap2-nav-item'),drop:()=>{
        const c=ctx();if(!c?.extensionSettings)return;
        c.extensionSettings[KEY]=[...nav.querySelectorAll(':scope > .ap2-nav-item')].map(t=>t.dataset.page);c.saveSettingsDebounced?.();
        for(const other of document.querySelectorAll('.ap2-nav.ap2-plus-sortable'))if(other!==nav)applyOrder(other);
    }});
}
// 인물 카드 순서(원본 인물 목록이 달아 준 list._plusMove로 옮김 → 원본이 다시 그리고 저장)
function setupPeople(list){
    sortable(list,{axis:'y',items:b=>[...b.querySelectorAll(':scope > details.ap2-character')],handle:t=>{const s=t.closest?.('summary');return s?.parentElement?.parentElement===list?s.parentElement:null;},drop:(from,to)=>list._plusMove(from,to)});
}

function scan(root){
    for(const nav of root.querySelectorAll('.ap2-nav:not(.ap2-plus-sortable)'))setupNav(nav);
    for(const card of root.querySelectorAll('details.ap2-character')){const list=card.parentElement;if(typeof list?._plusMove==='function'&&!list._plusSort)setupPeople(list);}
}
function watch(root){
    if(root._plusReorder)return;root._plusReorder=true;
    let queued=false;
    new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;scan(root);});}).observe(root,{childList:true,subtree:true});
    scan(root);
}
let started=false;
export function initReorder(){
    if(started)return;started=true;addStyle();
    // capture: 큰 창(원본 modal)은 touchend를 창 밖으로 내보내지 않으므로, 막히기 전에 먼저 받습니다(듣기만 함).
    document.addEventListener('touchmove',onTouchMove,{capture:true,passive:false});
    document.addEventListener('touchend',onTouchEnd,true);document.addEventListener('touchcancel',onTouchEnd,true);
    new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)if(node instanceof HTMLDialogElement&&node.classList.contains('ap2-studio'))watch(node);}).observe(document.body,{childList:true});
    let tries=0;const find=()=>{const drawer=document.getElementById('ap2-settings');if(drawer){watch(drawer);return;}if(++tries<120)setTimeout(find,500);};find();
}
