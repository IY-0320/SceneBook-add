// 씬북+ · 봇카드에 NAI 외형 태그 함께 저장하기 (56차)
// - 제작자: 실리의 캐릭터 만들기 · 편집 창에 '씬북+ · NAI 외형 태그' 칸. 카드의 data.extensions.scenebook_add에 저장되어 PNG · JSON으로 함께 나갑니다.
// - 받은 사람: 그 카드로 채팅을 열면 이 캐릭터의 인물 목록에 등록합니다(자동 · 묻기 · 직접 중 고름). AI 요청은 없습니다.
// - 같은 이름의 인물이 이미 있으면 건드리지 않습니다. 한 번 처리한 카드 내용은 다시 등록하지 않습니다(지운 인물이 되살아나지 않게).
import { el, field, foldout, confirmAction, notice } from '../ui.mjs';
import { host } from './host.mjs';
import { checkWorldPeople, watchWorldEditor, forgetWorld } from './world-people.mjs';
import { savePeople, scopeLabel, hiddenNote } from './people-store.mjs';

export const FIELD='scenebook_add',MODE_KEY='autopic2_people_import',SEEN_KEY='autopic2_card_seen';
const KEYS=['appearance','outfit','negative'],ctx=()=>SillyTavern.getContext();
const MODES=[['auto','자동 등록'],['ask','등록 전 확인'],['manual','직접 가져올 때만']];
export const importMode=(kind,fallback)=>{const value=ctx().extensionSettings[MODE_KEY]?.[kind];return MODES.some(([id])=>id===value)?value:fallback;};
export const cleanModes=value=>value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(['card','world'].filter(k=>MODES.some(([id])=>id===value[k])).map(k=>[k,value[k]])):undefined;

// 카드에 적힌 태그. 남이 만든 카드이므로 글자만, 길이를 지켜서 읽습니다. 외형도 복장도 없으면 null.
export function readCard(character){
    const raw=character?.data?.extensions?.[FIELD];if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
    const value=Object.fromEntries(KEYS.map(key=>[key,typeof raw[key]==='string'?raw[key].replace(/\s+/g,' ').trim().slice(0,4000):'']));
    return value.appearance||value.outfit?value:null;
}
const members=()=>{
    const c=ctx(),group=c.groupId?c.groups?.find(g=>g.id===c.groupId):null;
    return(group?(group.members??[]).map(avatar=>c.characters?.find(x=>x.avatar===avatar)):[c.characters?.[c.characterId]]).filter(x=>x?.name);
};
// 인물 탭 → '캐릭터 카드에서 가져오기' 맨 위: 카드에 태그가 있으면 AI 없이 가져옵니다.
export function plusCardItems({api,scope}){
    const contextKey=api.contextKey();
    return members().map(x=>[x,readCard(x)]).filter(([,card])=>card).map(([x,card])=>({label:`${x.name} · 카드의 외형 태그 (AI 요청 없음)`,icon:'fa-id-card',run:async()=>{
        if(await savePeople({api,people:[{name:x.name,...card}],where:scope,contextKey}))notice(`“${x.name}”의 카드에 적힌 태그를 ${scopeLabel(scope)} 목록에 넣었습니다.`);
    }}));
}

const stamp=card=>KEYS.map(key=>card[key]).join('\n');
function markSeen(avatar,card){
    const c=ctx(),seen=c.extensionSettings[SEEN_KEY]&&typeof c.extensionSettings[SEEN_KEY]==='object'?c.extensionSettings[SEEN_KEY]:{};
    delete seen[avatar];seen[avatar]=stamp(card);const all=Object.entries(seen);
    c.extensionSettings[SEEN_KEY]=Object.fromEntries(all.slice(-1000));c.saveSettingsDebounced();
}
let busy=false;
async function registerCard(){
    const c=ctx(),api=host.api,mode=importMode('card','auto');
    if(busy||mode==='manual'||c.groupId||!api.hasChat()||!api.visualCharacterKey())return;
    const character=c.characters[c.characterId],card=readCard(character);if(!card)return;
    if(c.extensionSettings[SEEN_KEY]?.[character.avatar]===stamp(card))return;
    const contextKey=api.contextKey(),name=character.name;
    // 지금 쓰는 목록이나 이 캐릭터 목록에 같은 이름이 있으면 그대로 둡니다.
    if([api.visualSettings(),api.visualSettings('character')].some(x=>(x.library??[]).some(y=>y.name===name))){markSeen(character.avatar,card);return;}
    busy=true;
    try{
        if(mode==='ask'&&!await confirmAction('카드의 인물 태그',`“${name}” 카드에 씬북+ 외형 태그가 있습니다. 이 캐릭터의 인물로 등록할까요? 나중에 인물 탭의 '캐릭터 카드에서 가져오기'로도 할 수 있습니다.`,'등록')){markSeen(character.avatar,card);return;}
        const own=api.hasVisualOverride('character'),shared=own?0:api.visualSettings('character').library?.length??0;
        // 전체 목록을 쓰던 캐릭터면 그 인물들도 함께 옮겨 담아, 지금까지 나오던 사람이 사라지지 않게 합니다.
        const count=await savePeople({api,people:[{name,...card}],where:'character',contextKey,clash:'skip',start:own?'own':'merge'});
        markSeen(character.avatar,card);
        if(count)notice([`카드에 적힌 “${name}”의 외형 태그를 이 캐릭터의 인물로 등록했습니다.`,shared?`계정 전체 목록의 ${shared}명도 함께 담은 이 캐릭터 전용 목록이 만들어졌습니다.`:'',hiddenNote(api,'character')].filter(Boolean).join(' '));
    }catch(e){notice(e.message,true);}finally{busy=false;}
}

