// 씬북+ · 인물 탭: 고르기 · 폴더 · 다른 범위로 보내기 · 여러 명 삭제
// - [고르기]를 누르면 인물마다 체크 칸이 생기고, 위에 붙는 바에서 전체 선택 · 폴더로 · 다른 범위로 · 삭제를 합니다.
// - 폴더: 인물의 folder 이름. 같은 폴더 인물은 붙어서 보이고, 폴더 머리 줄로 접고 펴며 ⋯에서 폴더째 보내거나 지웁니다.
// - 다른 범위로: 받는 범위의 목록에 더합니다(복사 · 이동). 같은 이름이 있으면 덮어쓸지 건너뛸지 묻습니다.
// 원본 인물 탭(characters-ui.mjs)은 그대로 그리고, 다 그린 뒤 이 파일이 폴더 머리 줄과 체크 칸을 덧붙입니다.
import { el, button, actionMenu, chooseAction, confirmAction, notice } from '../ui.mjs';
import { askStart } from './people-store.mjs';
import { askFolder, askText, folderHeader, cleanFolder, addFolderStyle } from './folder-ui.mjs';

const CSS=`
.ap2-plus-cbar{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 10px;padding:8px;border-radius:14px;background:var(--ap2-surface-solid,var(--ap2-1));box-shadow:0 2px 10px rgba(0,0,0,.12)}
.ap2-plus-cbar>.ap2-plus-cbar-count{flex:1 1 100%;margin:0 4px;font-weight:700}
.ap2-plus-cbar>.ap2-button,.ap2-plus-cbar>.ap2-action-menu{flex:none}
.ap2-plus-cselect .ap2-stack>details.ap2-character>summary{cursor:pointer;justify-content:flex-start}
.ap2-plus-cselect .ap2-stack>details.ap2-character>summary::after{margin-left:auto}
.ap2-plus-ctick{margin:0;font-size:1.15em;pointer-events:none}
.ap2-plus-ctick.fa-regular{opacity:.55}
.ap2-plus-cselect .ap2-stack>details.ap2-character[data-plus-picked=true]{outline:1.5px solid var(--ap2-fg);outline-offset:-1.5px}
.ap2-stack>.ap2-plus-folder-head{margin:0 0 8px;background:var(--ap2-1)}
.ap2-stack>details.ap2-character.ap2-plus-in-folder{margin-left:14px}
.ap2-plus-cgroup{margin:14px 4px 8px;font-size:.85em;opacity:.7}
`;
function addStyle(){addFolderStyle();if(document.getElementById('ap2-plus-cfolder-css'))return;const style=document.createElement('style');style.id='ap2-plus-cfolder-css';style.textContent=CSS;document.head.append(style);}

// '로/으로': 받침이 있으면(ㄹ 빼고) '으로'
export const ro=word=>{const c=String(word).trim().slice(-1).charCodeAt(0)-0xac00;return c>=0&&c<11172&&c%28&&c%28!==8?'으로':'로';};
const closed=new Set(); // 접어 둔 폴더(탭을 다시 그려도 유지)
const state={selecting:false,picked:new Set()};
const folderOf=item=>cleanFolder(item?.folder);
// 같은 폴더끼리 붙게: 폴더는 처음 나온 순서, 폴더 없는 인물은 맨 아래. 폴더 안 순서는 그대로.
export function groupByFolder(items,fresh=null){
    const top=fresh?.size?items.filter(x=>fresh.has(x.id)&&!folderOf(x)):[];if(top.length)return[...top,...groupByFolder(items.filter(x=>!top.includes(x)))]; /* 방금 추가해 아직 적는 중인 인물은 맨 위(66차) */
    const names=[...new Set(items.map(folderOf).filter(Boolean))];
    return[...names.flatMap(name=>items.filter(x=>folderOf(x)===name)),...items.filter(x=>!folderOf(x))];
}
const sameOrder=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);

/**
 * page: 인물 탭, list: 인물 카드 목록 칸, toolbar: 위 버튼 줄
 * get(): 지금 인물 목록(drafts), set(next,undo=true): 목록 바꾸고 다시 그리기(바로 저장)
 * api · scope(지금 고치는 범위) · choices([[범위,이름]]) · contextKey
 */
