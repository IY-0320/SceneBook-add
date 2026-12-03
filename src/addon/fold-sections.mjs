// 씬북+ · 구역 접기
// 씬북 창(큰 창)과 확장 칸의 굵은 제목 구역(section.ap2-section)을 눌러서 접었다 펼칩니다.
// 접힌 구역은 '제목 · 지금 값 요약 · ⌄' 한 줄로 보입니다(예: 자동 삽화  켜짐 · 초안만 저장  ⌄).
// 처음에는 모두 접혀 있고, 펼친 구역은 기억해 두었다가 다음에도 펼쳐 보여 줍니다(기기마다 같게 설정 파일에 저장).
// 원본 section() 구조와 저장 동작은 그대로 두고, 속성(data-plus-fold)과 CSS로만 숨깁니다.

const KEY='autopic2_folds'; // {open:[구역 제목…]} · {all:true}면 모두 펼침(테스트용)
const SKIP=new Set(['먼저 준비할 것']); // 준비가 안 됐을 때 꼭 보여야 하는 구역
const NO_SUM=title=>title==='메인 프롬프트'||/\bUC\b/.test(title); // 긴 프롬프트 글은 잘려서 쓸모없으니 요약을 비움
const CSS=`
.ap2-section[data-plus-fold]{padding:0 16px;border:1px solid var(--ap2-line)}
.ap2-section[data-plus-fold=open]{padding-bottom:12px}
.ap2-section[data-plus-fold]>.ap2-section-head{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;column-gap:10px;grid-template-rows:52px auto;align-content:start;min-height:52px;margin:0;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent}
.ap2-section[data-plus-fold]>.ap2-section-head:focus-visible{outline:2px solid var(--ap2-fg);outline-offset:-2px;border-radius:12px}
.ap2-section[data-plus-fold]>.ap2-section-head>h3{grid-column:1}
.ap2-section[data-plus-fold]>.ap2-section-head>p{grid-column:1/-1;margin:-8px 0 12px}
.ap2-plus-fold-sum{grid-column:2;min-width:0;text-align:right;color:var(--ap2-muted);font-size:.82em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ap2-plus-fold-chev{grid-column:3;color:var(--ap2-muted)!important;font-size:.8em;transition:transform .15s}
.ap2-section[data-plus-fold=open] .ap2-plus-fold-chev{transform:rotate(180deg)}
.ap2-section[data-plus-fold=open]>.ap2-section-head>.ap2-plus-fold-sum{visibility:hidden}
.ap2-section[data-plus-fold=closed]>.ap2-section-head>p{display:none}
.ap2-section[data-plus-fold=closed]>:not(.ap2-section-head){display:none!important}
:is(#ap2-settings,.ap2-studio) details.ap2-group{border:1px solid var(--ap2-line)}
`;
function addStyle(){if(document.getElementById('ap2-plus-fold-css'))return;const style=document.createElement('style');style.id='ap2-plus-fold-css';style.textContent=CSS;document.head.append(style);}

const ctx=()=>{try{return SillyTavern.getContext();}catch{return null;}};
function stored(){const v=ctx()?.extensionSettings?.[KEY];return v&&typeof v==='object'?v:{};}
function isOpen(title){const v=stored();return v.all===true||(Array.isArray(v.open)&&v.open.includes(title));}
function remember(title,open){
    const c=ctx();if(!c?.extensionSettings)return;const v=stored();if(v.all===true)return;
    const set=new Set(Array.isArray(v.open)?v.open:[]);open?set.add(title):set.delete(title);
    c.extensionSettings[KEY]={open:[...set]};c.saveSettingsDebounced?.();
}