// ---- 실리 캐릭터 만들기 · 편집 창 ----
const CSS=`
#scenebook_add_card{flex:none;margin:6px 0;border:1px solid var(--SmartThemeBorderColor);border-radius:10px}
#scenebook_add_card>summary{display:flex;align-items:center;gap:8px;min-height:40px;padding:4px 12px;cursor:pointer;list-style:none}
#scenebook_add_card>summary::-webkit-details-marker{display:none}
#scenebook_add_card>summary::after{content:'\\f078';margin-left:auto;font:900 .8em 'Font Awesome 6 Free';opacity:.7}
#scenebook_add_card[open]>summary::after{content:'\\f077'}
#scenebook_add_card .scenebook_add_body{display:flex;flex-direction:column;gap:6px;padding:0 12px 12px}
#scenebook_add_card label{display:block;font-size:.9em}
#scenebook_add_card textarea{width:100%;min-height:2.6em;margin:2px 0 0;field-sizing:content;resize:vertical}
#scenebook_add_card small{opacity:.75}
`;
const LABELS={appearance:['고정 외형','예: girl, black hair, bob cut, brown eyes'],outfit:['기본 복장','예: black coat, ivory sweater'],negative:['인물 제외 요소 (UC)','예: long hair, glasses']};
const inputs={};let box=null,owner=null,pending=null,timer=0,last=null; /* owner: 지금 칸이 보여 주는 대상('' = 새 카드, 아바타 = 있는 카드) */
const editing=()=>document.getElementById('form_create')?.getAttribute('actiontype')==='editcharacter'?String(document.getElementById('avatar_url_pole')?.value??''):'';
const rawOf=avatar=>(avatar?ctx().characters.find(x=>x.avatar===avatar)?.data?.extensions:ctx().createCharacterData?.extensions)?.[FIELD];
function load(){
    if(!box)return;void flush();owner=editing();const raw=rawOf(owner);let any=false;
    for(const key of KEYS){const value=typeof raw?.[key]==='string'?raw[key]:'';any||=!!value;if(inputs[key].value!==value)inputs[key].value=value;}
    box.querySelector('.scenebook_add_state').textContent=any?'적혀 있음':'';
}
const typed=()=>({v:1,...Object.fromEntries(KEYS.map(key=>[key,inputs[key].value.trim().slice(0,4000)]))});
const filled=value=>KEYS.some(key=>value?.[key]);
function changed(){
    const value=typed();box.querySelector('.scenebook_add_state').textContent=filled(value)?'적혀 있음':'';
    if(!owner){ // 새 카드: 실리가 '만들기'를 누를 때 카드에 함께 적습니다.
        const data=ctx().createCharacterData;if(!data)return;data.extensions??={};if(filled(value))data.extensions[FIELD]=value;else delete data.extensions[FIELD];return;
    }
    pending={avatar:owner,value};clearTimeout(timer);timer=setTimeout(flush,600);
}
// 적던 카드에만 저장합니다. 그사이 다른 캐릭터로 넘어가도 처음 적던 카드로 갑니다.
async function flush(){
    clearTimeout(timer);const job=pending;pending=null;if(!job)return;
    const c=ctx(),id=c.characters.findIndex(x=>x.avatar===job.avatar);if(id<0)return;
    await c.unshallowCharacter?.(String(id));last={...job,at:Date.now()};await c.writeExtensionField(id,FIELD,job.value);
}
function mount(){
    const after=document.getElementById('descriptionWrapper');if(!after||box)return;
    const style=el('style');style.id='scenebook-add-card-css';style.textContent=CSS;document.head.append(style);
    box=el('details');box.id='scenebook_add_card';const head=el('summary'),icon=el('i','fa-solid fa-tags');icon.setAttribute('aria-hidden','true');head.append(icon,el('span','','씬북+ · NAI 외형 태그'),el('small','scenebook_add_state'));
    const body=el('div','scenebook_add_body');
    for(const key of KEYS){const label=el('label','',LABELS[key][0]),input=el('textarea','text_pole textarea_compact');input.rows=1;input.maxLength=4000;input.placeholder=LABELS[key][1];input.dataset.sb=key;input.spellcheck=false;inputs[key]=input;label.append(input);body.append(label);
        input.addEventListener('input',changed);input.addEventListener('change',()=>void flush());}
    body.append(el('small','','씬북+가 그림을 그릴 때 쓰는 태그입니다. 카드(PNG · JSON)를 공유하면 이 태그도 함께 전달되고, 받은 사람의 씬북+ 인물에 카드 이름으로 등록됩니다. 캐릭터 설명에는 섞이지 않습니다.'));
    box.append(head,body);after.after(box);load();
    new MutationObserver(()=>load()).observe(document.getElementById('form_create'),{attributes:true,attributeFilter:['actiontype']});
}
// 채팅을 열면 카드 → 월드인포 차례로 한 번씩만 봅니다(묻는 창이 겹치지 않게).
let opened=0,checking=false;
async function onOpen(){
    if(checking){opened=setTimeout(()=>void onOpen(),500);return;}checking=true;
    try{await registerCard();await checkWorldPeople(importMode('world','ask'));}catch(e){notice(e.message,true);}finally{checking=false;}
}
export function initCardPeople(){
    const c=ctx(),on=(name,run)=>{if(c.eventTypes[name])c.eventSource.on(c.eventTypes[name],run);};
    mount();watchWorldEditor();on('CHARACTER_EDITOR_OPENED',load);on('CHARACTER_PAGE_LOADED',()=>{if(!pending)load();});
    // 실리가 같은 때에 카드를 저장하면 방금 적은 태그가 옛 값으로 덮일 수 있어, 그때만 한 번 더 적습니다.
    on('CHARACTER_EDITED',event=>{
        const now=event?.detail?.character;if(!last||now?.avatar!==last.avatar||Date.now()-last.at>10000)return;
        const again=last;last=null;if(JSON.stringify(rawOf(again.avatar)??null)!==JSON.stringify(again.value)&&!pending){pending=again;void flush();}
    });
    on('CHAT_CHANGED',()=>{clearTimeout(opened);opened=setTimeout(()=>void onOpen(),300);});
    on('CHARACTER_DELETED',event=>{const key=event?.character?.avatar;if(key)forgetWorld(key);const seen=ctx().extensionSettings[SEEN_KEY];if(key&&seen&&Object.hasOwn(seen,key)){delete seen[key];ctx().saveSettingsDebounced();}});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)void flush();});
}

// 인물 탭 아래 '인물 불러오기'. 바꾸면 바로 저장되고, 인물 목록 저장과는 따로 움직입니다.
export function plusImportSettings(page,kinds=[['card','봇카드','auto','카드에 씬북+ 외형 태그가 있으면 채팅을 열 때 이 캐릭터의 인물로 등록합니다. 이미 있는 이름은 건드리지 않습니다.'],['world','월드인포','ask','이 봇에 연결된 월드인포에 씬북+ 인물 양식이 있으면 채팅을 열 때 알려 줍니다. 한 번 알린 인물은 다시 묻지 않습니다.']]){
    const group=foldout(page,'인물 불러오기');
    for(const [kind,label,fallback,help]of kinds){
        const choice=field(label,importMode(kind,fallback),{choices:MODES,help});choice.input.dataset.plusImport=kind;
        for(const type of ['input','change'])choice.wrap.addEventListener(type,event=>{event.stopPropagation();if(type==='change'){const s=ctx().extensionSettings;s[MODE_KEY]={...(cleanModes(s[MODE_KEY])??{}),[kind]:choice.read()};ctx().saveSettingsDebounced();}});
        group.append(choice.wrap);
    }
}
