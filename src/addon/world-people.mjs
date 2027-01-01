// 씬북+ · 월드인포에서 인물 가져오기 (57차)
// - 월드인포 항목(꺼진 항목도)에 적힌 <SceneBook_add> 블록을 읽어 씬북+ 인물로 저장합니다. 월드인포는 읽기만 하고 바꾸지 않습니다.
// - 채팅을 열면 이 봇에 연결된 월드인포를 보고, 아직 없는 인물이 있으면 등록할지 묻습니다(묻기 · 자동 · 직접 중 고름). AI 요청은 없습니다.
// - 한 번 알린 인물은 다시 묻지 않습니다. 놓쳤으면 인물 탭 → '월드인포에서 가져오기'.
import { el, button, field, modal, segmented, chooseAction, notice } from '../ui.mjs';
import { host } from './host.mjs';
import { askFolder, cleanFolder } from './folder-ui.mjs';
import { savePeople, scopeChoices, scopeLabel, defaultScope, hiddenNote, PEOPLE_MAX } from './people-store.mjs';

const SEEN_KEY='autopic2_world_seen',ctx=()=>SillyTavern.getContext();
export const FORMAT=`<SceneBook_add>
이름: 유진
외형: girl, blonde hair, brown eyes
복장: white shirt, black apron
UC: glasses
</SceneBook_add>`;

