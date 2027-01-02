// 씬북+ · 인물 저장 공통 (55차) — 삽화 속 인물 · 캐릭터 카드 · 월드인포에서 가져온 인물을 같은 방식으로 저장합니다.
// - 저장된 최신 목록에 더하고, 열려 있는 인물 탭에 저장 안 된 입력이 있으면 그 입력을 지우지 않고 함께 넣습니다.
// - 같은 이름은 물어보고, 인물 100명 · 외형 프로필 10개 한도를 저장 전에 확인합니다.
import { el, chooseAction } from '../ui.mjs';
import { groupByFolder } from './character-folders.mjs';

export const PEOPLE_MAX=100,LOOKS_MAX=10;
const LABEL={account:'계정 전체',character:'현재 캐릭터',chat:'현재 채팅'};
export const scopeLabel=where=>LABEL[where]??where;
export const scopeChoices=api=>[...(api.visualCharacterKey()?['character']:[]),...(api.hasChat()?['chat']:[]),'account'].map(where=>[where,LABEL[where]]);
// 이 채팅에서 지금 쓰는 목록을 먼저 고릅니다: 채팅 전용 목록이 있으면 채팅, 아니면 캐릭터, 그룹 채팅은 채팅.
export const defaultScope=api=>api.visualScope()==='chat'?'chat':scopeChoices(api)[0][0];
// 저장해도 지금 채팅에서는 안 보이는 범위면 그 까닭.
export function hiddenNote(api,where){
    const rank={chat:0,character:1,account:2},now=api.visualScope();
    return rank[where]>rank[now]?`이 채팅은 ${LABEL[now]} 목록을 쓰고 있어, ${LABEL[where]}에 저장한 인물은 이 채팅에 나오지 않습니다.`:'';
}

// 이름 없는 칸 때문에 다른 인물까지 저장되지 않던 문제: 이름 없는 새 칸은 빼고, 이름을 지우고 다시 적는 중인 인물은 저장된 이름으로 둡니다.
// 이름이 겹치면 겹치게 적은 인물만 미룹니다(67차): 저장된 적이 있으면 이름만 저장된 것으로 두고(나머지 고친 값은 저장), 새 인물이면 아직 넣지 않습니다.
// 돌려주는 값 {library: 저장할 목록, held: [{id, name(적은 이름), old(저장된 이름, 없으면 ''), cleared(그 이름의 주인이 이름을 지운 칸)}]}
const nameOf=item=>String(item?.name??'').trim();
export function plusNamed(drafts,saved=[]){
    const old=new Map(saved.map(x=>[x.id,nameOf(x)])),was=item=>old.get(item.id)??'',late=new Set(),held=[];
    // 미룬 인물은 저장된 이름을 그대로 쓰므로, 그 이름을 새로 적은 인물이 있으면 그 인물도 미룹니다. 더 미룰 것이 없을 때까지 봅니다.
    for(let more=true;more;){
        more=false;const owner=new Map();
        for(const item of drafts){const name=nameOf(item)&&!late.has(item)?nameOf(item):was(item);if(name&&(name===was(item)||!nameOf(item)))owner.set(name,item);}
        for(const item of drafts){
            const name=nameOf(item);if(!name||late.has(item)||owner.get(name)===item)continue;
            if(!owner.has(name)){owner.set(name,item);continue;}
            late.add(item);held.push({id:item.id,name,old:was(item),cleared:!nameOf(owner.get(name))});more=true;break;
        }
    }
    return{library:drafts.flatMap(item=>{const name=nameOf(item)&&!late.has(item)?item.name:was(item);return name?[name===item.name?item:{...item,name}]:[];}),held};
}
export const heldError=held=>held.length?new Error(`“${held[0].name}” 이름이 겹쳐 ${held.length>1?`${held.length}명은`:'그 인물은'} ${held.every(x=>x.old)?'이름을 ':''}저장하지 않았습니다. 다른 이름을 적어 주세요.`):null;
// 겹친 이름 칸 바로 아래에 까닭을 적습니다. 저장할 때마다 새로 맞춥니다.
export function showHeld(list,held,drafts){
    if(!document.getElementById('ap2-plus-held-css')){const style=document.createElement('style');style.id='ap2-plus-held-css';style.textContent='.ap2-plus-held{margin:-4px 2px 10px;color:var(--ap2-danger);font-weight:600;font-size:.92em;overflow-wrap:anywhere}details.ap2-character[data-plus-held]>summary{color:var(--ap2-danger)}details.ap2-character[data-plus-held] input.ap2-plus-held-input{border-color:var(--ap2-danger)!important;box-shadow:0 0 0 1px var(--ap2-danger)!important}';document.head.append(style);}
    const by=new Map(held.map(x=>[x.id,x]));
    for(const [i,card]of[...list.querySelectorAll(':scope>details.ap2-character')].entries()){
        const why=by.get(drafts[i]?.id),label=card.querySelector(':scope>.ap2-field'),input=label?.querySelector('input');let note=card.querySelector(':scope>.ap2-plus-held');
        if(!why){note?.remove();card.removeAttribute('data-plus-held');input?.classList.remove('ap2-plus-held-input');input?.removeAttribute('aria-invalid');continue;}
        const text=why.cleared?`이름을 지운 인물이 아직 “${why.name}” 이름으로 저장돼 있습니다. 그 인물의 새 이름을 먼저 적거나, 여기에 다른 이름을 적어 주세요.`:`이미 있는 이름입니다. ${why.old?`지금은 “${why.old}” 이름으로 저장돼 있으니 다른 이름을 적어 주세요.`:'다른 이름을 적으면 저장됩니다.'}`;
        if(!note){note=el('p','ap2-plus-held');note.setAttribute('role','alert');label.after(note);}
        if(note.textContent!==text)note.textContent=text;card.setAttribute('data-plus-held','');input?.classList.add('ap2-plus-held-input');input?.setAttribute('aria-invalid','true');
    }
}