// 지금 값 요약: 스위치(켜짐/꺼짐) · 고른 칩·세그먼트 · 선택 칸 · 프리셋 이름 · 글 칸 앞부분 · 숫자 칸 · 버튼 이름
const clip=(text,n=24)=>{text=String(text??'').replace(/\s+/g,' ').trim();return text.length>n?`${text.slice(0,n)}…`:text;};
function summarize(box){
    if(NO_SUM(titleOf(box)))return '';
    const parts=[],add=text=>{text=clip(text);if(text&&!parts.includes(text))parts.push(text);};
    for(const node of box.querySelectorAll('input[role=switch], [aria-checked=true], [aria-pressed=true].ap2-segment, select, .ap2-plus-chooser-name, textarea, input[type=number], .ap2-summary-row, .ap2-quick .ap2-button')){
        if(parts.length>=3)break;
        const off=node.closest('[hidden], .ap2-plus-fold-sum, .ap2-section-head');if(off&&box.contains(off))continue; /* 안 보이는 탭에 있어도 요약은 만듦 */
        if(node.matches('input[role=switch]'))add(node.checked?'켜짐':'꺼짐');
        else if(node.matches('select'))add(node.selectedOptions[0]?.textContent);
        else if(node.matches('textarea'))add(node.value||'비어 있음');
        else if(node.matches('input[type=number]')){const label=node.closest('.ap2-field')?.querySelector('.ap2-field-label')?.textContent;add(label?`${clip(label,10)} ${node.value}`:node.value);}
        else if(node.matches('.ap2-summary-row'))add(node.querySelector(':scope > :nth-child(2)')?.textContent||node.textContent);
        else add(node.children.length?[...node.childNodes].map(n=>n.textContent).join(' '):node.textContent); /* '세로' + '832×1216' 처럼 붙지 않게 */
    }
    return parts.join(' · ');
}

function titleOf(box){
    const h=box.querySelector(':scope > .ap2-section-head > h3');if(h)return h.textContent.trim();
    // '자동 삽화'처럼 머리 자리에 스위치를 둔 구역은 스위치 이름을 제목으로
    return box.firstElementChild?.querySelector?.('.ap2-field-label')?.textContent?.trim()??'';
}
function setup(box){
    if(box.dataset.plusFold||box.parentElement?.closest('.ap2-section'))return;
    const title=titleOf(box);if(!title||SKIP.has(title))return;
    let head=box.querySelector(':scope > .ap2-section-head');
    if(!head){head=document.createElement('header');head.className='ap2-section-head';const h=document.createElement('h3');h.textContent=title;head.append(h);box.prepend(head);}
    const sum=document.createElement('span');sum.className='ap2-plus-fold-sum';sum.setAttribute('aria-hidden','true');
    const chev=document.createElement('i');chev.className='fa-solid fa-chevron-down ap2-plus-fold-chev';chev.setAttribute('aria-hidden','true');
    head.querySelector(':scope > h3').after(sum,chev);
    head.setAttribute('role','button');head.tabIndex=0;
    const set=open=>{box.dataset.plusFold=open?'open':'closed';head.setAttribute('aria-expanded',String(open));if(!open)sum.textContent=summarize(box);};
    const toggle=()=>{const open=box.dataset.plusFold!=='open';set(open);remember(title,open);};
    head.addEventListener('click',e=>{if(e.target.closest('a, button, input, select, textarea, label'))return;toggle();});
    head.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle();}});
    const refresh=()=>{sum.textContent=summarize(box);};
    box.addEventListener('input',refresh);box.addEventListener('change',refresh);box.addEventListener('click',()=>setTimeout(refresh,0));
    set(isOpen(title));requestAnimationFrame(refresh);
}

function scan(root){for(const box of root.querySelectorAll('section.ap2-section:not([data-plus-fold])'))setup(box);}
function watch(root){
    if(root._plusFold)return;root._plusFold=true;
    let queued=false;
    new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;scan(root);});}).observe(root,{childList:true,subtree:true});
    scan(root);
}
let started=false;
export function initFoldSections(){
    if(started)return;started=true;addStyle();
    // 씬북 큰 창은 body에 바로 붙으므로 body의 바로 아래만 봅니다(채팅 화면 변화는 보지 않음).
    new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)if(node instanceof HTMLDialogElement&&node.classList.contains('ap2-studio'))watch(node);}).observe(document.body,{childList:true});
    // 확장 칸은 시작할 때 한 번 만들어지므로 찾을 때까지 잠시 기다립니다.
    let tries=0;const find=()=>{const drawer=document.getElementById('ap2-settings');if(drawer){watch(drawer);return;}if(++tries<120)setTimeout(find,500);};find();
}