// ---- 블록 읽기 ----
const MARK=/<(\/?)\s*se?cenebook_add\s*>/gi; /* 처음 제안된 표기 <SeceneBook_add>도 읽음 */
const FIELDS={
    이름:'name',name:'name',名前:'name',
    외형:'appearance',appearance:'appearance',外見:'appearance',
    복장:'outfit',outfit:'outfit',服装:'outfit',
    uc:'negative','제외 요소':'negative',제외요소:'negative',negative:'negative',除外要素:'negative',
};
function readField(line){
    const plain=line.trimStart().replace(/^(?:[-•]|\*\s)\s*/,'');
    const pair=plain.match(/^(\*\*|__|\*)?([^:：]{1,16})[:：](.*)$/);
    if(!pair)return null;
    const [,mark,raw,tail]=pair;
    let label=raw.trim().toLowerCase(),value=tail.trim();
    // **이름**: / **이름:** / **이름: 서연**. 태그 자체의 강조와 가중치는 건드리지 않음.
    if(mark){
        if(label.endsWith(mark))label=label.slice(0,-mark.length).trimEnd();
        else if(value.startsWith(mark))value=value.slice(mark.length).trimStart();
        else if(value.endsWith(mark))value=value.slice(0,-mark.length).trimEnd();
    }
    return Object.hasOwn(FIELDS,label)?{key:FIELDS[label],value}:null;
}
function readBlock(text){
    const person={name:'',appearance:'',outfit:'',negative:''};let key='',hasName=false;
    for(const line of text.split(/\r?\n/)){
        const field=readField(line);
        if(field){
            key=field.key;
            if(key==='name'){
                if(hasName)return null; // 다른 인물의 복장·UC가 섞이는 것을 막음
                hasName=true;
            }
            person[key]=field.value;
        }else if(key&&key!=='name'&&line.trim())person[key]+=(person[key].trim()?', ':'')+line.trim(); /* 여러 줄로 적은 태그 */
    }
    for(const k of Object.keys(person))person[k]=person[k].replace(/\s+/g,' ').replace(/(,\s*)+,/g,',').replace(/^[,\s]+|[,\s]+$/g,'').slice(0,k==='name'?100:4000);
    return person;
}
// 글 하나 → {people, problems}. 잘못 적힌 블록은 까닭을 남기고, 나머지는 그대로 씁니다.
export function readPeople(text,title=''){
    const people=[],problems=[];text=String(text??'');if(!/book_add/i.test(text))return{people,problems};
    const marks=[...text.matchAll(MARK)],bad=(why,name='')=>problems.push({title,name,why});
    for(let i=0;i<marks.length;i++){
        const mark=marks[i],next=marks[i+1];if(mark[1]){bad('여는 태그 <SceneBook_add>가 없습니다.');continue;}
        const person=readBlock(text.slice(mark.index+mark[0].length,next?.index??text.length));
        if(!next||!next[1]){bad('닫는 태그 </SceneBook_add>가 없습니다.',person?.name);continue;}
        i++;
        if(!person){bad('이름이 두 번 나옵니다. 인물마다 <SceneBook_add>와 </SceneBook_add>로 따로 감싸 주세요.');continue;}
        if(!person.name){bad('이름이 없습니다.');continue;}if(!person.appearance){bad('외형이 없습니다.',person.name);continue;}
        people.push({...person,title});
    }
    return{people,problems};
}
const entriesOf=book=>(Array.isArray(book?.entries)?book.entries:Object.values(book?.entries??{})).filter(x=>x&&typeof x.content==='string');
// 여러 월드인포를 한 목록으로. 같은 이름은 먼저 나온 것만 쓰고, 내용이 다르면 알려 줍니다.
function collect(books){
    const people=[],problems=[];
    for(const {label,data,inside}of books)for(const entry of entriesOf(data)){
        const title=String(entry.comment||entry.name||(entry.key??entry.keys??[]).join?.(', ')||'제목 없는 항목').slice(0,60),got=readPeople(entry.content,title);
        problems.push(...got.problems.filter(()=>!inside||books.length===1));
        for(const person of got.people){
            const same=people.find(x=>x.name===person.name);if(!same){people.push({...person,book:label});continue;}
            if(!inside&&['appearance','outfit','negative'].some(k=>same[k]!==person[k]))problems.push({title,name:person.name,why:'같은 이름의 인물이 앞에도 있어 앞의 것만 씁니다.'});
        }
    }
    return{people,problems};
}
const members=()=>{const c=ctx(),group=c.groupId?c.groups?.find(g=>g.id===c.groupId):null;return(group?(group.members??[]).map(a=>c.characters?.find(x=>x.avatar===a)):[c.characters?.[c.characterId]]).filter(Boolean);};
// 이 봇에 연결된 월드인포 이름: 캐릭터의 기본 · 추가 월드인포와 채팅 월드인포. 전체 월드인포는 봇의 것이 아니라 뺍니다.
async function linkedNames(){
    let lore=[];try{lore=(await import('/scripts/world-info.js')).world_info?.charLore??[];}catch{/* 추가 월드인포만 못 찾음 */}
    const names=members().flatMap(x=>[x.data?.extensions?.world,...(lore.find(y=>y.name===String(x.avatar??'').replace(/\.[^/.]+$/,''))?.extraBooks??[])]);
    return[...new Set([...names,ctx().chatMetadata?.world_info].filter(x=>typeof x==='string'&&x))];
}
const cardBooks=()=>members().filter(x=>entriesOf(x.data?.character_book).length).map(x=>({label:x.data.character_book.name||x.name,data:x.data.character_book,inside:true}));
async function loadBooks(names){
    const books=[];for(const label of names){const data=await ctx().loadWorldInfo(label).catch(()=>null);if(data)books.push({label,data});}return books;
}
const linkedBooks=async()=>[...await loadBooks(await linkedNames()),...cardBooks()];