// 저장하지 못한 입력이 남은 인물 탭은 다시 그려지지 않아, 그사이 다른 창에서 바꾼 목록을 모른 채 옛 목록으로 덮었습니다(63차).
// 저장하기 직전에 부릅니다. seen: 이 화면이 마지막으로 본 저장 목록, saved: 지금 저장된 목록.
// 다른 창에서 더한 인물은 넣고, 이 화면에서 손대지 않은 인물은 바뀐 값으로 바꾸거나 뺍니다. 이 화면에서 고친 인물은 그대로 둡니다.
const flat=x=>JSON.stringify([...['name','appearance','outfit','negative','folder'].map(k=>String(x[k]??'').trim()),!!x.player,(x.profiles??[]).map(p=>['id','name','appearance','outfit','condition'].map(k=>String(p[k]??'').trim()))]);
export const samePerson=(a,b)=>!!a&&!!b&&flat(a)===flat(b);
export function plusCatchUp(drafts,seen,saved){
    const was=new Map(seen.map(x=>[x.id,flat(x)])),now=new Map(saved.map(x=>[x.id,x])),mine=new Set(drafts.map(x=>x.id));let changed=false;
    const next=drafts.flatMap(item=>{
        if(was.get(item.id)!==flat(item))return[item];
        const other=now.get(item.id);if(other&&flat(other)===flat(item))return[item];
        changed=true;return other?[structuredClone(other)]:[];
    });
    for(const item of saved)if(!was.has(item.id)&&!mine.has(item.id)){next.push(structuredClone(item));changed=true;}
    return changed?next:null;
}

