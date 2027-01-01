// 씬북+ · 인물 저장 공통 (55차) — 삽화 속 인물 · 캐릭터 카드 · 월드인포에서 가져온 인물을 같은 방식으로 저장합니다.
// - 저장된 최신 목록에 더하고, 열려 있는 인물 탭에 저장 안 된 입력이 있으면 그 입력을 지우지 않고 함께 넣습니다.
// - 같은 이름은 물어보고, 인물 100명 · 외형 프로필 10개 한도를 저장 전에 확인합니다.
import { chooseAction } from '../ui.mjs';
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
// 그 이름을 그사이 다른 인물이 쓰면 둘 중 누구도 버리지 않고 저장을 멈춥니다(마지막으로 저장된 목록은 그대로 · 63차).
export function plusNamed(drafts,saved=[]){
    const name=item=>String(item?.name??'').trim();
    return drafts.flatMap(item=>{
        if(name(item))return[item];
        const old=saved.find(x=>x.id===item.id);if(!name(old))return[];
        if(drafts.some(x=>x!==item&&name(x)===name(old)))throw new Error(`“${name(old)}” 이름이 겹칩니다. 이름을 지운 원래 “${name(old)}”의 새 이름을 적거나, 방금 적은 이름을 바꿔 주세요`);
        return[{...item,name:old.name}];
    });
}

// 저장하지 못한 입력이 남은 인물 탭은 다시 그려지지 않아, 그사이 다른 창에서 바꾼 목록을 모른 채 옛 목록으로 덮었습니다(63차).
// 저장하기 직전에 부릅니다. seen: 이 화면이 마지막으로 본 저장 목록, saved: 지금 저장된 목록.
// 다른 창에서 더한 인물은 넣고, 이 화면에서 손대지 않은 인물은 바뀐 값으로 바꾸거나 뺍니다. 이 화면에서 고친 인물은 그대로 둡니다.
const flat=x=>JSON.stringify([...['name','appearance','outfit','negative','folder'].map(k=>String(x[k]??'').trim()),!!x.player,(x.profiles??[]).map(p=>['id','name','appearance','outfit','condition'].map(k=>String(p[k]??'').trim()))]);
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
async function startWith(api,where){
    if(where==='account'||api.hasVisualOverride(where))return'own';
    const from=where==='chat'&&api.hasVisualOverride('character')?'현재 캐릭터 목록':'계정 전체 목록',count=api.visualSettings(where).library?.length??0;
    if(!count)return'merge';
    return chooseAction(`${LABEL[where]}에 저장`,`${LABEL[where]}에는 따로 저장한 인물 목록이 없어 지금은 ${from}(${count}명)을 씁니다. 어떻게 할까요?`,[['fresh','이 인물만으로 새 목록'],['merge',`${from}에 더하기`,true]]);
}
const keep=x=>({appearance:x.appearance??'',outfit:x.outfit??'',negative:x.negative??''});
/**
 * people: [{name, appearance, outfit, negative, folder?, player?}]. 돌려주는 값: 저장한 인원. 그만두면 0.
 * clash: 같은 이름일 때 'ask'(묻기) | 'skip'(건너뛰기) | 'over'(덮어쓰기: 외형 · 복장 · UC만 바꾸고 다른 외형 · 폴더는 그대로)
 */
export async function savePeople({api,people,where,contextKey=api.contextKey(),clash='ask',start=null}){
    const named=people.map(x=>({...x,name:String(x.name??'').trim()}));
    if(named.some(x=>!x.name))throw new Error('인물 이름을 적어 주세요.');
    start??=await startWith(api,where);if(!start)return 0;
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
// 있는 인물의 다른 외형 프로필로 추가. 프로필에는 제외 요소(UC) 칸이 없습니다.
export async function saveLook({api,name,look,where,contextKey=api.contextKey()}){
    const title=String(look.name??'').trim();if(!title)throw new Error('프로필 이름을 적어 주세요.');
    return commit({api,where,contextKey,start:'merge',change:library=>{
        const person=library.find(x=>x.name===name);if(!person)throw new Error(`${LABEL[where]}에 “${name}”이 없습니다.`);
        person.profiles??=[];if(person.profiles.length>=LOOKS_MAX)throw new Error(`“${name}”의 외형 프로필이 이미 ${LOOKS_MAX}개입니다. 인물 탭에서 하나를 지우고 다시 해 주세요.`);
        person.profiles.push({id:crypto.randomUUID(),name:title.slice(0,100),condition:String(look.condition??'').trim(),appearance:look.appearance??'',outfit:look.outfit??''});
        return{library,people:[person]};
    }});
}
