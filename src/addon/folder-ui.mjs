// 씬북+ · 폴더 공통 조각 (인물 탭 · 프리셋 고르기 창에서 같이 씁니다)
// - askFolder: 폴더 고르기 창. 있는 폴더를 누르거나 새 이름을 적고, 폴더에서 빼기도 할 수 있습니다.
// - askText: 이름 한 줄 묻는 작은 창(폴더 이름 바꾸기 등).
// - folderHeader: 접고 펴는 폴더 머리 줄(▸ 이름 · 개수 · ★ · ⋯).
import { el, button, iconButton, modal, actionMenu, notice } from '../ui.mjs';

export const FOLDER_MAX=60;
export const cleanFolder=value=>String(value??'').replace(/\s+/g,' ').trim().slice(0,FOLDER_MAX);

const CSS=`
.ap2-plus-folder-head{display:flex;align-items:center;gap:6px;min-width:0;margin:6px 0 0;padding:2px 4px 2px 2px;border-radius:12px}
.ap2-plus-folder-toggle{all:unset;box-sizing:border-box;flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:38px;padding:4px 8px;border-radius:10px;cursor:pointer;font-weight:700}
.ap2-plus-folder-toggle:focus-visible{outline:2px solid var(--ap2-fg)}
.ap2-plus-folder-toggle>i{flex:none;width:1em;text-align:center;opacity:.7;transition:transform .15s}
.ap2-plus-folder-toggle[aria-expanded=true]>i.ap2-plus-folder-caret{transform:rotate(90deg)}
.ap2-plus-folder-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ap2-plus-folder-count{flex:none;font-weight:400;font-size:.85em;opacity:.6}
.ap2-plus-folder-head>.ap2-icon-button,.ap2-plus-folder-head>.ap2-action-menu,.ap2-plus-folder-head>input{flex:none}
.ap2-plus-folder-head>.ap2-action-menu>.ap2-menu-trigger{background:none!important}
.ap2-plus-folder-head>.ap2-action-menu>.ap2-menu-trigger[aria-expanded=true]{background:var(--ap2-2)!important}
.ap2-plus-folder-star{background:none!important}.ap2-plus-folder-star i{opacity:.35}.ap2-plus-folder-star[aria-pressed=true] i{color:#f5b301!important;opacity:1}
.ap2-plus-folder-tick{background:none!important}.ap2-plus-folder-tick i{font-size:1.15em}.ap2-plus-folder-tick[aria-pressed=false] i{opacity:.55}
.ap2-plus-folder-pick .ap2-body{display:flex;flex-direction:column;gap:10px}
.ap2-plus-folder-list{display:flex;flex-wrap:wrap;gap:6px}
.ap2-plus-folder-list>.ap2-button[aria-current=true]{outline:1.5px solid var(--ap2-fg);outline-offset:-1.5px}
.ap2-plus-folder-input{box-sizing:border-box;width:100%;min-height:40px;padding:0 12px;border-radius:12px;border:1px solid var(--ap2-line);background:var(--ap2-1);color:inherit;font:inherit}
`;
export function addFolderStyle(){if(document.getElementById('ap2-plus-folder-css'))return;const style=document.createElement('style');style.id='ap2-plus-folder-css';style.textContent=CSS;document.head.append(style);}

function textInput(placeholder,value=''){
    const input=el('input','ap2-plus-folder-input');input.placeholder=placeholder;input.value=value;input.setAttribute('aria-label',placeholder);
    // 원본 칸들의 '바꾸면 바로 저장' 신호로 번지지 않게
    for(const type of ['input','change'])input.addEventListener(type,e=>e.stopPropagation());
    return input;
}