export function characterTools(page,list,{get,set,api,scope,choices,contextKey,toolbar,fresh=null}){
    addStyle();
    // 고르는 중인지 · 고른 인물은 탭이 다시 그려져도(다른 범위에 저장한 뒤 등) 이어 갑니다.
    const picked=state.picked;let busy=false;
    const label=where=>choices.find(([w])=>w===where)?.[1]??where;
    const targets=choices.filter(([where])=>where!==scope);
    const own=scope==='account'||api.hasVisualOverride(scope); /* 이 범위에 따로 저장한 목록이 있는지 */

    const pick=button('고르기',()=>{state.selecting=!state.selecting;if(!state.selecting)picked.clear();decorate();},false,'fa-list-check');
    toolbar.append(pick);
    const bar=el('div','ap2-plus-cbar');bar.hidden=true;toolbar.after(bar);

    // 다른 범위로 보내기(복사 · 이동)
    async function send(items,where,move){
        if(!items.length)throw new Error('보낼 인물을 골라 주세요.');
        const name=label(where),base=api.visualSettings(where);
        let target=structuredClone(base.library??[]),lent=false; /* lent: 빌려 쓰던 목록을 담아 새로 만드는 중 */
        if(where!=='account'&&!api.hasVisualOverride(where)){
            const how=await askStart(`${name}${ro(name)} 보내기`,api,where,items.map(x=>x.name),move);
            if(!how)return;if(how==='fresh')target=[];else lent=true;
        }
        const same=(a,b)=>lent&&JSON.stringify(a)===JSON.stringify(b); /* 담은 목록에 이미 똑같이 들어 있음: 묻지 않고 넣은 것으로 */
        const clash=items.filter(x=>target.some(t=>t.name===x.name&&!same(t,x)));
        let overwrite=false;
        if(clash.length){
            const list=clash.slice(0,6).map(x=>x.name).join(', ')+(clash.length>6?` 외 ${clash.length-6}명`:'');
            const how=await chooseAction('같은 이름의 인물',`${name}에 이름이 같은 인물이 ${clash.length}명 있습니다: ${list}. 어떻게 할까요?`,[['skip','건너뛰기'],['over','덮어쓰기',true]]);
            if(!how)return;overwrite=how==='over';
        }
        const sent=[];
        for(const item of items){
            const copy=structuredClone(item),at=target.findIndex(t=>t.name===item.name);
            if(at>=0&&same(target[at],item)){sent.push(item.id);continue;}
            if(at>=0){if(!overwrite)continue;copy.id=target[at].id;target[at]=copy;}
            else{if(target.some(t=>t.id===copy.id))copy.id=crypto.randomUUID();target.push(copy);}
            sent.push(item.id);
        }
        if(target.length>100)throw new Error(`${name}의 인물이 100명을 넘습니다(${target.length}명). 몇 명을 지우고 다시 해 주세요.`);
        if(!sent.length){notice('보낸 인물이 없습니다(모두 건너뜀).');return;}
        // 모두 옮기면 이 범위에 빈 목록이 남아 위 목록을 가립니다(등록한 인물 없이 그려짐) → 이 범위 설정을 해제합니다. (50차)
        const empties=move&&scope!=='account'&&get().every(x=>sent.includes(x.id));let release=empties;
        if(empties){
            const upper=scope==='chat'&&(where==='character'||api.hasVisualOverride('character'))?'character':'account',mine=api.visualSettings(scope),above=api.visualSettings(upper);
            if(['world','direction','playerMode'].some(key=>(mine[key]??'')!==(above[key]??''))){
                const how=await chooseAction('이 범위의 세계관 · 연출',`모두 옮기면 ${label(scope)}에는 인물이 남지 않습니다. 여기에 따로 적은 세계관 · 연출 · 플레이어 설정은 어떻게 할까요?`,[['keep',`남기기 (${label(scope)}은 인물 없이 그림)`],['release','함께 해제',true]]);
                if(!how)return;release=how==='release';
            }
        }
        if(move)page.dataset.dirty='true'; /* 받는 범위 저장 신호로 이 탭이 다시 그려지기 전에 지금 목록에서 뺍니다 */
        await api.saveVisual({...base,library:target},where,contextKey);
        if(release&&get().every(x=>sent.includes(x.id))){ /* 묻는 사이 더해진 인물이 있으면 해제하지 않음 */
            for(const id of sent)picked.delete(id);page.dataset.dirty='false';
            await api.resetVisual(scope,contextKey);
            notice(`${sent.length}명을 ${name}${ro(name)} 옮겼습니다. ${label(scope)}의 빈 목록은 해제해, 이제 ${label(api.visualScope())}의 인물을 씁니다.`);return;
        }
        if(move){for(const id of sent)picked.delete(id);set(get().filter(x=>!sent.includes(x.id)));}
        notice(`${sent.length}명을 ${name}${ro(name)} ${move?'옮겼습니다':'복사했습니다'}.${sent.length<items.length?` (${items.length-sent.length}명은 건너뜀)`:''}`);
    }
    const sendItems=items=>targets.flatMap(([where,name])=>[
        {label:`${name}${ro(name)} 복사`,icon:'fa-copy',run:()=>send(items(),where,false)},
        ...(own?[{label:`${name}${ro(name)} 이동`,icon:'fa-arrow-right-arrow-left',run:()=>send(items(),where,true)}]:[]),
    ]);
    const chosen=()=>get().filter(x=>picked.has(x.id));
    const folders=()=>[...new Set(get().map(folderOf).filter(Boolean))];
    async function toFolder(items,current=null){
        if(!items.length)throw new Error('인물을 골라 주세요.');
        const next=await askFolder({title:'폴더로 옮기기',subtitle:`${items.length}명`,folders:folders(),current});
        if(next===null)return;
        const ids=new Set(items.map(x=>x.id));
        set(groupByFolder(get().map(x=>ids.has(x.id)?{...x,folder:next}:x)));
        if(next)closed.delete(next);
        notice(next?`${items.length}명을 “${next}” 폴더에 넣었습니다.`:`${items.length}명을 폴더에서 뺐습니다.`);
    }
    async function remove(items,what){
        if(!items.length)throw new Error('지울 인물을 골라 주세요.');
        if(!await confirmAction('인물 삭제',`${what} ${items.length}명을 삭제할까요? 되돌리기로 다시 살릴 수 있습니다.`))return;
        const ids=new Set(items.map(x=>x.id));for(const id of ids)picked.delete(id);
        set(get().filter(x=>!ids.has(x.id)));notice(`${items.length}명을 삭제했습니다.`);
    }

    function drawBar(){
        bar.hidden=!state.selecting;pick.lastChild.textContent=state.selecting?'고르기 끝':'고르기';
        if(!state.selecting){bar.replaceChildren();return;}
        const all=get(),every=all.length&&all.every(x=>picked.has(x.id));
        bar.replaceChildren(
            el('span','ap2-plus-cbar-count',picked.size?`${picked.size}명 고름`:'인물을 눌러 고르세요'),
            button(every?'전체 해제':'전체 선택',()=>{if(every)picked.clear();else for(const x of all)picked.add(x.id);decorate();},false,'fa-check-double'),
            button('폴더로',()=>toFolder(chosen()),false,'fa-folder'),
        );
        if(targets.length)bar.append(actionMenu(sendItems(chosen),'다른 범위로'));
        const del=button('삭제',()=>remove(chosen(),'고른 인물'),false,'fa-trash-can');del.classList.add('ap2-danger');bar.append(del);
        for(const b of bar.querySelectorAll(':scope>.ap2-button:not(:first-of-type),:scope>.ap2-action-menu>.ap2-menu-trigger'))if(!/전체/.test(b.textContent))b.disabled=!picked.size;
    }

    // 원본이 목록을 다시 그릴 때마다 폴더 머리 줄 · 체크 칸을 덧붙입니다.
    function decorate(){
        if(busy||document.body.classList.contains('ap2-plus-dragging'))return; /* 끄는 중에는 카드 순서와 목록이 잠시 달라서 놓은 뒤에. 탭을 새로 그릴 때는 화면에 붙기 전에 부르므로, 붙어 있는지는 따지지 않습니다 */
        const items=get(),cards=[...list.children].filter(n=>n.matches('details.ap2-character'));
        if(cards.length!==items.length){drawBar();return;}
        const grouped=groupByFolder(items,fresh);
        if(!sameOrder(grouped,items)){set(grouped,false);return;} /* 폴더끼리 붙여 다시 그림 */
        busy=true;
        try{
            for(const n of list.querySelectorAll(':scope>.ap2-plus-folder-head,:scope>.ap2-plus-cgroup'))n.remove();
            for(const id of [...picked])if(!items.some(x=>x.id===id))picked.delete(id);
            page.classList.toggle('ap2-plus-cselect',state.selecting);
            const any=items.some(x=>folderOf(x));
            const onTop=item=>!!fresh?.has(item.id)&&!folderOf(item);
            let last=null;
            items.forEach((item,i)=>{
                const card=cards[i],folder=folderOf(item),summary=card.querySelector(':scope>summary');
                card.dataset.plusId=item.id;card.classList.toggle('ap2-plus-in-folder',!!folder);
                if(any&&folder!==last&&!onTop(item)){
                    if(folder){
                        const members=items.filter(x=>folderOf(x)===folder),on=members.filter(x=>picked.has(x.id)).length;
                        card.before(folderHeader({name:folder,count:members.length,open:!closed.has(folder),
                            tick:state.selecting?{checked:on===members.length,indeterminate:on>0&&on<members.length,change:value=>{for(const x of members){if(value)picked.add(x.id);else picked.delete(x.id);}decorate();}}:null,
                            onToggle:()=>{if(closed.has(folder))closed.delete(folder);else closed.add(folder);decorate();},
                            menu:[
                                {label:'폴더 이름 바꾸기',icon:'fa-pen',run:async()=>{const next=await askText({title:'폴더 이름 바꾸기',label:'폴더 이름',value:folder});if(!next||next===folder)return;if(closed.delete(folder))closed.add(next);set(groupByFolder(get().map(x=>folderOf(x)===folder?{...x,folder:next}:x)));}},
                                ...sendItems(()=>get().filter(x=>folderOf(x)===folder)).map(a=>({...a,label:`폴더째 ${a.label}`})),
                                {label:'폴더 풀기 (인물은 그대로)',icon:'fa-folder-minus',run:()=>{closed.delete(folder);set(get().map(x=>folderOf(x)===folder?{...x,folder:''}:x));}},
                                {label:'폴더째 삭제',icon:'fa-trash-can',danger:true,run:()=>remove(get().filter(x=>folderOf(x)===folder),`“${folder}” 폴더의 인물`)},
                            ]}));
                    }else card.before(el('p','ap2-plus-cgroup',`폴더 없음 · ${items.filter(x=>!folderOf(x)&&!onTop(x)).length}`));
                    last=folder;
                }
                card.hidden=!!folder&&closed.has(folder);
                summary?.querySelector(':scope>.ap2-plus-ctick')?.remove();
                card.dataset.plusPicked=String(state.selecting&&picked.has(item.id));
                if(state.selecting&&summary){const on=picked.has(item.id),tick=el('i',`${on?'fa-solid fa-square-check':'fa-regular fa-square'} ap2-plus-ctick`);tick.setAttribute('aria-hidden','true');summary.prepend(tick);summary.setAttribute('aria-pressed',String(on));}else summary?.removeAttribute('aria-pressed');
            });
        }finally{observer.takeRecords();busy=false;}
        drawBar();
    }
    // 고르는 중에는 제목 줄을 누르면 펼치는 대신 고르기/풀기
    list.addEventListener('click',event=>{
        if(!state.selecting)return;
        const summary=event.target.closest('summary'),card=summary?.parentElement;
        if(!card||card.parentElement!==list||!card.matches('details.ap2-character'))return;
        event.preventDefault();const id=card.dataset.plusId;if(!id)return;
        if(picked.has(id))picked.delete(id);else picked.add(id);decorate();
    },true);
    // 새 인물은 적는 동안만 맨 위에 둡니다: 이름을 적고 접으면 '폴더 없음'의 맨 위로(67차). 이름이 비었거나 겹치면 그대로 둡니다.
    list.addEventListener('toggle',event=>{
        const card=event.target;if(card.parentElement!==list||!card.isConnected||card.open||!fresh?.size||document.body.classList.contains('ap2-plus-dragging'))return;
        const item=get()[[...list.children].filter(n=>n.matches('details.ap2-character')).indexOf(card)];if(!item||!fresh.has(item.id)||!String(item.name??'').trim())return;
        page.flush?.(); /* 방금 적은 이름을 먼저 저장해 봐야 겹치는지 압니다 */if(card.hasAttribute('data-plus-held'))return;
        fresh.delete(item.id);const items=get(),next=groupByFolder(items,fresh);if(sameOrder(next,items)){decorate();return;}
        const open=new Set(items.filter((x,i)=>[...list.querySelectorAll(':scope>details.ap2-character')][i]?.open).map(x=>x.id));
        set(next,false);[...list.querySelectorAll(':scope>details.ap2-character')].forEach((node,i)=>{if(open.has(get()[i]?.id))node.open=true;}); /* 펼쳐 둔 다른 인물은 그대로 */
        notice(`${item.name.trim()} · ‘폴더 없음’ 맨 위로 옮겼습니다.`);
    },true);
    const observer=new MutationObserver(()=>{if(!busy)decorate();});
    observer.observe(list,{childList:true});
    list.addEventListener('ap2-plus-dropped',()=>decorate());
    decorate();
}