const pages=()=>[...document.querySelectorAll('.ap2-page[data-page="characters"]')].filter(x=>x.isConnected&&!x.dataset.replaced&&x.dataset.stale!=='true');
// change(목록) → {library, people}: 바꾼 목록과, 그중 새로 넣거나 바꾼 인물들. null이면 저장하지 않습니다.
async function commit({api,where,contextKey,start,change}){
    if(contextKey!==api.contextKey())throw new Error('채팅이 바뀌어 인물을 저장하지 않았습니다. 그 채팅에서 다시 해 주세요.');
    for(const page of pages()){page.flush?.(); /* 아직 저장 전인 입력을 먼저 저장 */if(page._plusDrafting?.())page.dataset.dirty='true'; /* 이름을 아직 안 적은 칸이 사라지지 않게 */}
    const base=api.visualSettings(where),made=change(start==='fresh'?[]:structuredClone(base.library??[]));if(!made)return 0;
    if(made.library.length>PEOPLE_MAX)throw new Error(`${LABEL[where]}의 인물은 ${PEOPLE_MAX}명까지입니다. ${made.library.length-PEOPLE_MAX}명이 넘습니다. 몇 명을 빼고 다시 해 주세요.`);
    // 저장 안 된 입력이 있는 인물 탭은 다시 그려지지 않으므로, 그 화면의 목록에도 같은 인물을 넣습니다.
    const live=pages().filter(x=>x.dataset.dirty==='true'&&x.dataset.plusScope===where&&x.dataset.contextKey===contextKey);
    await api.saveVisual({...base,library:groupByFolder(made.library)},where,contextKey);
    for(const page of live)if(page.isConnected&&!page.dataset.replaced)page._plusMerge?.(structuredClone(made.people));
    return made.people.length;
}
// 이 범위에 자기 목록이 없으면 새 목록으로 시작할지, 지금 빌려 쓰는 목록에 더할지 묻습니다.
async function startWith(api,where,names){
    if(where==='account'||api.hasVisualOverride(where))return'own';
    return askStart(`${LABEL[where]}에 저장`,api,where,names);
}
// 자기 목록이 없는 범위에 처음 넣을 때. 어느 쪽을 골라도 새 목록이 생기고 원래 목록은 그대로이므로, 단추에는 그 결과(누가 들어가는지)를 적습니다(67차).
// names: 넣을 인물 이름들, move: 다른 범위에서 옮겨 오는지(그때는 원래 목록에서 빠지므로 '그대로'라고 하지 않음)
export async function askStart(title,api,where,names,move=false){
    const from=where==='chat'&&api.hasVisualOverride('character')?'현재 캐릭터':'계정 전체',now=api.visualSettings(where).library??[],count=now.length,more=names.filter(name=>!now.some(x=>x.name===name)).length,own=where==='chat'?'이 채팅':'이 캐릭터',who=names.length>1?`이 ${names.length}명`:'이 인물';
    if(!count)return'merge';
    return chooseAction(title,`${own} 전용 인물 목록을 새로 만듭니다. 지금 쓰고 있는 ${from}의 ${count}명도 함께 담을까요?${move?'':' 원래 목록은 그대로입니다.'}`,[['fresh',`${who}만`],['merge',!more?`${count}명 모두`:more<names.length?`${count}명 + 새로 ${more}명`:`${count}명 + ${who}`,true]]);
}
const keep=x=>({appearance:x.appearance??'',outfit:x.outfit??'',negative:x.negative??''});
/**
 * people: [{name, appearance, outfit, negative, folder?, player?}]. 돌려주는 값: 저장한 인원. 그만두면 0.
 * clash: 같은 이름일 때 'ask'(묻기) | 'skip'(건너뛰기) | 'over'(덮어쓰기: 외형 · 복장 · UC만 바꾸고 다른 외형 · 폴더는 그대로)
 */