// ---- 골라서 저장하는 창 ----
const CSS=`
.ap2-plus-world-list{display:flex;flex-direction:column;margin:0 0 12px;padding:4px 14px;border-radius:14px;background:var(--ap2-1)}
.ap2-plus-world-row{border-bottom:1px solid var(--ap2-line,rgba(127,127,127,.2))}
.ap2-plus-world-row:last-child{border-bottom:0}
.ap2-plus-world-head{display:flex;align-items:center;gap:10px;min-height:48px}
.ap2-plus-world-head label{display:flex;flex:1;align-items:center;gap:10px;min-width:0;min-height:48px;margin:0;cursor:pointer}
.ap2-plus-world-head input[type=checkbox]{flex:none;width:20px;height:20px;margin:0}
.ap2-plus-world-head input[type=checkbox]:not(:checked){border:1.5px solid var(--ap2-fg)!important;border-radius:4px;background:transparent!important;box-shadow:none!important}
.ap2-plus-world-name{font-weight:600;overflow-wrap:anywhere}
.ap2-plus-world-note{margin-left:auto;font-size:.85em;text-align:right;opacity:.7;overflow-wrap:anywhere}
.ap2-plus-world-more{padding:0 0 12px;font-size:.9em}
.ap2-plus-world-more p{margin:4px 0;overflow-wrap:anywhere}
.ap2-plus-world-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:8px 0}
.ap2-plus-world-place{display:flex;flex-direction:column;align-items:flex-start;gap:8px;margin-top:4px}
.ap2-plus-world-place>*{margin:0}
.ap2-plus-world-format{width:100%;min-height:9.5em;font-family:monospace;white-space:pre}
`;
function addStyle(){if(document.getElementById('ap2-plus-world-css'))return;const style=el('style');style.id='ap2-plus-world-css';style.textContent=CSS;document.head.append(style);}
async function copy(input){
    try{await navigator.clipboard.writeText(input.value);}catch{input.focus();input.select();if(!document.execCommand('copy'))throw new Error('복사하지 못했습니다. 글자를 길게 눌러 직접 복사해 주세요.');}
    notice('양식을 복사했습니다.');
}
export function openFormat(){
    addStyle();const {dialog,body}=modal('월드인포 인물 양식','제작자가 월드인포 항목에 적어 두는 글입니다.');
    const text=el('textarea','ap2-plus-world-format');text.readOnly=true;text.value=FORMAT;text.setAttribute('aria-label','인물 양식');
    body.append(text,el('p','ap2-muted','한 사람에 한 블록입니다. 한 항목에 여러 명을 적어도 되고, 항목을 나눠도 됩니다. 이름과 외형은 꼭 필요하고 복장과 UC는 빼도 됩니다.'),
        el('p','ap2-muted','꺼 둔 항목에서도 가져옵니다. 켜진 항목에 적으면 그 항목이 불릴 때 태그가 채팅 AI에게도 전달되니, 전용 항목을 따로 만들어 꺼 두는 게 좋습니다.'),
        el('p','ap2-muted','카드 안에 들어 있지 않은 월드인포는 카드와 함께 따로 공유해야 합니다.'));
    const footer=el('footer','ap2-footer');footer.append(button('닫기',()=>dialog.close()),button('양식 복사',()=>copy(text),true,'fa-copy'));dialog.append(footer);return dialog;
}
// books를 주면(항목 편집 창) 그 글만, 아니면 월드인포를 고를 수 있습니다.
export async function openWorldPeople({scope=null,books=null,names=null}={}){
    addStyle();const api=host.api,contextKey=api.contextKey(),choices=scopeChoices(api);let where=scope&&choices.some(([x])=>x===scope)?scope:defaultScope(api);
    const linked=books?[]:await linkedNames(),inCard=books?[]:cardBooks(),all=books?[]:(ctx().getWorldInfoNames?.()??[]);if(contextKey!==api.contextKey())return null;
    const {dialog,body}=modal('월드인포에서 가져오기','적혀 있는 태그만 읽습니다. AI 요청은 없고 월드인포는 바뀌지 않습니다.');dialog.classList.add('ap2-plus-world');
    let rows=[],problems=[],folder=null,turn=0;
    const list=el('div','ap2-plus-world-list'),count=el('strong'),bar=el('div','ap2-plus-world-bar'),trouble=el('div'),place=el('div','ap2-plus-world-place'),help=el('p','ap2-muted'),save=button('저장',()=>run(),true,'fa-floppy-disk');help.setAttribute('role','status');
    const library=()=>api.visualSettings(where).library??[],old=row=>library().find(x=>x.name===row.name.trim()),picked=()=>rows.filter(x=>x.on);
    const LINKED='\n이 봇',hasLinked=linked.length||inCard.length;
    const source=field('월드인포',hasLinked?LINKED:all[0]??'',{choices:[...(hasLinked?[[LINKED,`이 봇에 연결된 월드인포 (${new Set([...linked,...inCard.map(x=>x.label)]).size})`]]:[]),...linked.map(x=>[x,`${x} · 연결됨`]),...all.filter(x=>!linked.includes(x)).map(x=>[x,x])]});
    const search=field('이름 찾기','',{placeholder:'인물 이름'});search.input.addEventListener('input',()=>draw());
    const shown=()=>{const q=search.read().trim().toLocaleLowerCase();return rows.filter(x=>!q||x.name.toLocaleLowerCase().includes(q)||x.title.toLocaleLowerCase().includes(q));};
    const every=button('',()=>{const see=shown().filter(x=>!old(x)||x.touched),on=see.some(x=>!x.on);for(const row of see)row.on=on;draw();});
    async function read(){
        const mine=++turn,value=source.read();list.replaceChildren(el('p','ap2-muted','읽는 중…'));save.disabled=true;
        const got=collect(books??(value===LINKED?await linkedBooks():await loadBooks([value])));if(mine!==turn||!dialog.isConnected)return;
        rows=got.people.map(x=>({...x,on:!library().some(y=>y.name===x.name)&&(!names||names.includes(x.name)),open:false,touched:false}));problems=got.problems;folder=null;draw();
    }
    function rowView(row){
        const view=el('div','ap2-plus-world-row'),head=el('div','ap2-plus-world-head'),label=el('label'),tick=el('input');tick.type='checkbox';tick.checked=row.on;
        const was=old(row),note=el('span','ap2-plus-world-note',was?'이미 등록됨':row.title);tick.addEventListener('change',()=>{row.on=tick.checked;row.touched=true;tally();});
        const more=button('',()=>{row.open=!row.open;draw();},false,row.open?'fa-chevron-up':'fa-chevron-down');more.setAttribute('aria-label',`${row.name} 태그 보기`);more.setAttribute('aria-expanded',String(row.open));
        label.append(tick,el('span','ap2-plus-world-name',row.name||'이름 없음'),note);head.append(label,more);view.append(head);
        if(row.open){
            const box=el('div','ap2-plus-world-more'),name=field('저장할 이름',row.name);name.input.maxLength=100;name.input.addEventListener('change',()=>{row.name=name.read().trim();draw();});box.append(name.wrap);
            const show=(text,x)=>box.append(el('p','',`${text} ${[x.appearance,x.outfit&&`복장 ${x.outfit}`,x.negative&&`UC ${x.negative}`].filter(Boolean).join(' / ')}`));
            show('월드인포:',row);if(was){show('지금 저장된 값:',was);box.append(el('p','ap2-muted','체크하면 저장할 때 덮어쓸지 묻습니다. 둘 다 두려면 위에서 이름을 바꾸세요.'));}view.append(box);
        }
        return view;
    }
    function tally(){
        const on=picked(),room=PEOPLE_MAX-library().length,fresh=on.filter(x=>!old(x)).length;
        count.textContent=`${on.length}명 선택`;save.lastChild.textContent=on.length?`${on.length}명 인물에 저장`:'저장할 인물을 고르세요';save.disabled=!on.length||fresh>room;
        const see=shown().filter(x=>!old(x)||x.touched);every.lastChild.textContent=see.length&&see.every(x=>x.on)?'전체 해제':'전체 선택';every.disabled=!see.length;
        help.textContent=[fresh>room?`${scopeLabel(where)}에는 ${Math.max(0,room)}자리 남았습니다(인물 ${PEOPLE_MAX}명까지). ${fresh-Math.max(0,room)}명을 빼 주세요.`:'',hiddenNote(api,where)].filter(Boolean).join(' ');
    }
    function draw(){
        const see=shown();list.replaceChildren(...see.map(rowView));
        if(!see.length)list.append(el('p','ap2-muted',rows.length?'찾는 이름이 없습니다.':'여기에는 씬북+ 인물 양식(<SceneBook_add>)이 없습니다.'));
        search.wrap.hidden=rows.length<6&&!search.read();bar.hidden=!rows.length;
        trouble.replaceChildren();if(problems.length){const box=el('details','ap2-character');box.open=problems.length<4;box.append(el('summary','',`읽지 못한 블록 ${problems.length}개`));for(const x of problems.slice(0,50))box.append(el('p','ap2-muted',`${x.title||'이 항목'}${x.name?` · ${x.name}`:''}: ${x.why}`));box.append(el('p','ap2-muted','월드인포에서 고친 뒤 다시 가져오면 됩니다.'));trouble.append(box);}
        place.replaceChildren(el('span','ap2-field-label','저장 위치'),segmented('저장 위치',choices,where,value=>{where=value;for(const row of rows)if(!row.touched)row.on=!old(row)&&(!names||names.includes(row.name));draw();}).wrap);
        const label=folder===null?'월드인포 이름으로':folder||'없음';
        place.append(button(`저장할 폴더: ${label}`,async()=>{const own=[...new Set(rows.map(x=>cleanFolder(x.book)).filter(Boolean))],next=await askFolder({title:'저장할 폴더',folders:[...new Set([...own,...library().map(x=>x.folder).filter(Boolean)])],current:folder??(own.length===1?own[0]:null)});if(next!==null){folder=next;draw();}},false,'fa-folder'),help);tally();
    }
    async function run(){
        const on=picked(),names=on.map(x=>x.name.trim()),twice=names.find((x,i)=>names.indexOf(x)!==i);if(twice)throw new Error(`“${twice}”이라는 이름을 두 명이 쓰고 있습니다. 이름을 바꿔 주세요.`);
        const done=await savePeople({api,people:on.map(x=>({name:x.name,appearance:x.appearance,outfit:x.outfit,negative:x.negative,folder:folder??cleanFolder(x.book)})),where,contextKey});
        if(!done)return;markSeen(names);notice(`${done}명을 ${scopeLabel(where)} 인물에 저장했습니다.`);dialog.close();
    }
    source.input.addEventListener('change',()=>void read());
    bar.append(count,every);if(!books)body.append(source.wrap);body.append(search.wrap,bar,list,trouble,place);
    const footer=el('footer','ap2-footer');footer.append(button('양식 보기',()=>{openFormat();},false,'fa-file-lines'),save);dialog.append(footer);
    await read();return dialog;
}

