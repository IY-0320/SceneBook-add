import { el, button, iconButton, actionMenu, field, addField, readFields, foldout, saveBar, confirmAction, notice } from './ui.mjs';
import { plusAddPerson } from './addon/late-person.mjs'; // [add] 씬북+
import { plusNamed, plusCatchUp, samePerson, heldError, showHeld } from './addon/people-store.mjs'; // [add] 씬북+ 이름 없는 칸이 있어도 나머지는 저장 · 다른 창에서 바뀐 목록 따라잡기
import { plusCardItems, plusImportSettings } from './addon/card-people.mjs'; // [add] 씬북+ 봇카드의 외형 태그
import { openWorldPeople } from './addon/world-people.mjs'; // [add] 씬북+ 월드인포에서 가져오기
import { firstListGate } from './addon/first-list.mjs'; // [add] 씬북+ 전용 목록이 처음 생길 때 묻기
import { characterTools } from './addon/character-folders.mjs'; // [add] 씬북+ 인물 고르기 · 폴더

// The people the AI may draw, with the look each one keeps between pictures.
// `state.scope` remembers which layer (account, character, chat) is being edited.
export function charactersPage(page,{api,open,state}){
    const choices=[['account','계정 전체'],...(api.visualCharacterKey()?[['character','현재 캐릭터']]:[]),...(api.hasChat()?[['chat','현재 채팅']]:[])];
    if(!choices.some(([where])=>where===state.scope))state.scope=api.visualScope();
    const editingScope=state.scope,c=api.visualSettings(editingScope),fields={},contextKey=api.contextKey();page.dataset.contextKey=contextKey;
    page.append(el('p','ap2-lead','등장인물의 외형을 적어 두면 그림마다 같은 모습으로 그립니다. 이름은 채팅에 나오는 이름과 같게 적으세요.'));
    const plusFresh=new Set(); // [add] 씬북+ 이 화면에서 방금 추가해 맨 위에 두는 인물
    const toolbar=el('div','ap2-actions');toolbar.append(button('인물 추가',()=>{remember();const made={id:crypto.randomUUID(),name:'',appearance:'',outfit:'',negative:''};for(const x of drafts)if(x.name.trim()&&!plusHeld.some(h=>h.id===x.id))plusFresh.delete(x.id);plusFresh.add(made.id);drafts.unshift(made);/* [add] 씬북+ 새 칸은 목록 맨 위에, 앞서 다 적은 인물은 제자리로 */render(true);},true,'fa-plus'),cardImport(),button('월드인포에서 가져오기',async()=>{await openWorldPeople({scope:editingScope});},false,'fa-globe')/* [add] 씬북+ */);
    // From a card of this chat (the character, a group member or the user's persona): the AI reads
    // the card and writes appearance tags (one request); if it cannot, the description is copied as before.
    function cardImport(){
        const cards=api.castCards?.()??[];
        if(!cards.length)return button('캐릭터 카드에서 가져오기',()=>{throw new Error('지금 채팅에 캐릭터가 없습니다.');},false,'fa-user-plus');
        return actionMenu([...plusCardItems({api,scope:editingScope})/* [add] 씬북+ 카드에 적힌 태그 */,...cards.map(card=>({label:`${card.name}${card.player?' (나)':''}`,icon:card.player?'fa-user':'fa-user-plus',run:async()=>{
            if(drafts.some(x=>x.name===card.name))throw new Error(`“${card.name}”은 이미 있습니다.`);
            let looks=null;notice(`AI가 ${card.name}의 카드에서 외형 태그를 뽑는 중입니다 (AI 요청 1회).`);
            try{looks=await api.extractLooks(card);}catch(error){notice(`외형 태그를 뽑지 못해 카드 설명을 그대로 가져왔습니다 · ${error.message}`,true);}
            /* [add] 씬북+ 기다리는 사이 탭이 새로 그려졌으면 지금 목록에 더함 */if(!await plusAddPerson({page,add:page._plusAdd,api,scope:editingScope,contextKey,person:{id:crypto.randomUUID(),name:card.name,appearance:looks?.appearance??card.text,outfit:looks?.outfit??'',negative:'',player:card.player}}))return;
            if(looks)notice(`${card.name}의 외형 태그를 채웠습니다. 확인하고 고쳐 주세요.`);
        }}))],'캐릭터 카드에서 가져오기');
    }
    const scopeChoice=field('저장 범위',editingScope,{choices}),scopeHelp=el('p','ap2-muted');page.append(scopeChoice.wrap,scopeHelp,toolbar);
    // Selecting a layer reads it; it must never copy the previous layer
    // into the new destination through the automatic input save handler.
    scopeChoice.input.addEventListener('input',event=>event.stopPropagation());
    scopeChoice.input.addEventListener('change',async event=>{
        event.stopPropagation();const next=scopeChoice.read();scopeChoice.input.value=editingScope;scopeChoice.input.disabled=true;
        try{
            if(page.dataset.dirty==='true'&&!await confirmAction('범위 변경','저장되지 않은 입력을 버리고 다른 범위를 열까요?','전환'))return;
            if(contextKey!==api.contextKey()||!page.isConnected)return;
            state.scope=next;await open('characters',true);
        }catch(error){notice(error.message,true);}finally{scopeChoice.input.disabled=false;}
    });
    const list=el('div','ap2-stack'); page.append(list);
    let drafts=structuredClone(c.library);const history=[];const remember=()=>{history.push({list:structuredClone(drafts),fresh:[...plusFresh]}/* [add] 씬북+ 맨 위에 둔 새 인물도 */);if(history.length>20)history.shift();};
    const plusMoved=()=>{let top=true;for(const x of drafts){if(!plusFresh.has(x.id))top=false;else if(!top)plusFresh.delete(x.id);}}; // [add] 씬북+ 순서를 바꾼 뒤: 맨 위에 이어진 새 인물만 계속 맨 위에
    const undo=button('되돌리기',()=>{if(!history.length)return;const was=history.pop();drafts=was.list;plusFresh.clear();for(const id of was.fresh)plusFresh.add(id);render(true);},false,'fa-rotate-left');toolbar.append(undo);
    const render=(save=false)=>{undo.disabled=!history.length;list.replaceChildren();if(!drafts.length)list.append(el('p','ap2-empty','등록한 인물이 없습니다. 인물 추가를 눌러 이름과 외형을 적어 보세요.'));for(const [i,item]of drafts.entries()){
        const card=el('details','ap2-character'), f={};card.open=drafts.length===1||!item.name;const title=el('summary','',item.name||'새 인물 · 이름을 적으면 저장됩니다'/* [add] 씬북+ */);card.append(title);
        for(const [key,label,multi,placeholder]of [['name','이름',false,'채팅에 나오는 이름'],['appearance','고정 외형',true,'예: girl, long hair, pink hair, purple eyes, petite · 남자: boy, mature male, tall male, broad shoulders'],['outfit','기본 복장',true,'예: white dress, brown boots'],['negative','인물 제외 요소',true,'예: 남자가 여성스럽게 나오면 makeup, lipstick']])addField(card,f,key,label,item[key]??'',{multiline:multi,placeholder});
        addField(card,f,'player','플레이어 캐릭터',item.player,{type:'checkbox',help:'내가 연기하는 인물이면 켜세요. 1인칭 시점 설정에 쓰입니다.'});
        card.addEventListener('input',()=>{Object.assign(item,readFields(f));title.textContent=item.name.trim()||'새 인물 · 이름을 적으면 저장됩니다'/* [add] 씬북+ */;});
        const variants=el('details','ap2-character');variants.append(el('summary','',`다른 외형 프로필 · ${(item.profiles??[]).length}개`));
        item.profiles??=[];
        for(const [pi,profile]of item.profiles.entries()){
            const row=el('div','ap2-card'),pf={};
            for(const [key,label]of [['name','프로필 이름'],['condition','이 외형을 쓰는 조건'],['appearance','이 외형의 고정 특징'],['outfit','이 외형의 기본 복장']])addField(row,pf,key,label,profile[key]??'',{multiline:key!=='name'});
            row.addEventListener('input',()=>Object.assign(profile,readFields(pf)));
            row.append(button('삭제',async()=>{if(!await confirmAction('외형 삭제',`“${profile.name||'이 외형'}”을 삭제할까요?`))return;remember();item.profiles.splice(pi,1);render(true);}));variants.append(row);
        }
        variants.append(button('외형 추가',()=>{if(item.profiles.length>=10)throw new Error('외형 프로필은 최대 10개입니다.');remember();item.profiles.push({id:crypto.randomUUID(),name:'새 외형',condition:'',appearance:'',outfit:''});render(true);}));card.append(variants);
        const actions=el('div','ap2-actions');const up=iconButton('위로','fa-arrow-up',()=>{if(!i)return;remember();[drafts[i-1],drafts[i]]=[drafts[i],drafts[i-1]];plusMoved();/* [add] */render(true);}),down=iconButton('아래로','fa-arrow-down',()=>{if(i>=drafts.length-1)return;remember();[drafts[i+1],drafts[i]]=[drafts[i],drafts[i+1]];plusMoved();/* [add] */render(true);});up.disabled=i===0;down.disabled=i===drafts.length-1;actions.classList.add('ap2-card-actions');actions.append(up,down,iconButton('인물 삭제','fa-trash-can',async()=>{if(!await confirmAction('인물 삭제',`“${item.name||'이 인물'}”을 라이브러리에서 삭제할까요? 인물 탭을 떠나기 전 되돌리기로 복구할 수 있습니다.`))return;remember();drafts.splice(i,1);render(true);}));card.append(actions);list.append(card);
    }if(save)page.dispatchEvent(new Event('input'));};render();
    page._plusAdd=person=>{if(drafts.some(x=>x.name===person.name))return false;remember();drafts.push(person);render(true);return true;};page._plusMerge=people=>{remember();for(const person of people){const at=drafts.findIndex(x=>x.id===person.id);if(at>=0)drafts[at]=person;else drafts.push(person);}render(true);};page._plusDrafting=()=>drafts.some(x=>!String(x.name??'').trim());page.dataset.plusScope=editingScope; // [add] 씬북+ 카드에서 가져온 인물 더하기(addon/late-person.mjs)
    list._plusMove=(from,to)=>{remember();drafts.splice(to,0,...drafts.splice(from,1));plusMoved();render(true);}; // [add] 씬북+ 꾹 눌러 드래그로 인물 순서 바꾸기(addon/reorder.mjs)
    characterTools(page,list,{get:()=>drafts,set:(next,undo=true)=>{if(undo)remember();drafts=next;render(true);},api,scope:editingScope,choices,contextKey,toolbar,fresh:plusFresh}); // [add] 씬북+ 고르기 · 폴더 · 다른 범위로 보내기(addon/character-folders.mjs)
    const world=foldout(page,'세계관 · 연출 · 플레이어 시점');
    addField(world,fields,'world','세계관',c.world,{multiline:true,help:'시대·건축·문화권의 기본값. 본문에 명시된 사실을 우선합니다.'});
    addField(world,fields,'direction','연출 지시',c.direction,{multiline:true});
    addField(world,fields,'playerMode','플레이어',c.playerMode,{choices:[['auto','본문에 따라 판단'],['pov','화면 밖 · POV'],['visible','등장 가능']]});
    plusImportSettings(page); // [add] 씬북+ 봇카드 · 월드인포에서 불러오기
    let plusHeld=[];const readVisual=()=>{const made=plusNamed(structuredClone(drafts),api.visualSettings(editingScope).library);plusHeld=made.held;showHeld(list,plusHeld,drafts);return{...readFields(fields),library:made.library};}; /* [add] 씬북+ 이름이 겹친 인물만 빼고 저장 */
    let plusSeen=structuredClone(c.library);const plusSaved=()=>structuredClone(api.visualSettings(editingScope).library); /* [add] 씬북+ 이 화면이 마지막으로 본 저장 목록 */
    const plusWas=readFields(fields),plusFields=()=>{const now=api.visualSettings(editingScope);for(const key of ['world','direction','playerMode']){const value=String(now[key]??'').replace(/\r\n?/g,'\n');if(fields[key].read()===plusWas[key]&&value!==plusWas[key])fields[key].input.value=value;plusWas[key]=value;}}; /* [add] 이 화면에서 안 고친 세계관 · 연출 · 플레이어도 다른 창에서 바뀐 값으로 */
    const plusCatch=()=>{if(contextKey!==api.contextKey())return;plusFields();const saved=plusSaved(),next=plusCatchUp(drafts,plusSeen,saved);plusSeen=saved;if(next){drafts=next;history.length=0;render();}};page.addEventListener('scenebook-visual-status',()=>{if(page.dataset.dirty==='true')plusCatch();}); /* [add] 다른 창에서 저장하면 바로, 늦어도 저장 직전에 */
    const plusLook=()=>{plusCatch();const now=api.visualSettings(editingScope),made=readVisual(),was=now.library??[],old=new Map(was.map(x=>[x.id,x])),edited=made.library.filter(x=>!samePerson(old.get(x.id),x));return{count:was.length,total:made.library.length,edited,late:heldError(plusHeld),same:!edited.length&&made.library.map(x=>x.id).join()===was.map(x=>x.id).join()&&['world','direction','playerMode'].every(key=>String(made[key]??'')===String(now[key]??'').replace(/\r\n?/g,'\n'))};}; /* [add] 씬북+ 빌려 보던 목록과 달라진 것 */
    const plusOnly=ids=>{drafts=drafts.filter(x=>ids.includes(x.id));history.length=0;render();},plusMoveTo=async where=>{await api.saveVisual(readVisual(),where,contextKey);if(contextKey!==api.contextKey()||!page.isConnected||page.dataset.replaced)return;page.dataset.dirty='false';state.scope=where;await open('characters',true);}; /* [add] */
    saveBar(page,firstListGate({page,api,scope:editingScope,contextKey,look:plusLook,only:plusOnly,moveTo:plusMoveTo,save:/* [add] */()=>{plusCatch();/* [add] */const job=api.saveVisual(readVisual(),editingScope,contextKey);if(contextKey===api.contextKey()){plusSeen=plusSaved();plusFields();}/* [add] */const late=heldError(plusHeld);return late?Promise.resolve(job).then(()=>{throw late;}):job;/* [add] 겹친 이름은 저장 안 됨으로 남김 */}})/* [add] */);
    const copyActions=choices.filter(([where])=>where!==editingScope).map(([where,label])=>({label:`${label}로 복사`,icon:'fa-copy',run:async()=>{
        const value=readVisual(),late=heldError(plusHeld);if(late)throw late;/* [add] */
        if(api.hasVisualOverride(where)&&!await confirmAction('인물 설정 복사',`${label}의 기존 인물·세계관 설정을 현재 편집 내용으로 바꿀까요?`,'복사'))return;
        await api.saveVisual(value,where,contextKey);
        if(contextKey!==api.contextKey())return;
        state.scope=where;await open('characters',true);notice(`${label}로 복사했습니다.`);
    }}));
    if(copyActions.length)toolbar.append(actionMenu(copyActions,'다른 범위로 복사'));
    const inherited=editingScope==='chat'&&api.visualCharacterKey()&&api.hasVisualOverride('character')?'캐릭터 설정 사용':'전체 설정 사용';
    const reset=button(inherited,async()=>{
        if(!await confirmAction('설정 범위 해제','이 범위에 저장한 인물·세계관 설정을 해제하고 상위 범위의 설정을 사용할까요?','해제'))return;
        await api.resetVisual(editingScope,contextKey);if(contextKey===api.contextKey())await open('characters',true);
    });
    const tail=el('div','ap2-actions ap2-page-tail');if(editingScope!=='account')tail.append(reset);
    const refreshScope=()=>{
        reset.disabled=!api.hasVisualOverride(editingScope);
        const label={account:'계정 전체',character:'현재 캐릭터',chat:'현재 채팅'},active=api.visualScope();
        const range=editingScope==='character'?`캐릭터: ${api.character()?.name??''} · 같은 캐릭터의 모든 채팅에 저장합니다.`:editingScope==='chat'?'이 채팅에만 저장합니다.':'모든 캐릭터·채팅의 기본값입니다.';
        scopeHelp.textContent=`${range} 적용 우선순위: 채팅 → 캐릭터 → 전체. 현재 적용: ${label[active]}.${!api.visualCharacterKey()?' 캐릭터 범위는 1:1 채팅에서 설정합니다.':''}`;
    };
    page.addEventListener('scenebook-visual-status',refreshScope);refreshScope();
    tail.append(button('다시 불러오기',()=>open('characters',true),false,'fa-rotate-right'));page.append(tail);
}