// 폴더 고르기. 고른 폴더 이름(''는 폴더에서 빼기)으로, 닫으면 null로 끝납니다.
export function askFolder({title='폴더로 옮기기',subtitle='',folders=[],current=null}={}){
    addFolderStyle();
    return new Promise(resolve=>{
        let result=null;
        const {dialog,body}=modal(title,subtitle);dialog.classList.add('ap2-plus-center','ap2-plus-folder-pick');
        const done=value=>{result=value;dialog.close();};
        if(folders.length){
            body.append(el('p','ap2-muted','있는 폴더'));
            const list=el('div','ap2-plus-folder-list');
            for(const name of folders){const b=button(name,()=>done(name),false,'fa-folder');if(name===current)b.setAttribute('aria-current','true');list.append(b);}
            body.append(list);
        }
        const input=textInput('새 폴더 이름');
        const create=()=>{const name=cleanFolder(input.value);if(!name){notice('폴더 이름을 입력하세요.',true);input.focus();return;}done(name);};
        input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();create();}});
        body.append(el('p','ap2-muted','새 폴더'),input);
        const footer=el('footer','ap2-footer ap2-footer-wrap');
        footer.append(button('취소',()=>dialog.close()));
        if(current)footer.append(button('폴더에서 빼기',()=>done(''),false,'fa-folder-minus'));
        footer.append(button('새 폴더로',create,true,'fa-folder-plus'));
        dialog.append(footer);
        dialog.addEventListener('close',()=>resolve(result),{once:true});
        if(!folders.length)requestAnimationFrame(()=>input.focus());
    });
}

// 이름 한 줄 묻기. 적은 값(앞뒤 공백 정리)으로, 닫으면 null로 끝납니다.
export function askText({title,label='이름',value='',confirm='바꾸기'}){
    addFolderStyle();
    return new Promise(resolve=>{
        let result=null;
        const {dialog,body}=modal(title);dialog.classList.add('ap2-plus-center','ap2-plus-folder-pick');
        const input=textInput(label,value);body.append(input);
        const ok=()=>{const next=cleanFolder(input.value);if(!next){notice(`${label}을 입력하세요.`,true);input.focus();return;}result=next;dialog.close();};
        input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ok();}});
        const footer=el('footer','ap2-footer');footer.append(button('취소',()=>dialog.close()),button(confirm,ok,true,'fa-check'));dialog.append(footer);
        dialog.addEventListener('close',()=>resolve(result),{once:true});
        requestAnimationFrame(()=>{input.focus();input.select();});
    });
}

// 폴더 머리 줄. open: 펼쳐 있는지, onToggle(): 접기/펴기,
// star: {on, toggle} (없으면 ★ 없음), menu: actionMenu 항목들, tick: {checked, indeterminate, change(on)} (고르기 모드)
export function folderHeader({name,count,open,onToggle,star=null,menu=[],tick=null,className=''}){
    addFolderStyle();
    const head=el('div',`ap2-plus-folder-head ${className}`.trim());head.dataset.folder=name;
    if(tick){
        // 테마가 체크 칸을 바꿔 칠하므로 아이콘으로 그립니다(□ · ☑ · ⊟).
        const box=iconButton(`${name} 폴더 전체 ${tick.checked?'풀기':'고르기'}`,tick.checked?'fa-square-check':tick.indeterminate?'fa-square-minus':'fa-square',()=>tick.change(!tick.checked));
        box.classList.add('ap2-plus-folder-tick');box.setAttribute('aria-pressed',String(!!tick.checked));if(!tick.checked&&!tick.indeterminate)box.querySelector('i')?.classList.replace('fa-solid','fa-regular');
        head.append(box);
    }
    const toggle=el('button','ap2-plus-folder-toggle');toggle.type='button';toggle.setAttribute('aria-expanded',String(!!open));
    const caret=el('i','fa-solid fa-chevron-right ap2-plus-folder-caret'),icon=el('i',`fa-solid ${open?'fa-folder-open':'fa-folder'}`);
    toggle.append(caret,icon,el('span','ap2-plus-folder-name',name),el('span','ap2-plus-folder-count',String(count)));
    toggle.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();onToggle();});
    head.append(toggle);
    if(star){const s=iconButton(star.on?'폴더 즐겨찾기에서 빼기':'폴더 즐겨찾기','fa-star',()=>star.toggle());s.classList.add('ap2-plus-folder-star');s.setAttribute('aria-pressed',String(!!star.on));head.append(s);}
    if(menu.length)head.append(actionMenu(menu,`${name} 폴더 메뉴`,{compact:true}));
    return head;
}