// ---- 채팅을 열 때 ----
const owner=()=>{const c=ctx();return c.groupId?`group:${c.groupId}`:c.characters?.[c.characterId]?.avatar??'';};
const seenOf=()=>{const value=ctx().extensionSettings[SEEN_KEY];return value&&typeof value==='object'&&!Array.isArray(value)?value:{};};
function markSeen(names){
    const key=owner();if(!key||!names.length)return;const seen=seenOf(),mine=Array.isArray(seen[key])?seen[key]:[];delete seen[key];seen[key]=[...new Set([...mine,...names])].slice(-500);
    ctx().extensionSettings[SEEN_KEY]=Object.fromEntries(Object.entries(seen).slice(-500));ctx().saveSettingsDebounced();
}
export function forgetWorld(key){const seen=seenOf();if(Object.hasOwn(seen,key)){delete seen[key];ctx().saveSettingsDebounced();}}
export async function checkWorldPeople(mode){
    const api=host.api;if(mode==='manual'||!api.hasChat())return;const contextKey=api.contextKey(),key=owner();if(!key)return;
    const {people}=collect(await linkedBooks());if(!people.length||contextKey!==api.contextKey())return;
    const where=ctx().groupId?'chat':'character',has=new Set([api.visualSettings(),api.visualSettings(where)].flatMap(x=>(x.library??[]).map(y=>y.name))),seen=new Set(Array.isArray(seenOf()[key])?seenOf()[key]:[]);
    const fresh=people.filter(x=>!has.has(x.name)&&!seen.has(x.name));if(!fresh.length)return;
    const names=fresh.map(x=>x.name),room=PEOPLE_MAX-(api.visualSettings(where).library?.length??0),known=people.length-fresh.length;
    let how='all';
    if(mode==='ask'||fresh.length>room){
        const ask=chooseAction('월드인포의 인물',`이 봇의 월드인포에 씬북+ 인물이 ${fresh.length}명 있습니다: ${names.slice(0,5).join(', ')}${names.length>5?` 외 ${names.length-5}명`:''}.${known?` (이미 등록했거나 알린 인물 ${known}명 제외)`:''} ${fresh.length>room?`남은 자리가 ${Math.max(0,room)}명이라 골라야 합니다.`:'등록할까요?'} 나중에 하려면 인물 탭의 '월드인포에서 가져오기'를 누르세요.`,
            [['pick','골라서 등록',fresh.length>room],...(fresh.length>room?[]:[['all','모두 등록',true]])]);
        const no=[...document.querySelectorAll('dialog.ap2-compact[open]')].at(-1)?.querySelector('footer button');if(no)no.textContent='나중에';how=await ask;
        if(contextKey!==api.contextKey())return; /* 묻는 사이 채팅이 바뀌면 다음에 다시 */
    }
    markSeen(names);if(how==='pick'){await openWorldPeople({scope:where,names});return;}if(how!=='all')return;
    const own=api.hasVisualOverride(where),shared=own?0:api.visualSettings(where).library?.length??0;
    const done=await savePeople({api,people:fresh.map(x=>({...x,folder:cleanFolder(x.book)})),where,contextKey,clash:'skip',start:own?'own':'merge'});
    if(done)notice([`월드인포의 인물 ${done}명을 ${scopeLabel(where)} 인물로 등록했습니다.`,shared?`지금까지 쓰던 ${shared}명도 함께 담은 ${scopeLabel(where)} 전용 목록이 만들어졌습니다.`:'',hiddenNote(api,where)].filter(Boolean).join(' '));
}