export async function savePeople({api,people,where,contextKey=api.contextKey(),clash='ask',start=null}){
    const named=people.map(x=>({...x,name:String(x.name??'').trim()}));
    if(named.some(x=>!x.name))throw new Error('인물 이름을 적어 주세요.');
    start??=await startWith(api,where,named.map(x=>x.name));if(!start)return 0;
    const now=start==='fresh'?[]:api.visualSettings(where).library??[],same=named.filter(x=>now.some(y=>y.name===x.name));
    if(same.length&&clash==='ask'){
        const old=now.find(x=>x.name===same[0].name),short=text=>String(text||'없음').slice(0,160);
        clash=await chooseAction('같은 이름의 인물',same.length===1
            ?`${LABEL[where]}에 “${old.name}”이 이미 있습니다. 지금 저장된 외형: ${short(old.appearance)} / 복장: ${short(old.outfit)}. 덮어쓰면 외형 · 복장 · 제외 요소만 바뀝니다. 다른 이름으로 저장하려면 취소하고 이름을 바꿔 주세요.`
            :`${LABEL[where]}에 이름이 같은 인물이 ${same.length}명 있습니다: ${same.slice(0,6).map(x=>x.name).join(', ')}${same.length>6?` 외 ${same.length-6}명`:''}. 어떻게 할까요?`,
            [...(same.length<named.length||same.length>1?[['skip','건너뛰기']]:[]),['over','덮어쓰기',true]]);
        if(!clash)return 0;
    }
    return commit({api,where,contextKey,start,change:library=>{
        const done=[];
        for(const person of named){
            const at=library.findIndex(x=>x.name===person.name);
            if(at>=0){if(clash!=='over')continue;library[at]={...library[at],...keep(person)};done.push(library[at]);}
            else{const made={id:crypto.randomUUID(),name:person.name.slice(0,100),...keep(person),player:!!person.player,profiles:[],...(person.folder?{folder:person.folder}:{})};library.push(made);done.push(made);}
        }
        return done.length?{library,people:done}:null;
    }});
}
// 전용 목록이 없는 범위에 외형을 더할 때: 그 인물이 실제로 있는 목록에 더할지, 전용 목록을 새로 만들지 묻습니다. (70차: 전에는 묻지 않고 목록 전체를 복사했음)
async function lookWhere(api,where,name){
    if(where==='account'||api.hasVisualOverride(where))return{where};
    const home=where==='chat'&&api.hasVisualOverride('character')?'character':'account',count=(api.visualSettings(where).library??[]).length,own=where==='chat'?'이 채팅':'이 캐릭터';
    const pick=await chooseAction(`${LABEL[where]}에 저장`,[`${own} 전용 인물 목록은 아직 없고, “${name}”은(는) ${LABEL[home]} 목록에 있습니다. 거기에 외형을 추가할까요?`,`전용 목록을 새로 만들면 ${where==='chat'?'이 채팅':'이 캐릭터의 채팅'}에서는 그 목록의 인물만 씁니다.`,hiddenNote(api,home)].filter(Boolean).join(' '),
        [['fresh',`전용 목록: “${name}”만`],...(count>1?[['merge',`전용 목록: ${count}명 모두`]]:[]),['home',`${LABEL[home]}에 추가`,true]]);
    return pick?{where:pick==='home'?home:where,alone:pick==='fresh'}:null;
}
// 있는 인물의 다른 외형 프로필로 추가. 프로필에는 제외 요소(UC) 칸이 없습니다. 돌려주는 값: 저장한 범위. 그만두면 ''.
export async function saveLook({api,name,look,where,contextKey=api.contextKey()}){
    const title=String(look.name??'').trim();if(!title)throw new Error('프로필 이름을 적어 주세요.');
    const place=await lookWhere(api,where,name);if(!place)return'';where=place.where;
    const done=await commit({api,where,contextKey,start:'merge',change:all=>{
        const library=place.alone?all.filter(x=>x.name===name):all,person=library.find(x=>x.name===name);if(!person)throw new Error(`${LABEL[where]}에 “${name}”이 없습니다.`);
        person.profiles??=[];if(person.profiles.length>=LOOKS_MAX)throw new Error(`“${name}”의 외형 프로필이 이미 ${LOOKS_MAX}개입니다. 인물 탭에서 하나를 지우고 다시 해 주세요.`);
        person.profiles.push({id:crypto.randomUUID(),name:title.slice(0,100),condition:String(look.condition??'').trim(),appearance:look.appearance??'',outfit:look.outfit??''});
        return{library,people:[person]};
    }});
    return done?where:'';
}