// ---- 실리 월드인포 편집 창: 인물 양식이 적힌 항목에만 버튼 ----
export function watchWorldEditor(){
    const list=document.getElementById('world_popup_entries_list');if(!list)return;let timer=0;
    const look=()=>{for(const input of list.querySelectorAll('textarea[name="content"]')){
        const has=/<\s*se?cenebook_add\s*>/i.test(input.value),old=input.parentElement.querySelector(':scope > .scenebook_add_entry');if(!has){old?.remove();continue;}if(old)continue;
        const node=el('div','scenebook_add_entry menu_button menu_button_icon'),icon=el('i','fa-solid fa-user-plus');node.append(icon,el('span','','씬북+ 인물로 저장'));node.style.width='fit-content';node.tabIndex=0;node.setAttribute('role','button');
        const run=event=>{event.preventDefault();event.stopPropagation();const title=input.closest('.world_entry')?.querySelector('[name="comment"]')?.value||'이 항목',select=document.getElementById('world_editor_select'),label=select?.selectedOptions?.[0]?.textContent?.trim()||title;
            openWorldPeople({books:[{label,data:{entries:[{content:input.value,comment:title}]}}]}).catch(e=>notice(e.message,true));};
        node.addEventListener('click',run);node.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')run(event);});input.after(node);
    }};
    const soon=()=>{clearTimeout(timer);timer=setTimeout(look,250);};
    new MutationObserver(soon).observe(list,{childList:true,subtree:true});list.addEventListener('input',event=>{if(event.target?.name==='content')soon();});
}
