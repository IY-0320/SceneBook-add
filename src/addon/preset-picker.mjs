// 씬북+ · 프리셋 고르기 팝업
// 프리셋이 많아져도 찾기 쉽도록, 칸에는 '지금 프리셋 + 고르기' 버튼만 두고 누르면 팝업을 엽니다.
// 팝업: 이름·프롬프트 검색, ★ 즐겨찾기 묶음이 맨 위, 각 줄에서 ★ 켜고 끄기.
// 같은 팝업을 시작 탭 빠른 선택, 맨 위 프리셋 칸, 그림 고치기(연필), 이미지 읽기의 프리셋 삭제에 씁니다.
import { el, button, iconButton, modal, confirmAction, notice, actionMenu, segmented } from '../ui.mjs';
import { LOOKS } from '../framing.mjs';
import { askFolder, askText, folderHeader, cleanFolder } from './folder-ui.mjs';
import { THUMB_KEY, presetThumbs, renamePresetThumb, dropPresetThumbs, holdUploads, photoCard, presetView, setPresetView, addThumbStyle } from './preset-thumbs.mjs'; // 대표 그림(사진 보기)

// 즐겨찾기는 프리셋 이름 목록으로 따로 둡니다(원본 설정 정리가 모르는 값을 지우므로).
const FAV_KEY='autopic2_preset_favorites';
const FAV_EVENT='ap2-plus-favorites'; // 즐겨찾기가 바뀌면 열린 목록을 다시 그림
const stContext=()=>{try{return SillyTavern.getContext();}catch{return null;}};
export function presetFavorites(){const value=stContext()?.extensionSettings?.[FAV_KEY];return new Set(Array.isArray(value)?value.filter(x=>typeof x==='string'):[]);}
function writeFavorites(set){const c=stContext();if(!c?.extensionSettings)return;c.extensionSettings[FAV_KEY]=[...set];c.saveSettingsDebounced?.();document.dispatchEvent(new CustomEvent(FAV_EVENT));}
export function setPresetFavorite(name,on){const set=presetFavorites();if(on)set.add(name);else set.delete(name);writeFavorites(set);}
// run(프리셋 저장)이 실패하면 ★ · 폴더 · 적용 중 기록을 되돌립니다. (전에는 이름이 거절돼도 기록만 새 이름으로 옮겨졌음 · 50차)
export function keepPresetRecords(run){
    const store=stContext()?.extensionSettings,keys=[FAV_KEY,'autopic2_preset_folders','autopic2_active_style',THUMB_KEY,RENAME_KEY],before=keys.map(key=>structuredClone(store?.[key])),undoUploads=holdUploads();
    try{return run();}
    catch(e){undoUploads();if(store){keys.forEach((key,i)=>{if(before[i]===undefined)delete store[key];else store[key]=before[i];});stContext().saveSettingsDebounced?.();document.dispatchEvent(new CustomEvent(FAV_EVENT));}throw e;}
}
// 이름을 바꾸거나 지우면 ★ · 폴더 · 대표 그림 기록도 같이 고칩니다.
export function renamePresetFavorite(from,to){
    const set=presetFavorites();if(set.has(from)){set.delete(from);set.add(to);writeFavorites(set);}
    const map=presetFolders();if(map[from]){map[to]=map[from];delete map[from];writeFolders(map);}
    renamePresetThumb(from,to);
    logRename(from,to);
}
// 이름을 바꾼 차례 [[전, 후]…](최근 100번). 이전 설정을 복구하거나 설정 파일을 가져와 이름이 되돌아갔을 때 기록을 따라 옮기는 데 씁니다.
const RENAME_KEY='autopic2_preset_renames';
const renameLog=()=>{const value=stContext()?.extensionSettings?.[RENAME_KEY];return Array.isArray(value)?value.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&typeof x[1]==='string'):[];};
function logRename(from,to){const c=stContext();if(!c?.extensionSettings||from===to)return;c.extensionSettings[RENAME_KEY]=[...renameLog(),[from,to]].slice(-100);c.saveSettingsDebounced?.();}
// 프리셋 목록이 통째로 바뀐 뒤에 부릅니다(이전 설정 복구 · 설정 가져오기). before · after: 바뀌기 전과 뒤의 프리셋 목록.
// 사라진 이름과 새로 나타난 이름이 같은 프리셋이면 ★ · 폴더 · 대표 그림 · 적용 중 기록을 새 이름으로 옮깁니다.
//  1) 이름을 바꾼 기록을 따라가고(여러 번 바꿨어도), 2) 기록이 없으면 내용이 똑같은 것이 딱 하나씩일 때만 같은 프리셋으로 봅니다.
export function followPresetNames(before,after){
    const was=new Map((before??[]).map(p=>[p.name,p])),is=new Map((after??[]).map(p=>[p.name,p])),log=renameLog();
    const gone=new Set([...was.keys()].filter(name=>!is.has(name))),moves=[];if(!gone.size)return 0;
    const fresh=[...is.keys()].filter(name=>!was.has(name)),left=[];
    for(const name of fresh){
        let found='';
        for(let i=log.length-1;i>=0&&!found;i--){if(log[i][0]!==name)continue;let at=log[i][1];for(let k=i+1;k<log.length&&!gone.has(at);k++)if(log[k][0]===at)at=log[k][1];if(gone.has(at))found=at;}
        if(found){gone.delete(found);moves.push([found,name]);}else left.push(name);
    }
    const same=(a,b)=>JSON.stringify(was.get(a)?.config)===JSON.stringify(is.get(b)?.config);
    for(const name of left){
        const olds=[...gone].filter(x=>same(x,name));
        if(olds.length!==1||left.filter(x=>same(olds[0],x)).length!==1)continue;
        gone.delete(olds[0]);moves.push([olds[0],name]);
    }
    const store=stContext()?.extensionSettings,active=store?.autopic2_active_style;
    for(const [from,to]of moves){renamePresetFavorite(from,to);if(active===from)store.autopic2_active_style=to;}
    return moves.length;
}
export function dropPresetFavorites(names){
    dropPresetThumbs(names);
    const set=presetFavorites();let changed=false;for(const name of names)changed=set.delete(name)||changed;if(changed)writeFavorites(set);
    const map=presetFolders();let moved=false;for(const name of names)if(map[name]){delete map[name];moved=true;}if(moved)writeFolders(map);
}

// 폴더: {프리셋 이름: 폴더 이름}. 폴더 ★는 폴더 이름 목록. 둘 다 즐겨찾기처럼 따로 둡니다.
const FOLDER_KEY='autopic2_preset_folders',FOLDER_FAV_KEY='autopic2_preset_folder_favorites';
export function presetFolders(){
    const value=stContext()?.extensionSettings?.[FOLDER_KEY];
    return value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).filter(([,f])=>typeof f==='string'&&f)):{};
}
function writeFolders(map){const c=stContext();if(!c?.extensionSettings)return;c.extensionSettings[FOLDER_KEY]=map;c.saveSettingsDebounced?.();document.dispatchEvent(new CustomEvent(FAV_EVENT));}
export function setPresetFolder(names,folder){const map=presetFolders(),name=cleanFolder(folder);for(const n of names){if(name)map[n]=name;else delete map[n];}writeFolders(map);}
export function folderFavorites(){const value=stContext()?.extensionSettings?.[FOLDER_FAV_KEY];return new Set(Array.isArray(value)?value.filter(x=>typeof x==='string'):[]);}
function writeFolderFavorites(set){const c=stContext();if(!c?.extensionSettings)return;c.extensionSettings[FOLDER_FAV_KEY]=[...set];c.saveSettingsDebounced?.();document.dispatchEvent(new CustomEvent(FAV_EVENT));}
export function setFolderFavorite(name,on){const set=folderFavorites();if(on)set.add(name);else set.delete(name);writeFolderFavorites(set);}
export function renamePresetFolder(from,to){
    const map=presetFolders();for(const [k,f]of Object.entries(map))if(f===from)map[k]=to;writeFolders(map);
    const set=folderFavorites();if(set.has(from)){set.delete(from);set.add(to);writeFolderFavorites(set);}
}
export function clearPresetFolder(folder){
    const map=presetFolders();for(const [k,f]of Object.entries(map))if(f===folder)delete map[k];writeFolders(map);
    const set=folderFavorites();if(set.delete(folder))writeFolderFavorites(set);
}
// 지금 있는 프리셋이 쓰는 폴더 이름들(처음 나온 순서)
export const folderNames=presets=>{const map=presetFolders();return[...new Set((presets??[]).map(p=>map[p.name]).filter(Boolean))];};
// 보이는 줄들을 묶음으로: ★ 폴더 → ★ 즐겨찾기 → 다른 폴더 → 나머지. 폴더 안에는 그 폴더 프리셋이 모두 보입니다(★여도).
// shown: [{preset,index}] · 돌려주는 값: [{folder?,star?,label?,items}]
export function presetSections(shown,presets){
    const fav=presetFavorites(),map=presetFolders(),favF=folderFavorites(),names=folderNames(presets);
    const of=x=>map[x.preset.name]||'',sections=[];
    for(const name of names.filter(n=>favF.has(n))){const items=shown.filter(x=>of(x)===name);if(items.length)sections.push({folder:name,star:true,items});}
    const stars=shown.filter(x=>fav.has(x.preset.name));if(stars.length)sections.push({label:`★ 즐겨찾기 ${stars.length}`,items:stars});
    for(const name of names.filter(n=>!favF.has(n))){const items=shown.filter(x=>of(x)===name);if(items.length)sections.push({folder:name,star:false,items});}
    const rest=shown.filter(x=>!of(x)&&!fav.has(x.preset.name));if(rest.length)sections.push({label:sections.length?`나머지 ${rest.length}`:'',items:rest});
    return sections;
}
// 폴더 펼침 상태(창을 다시 열어도 유지). 정한 적 없으면 ★ 폴더만 펼침, 검색 중에는 모두 펼침.
const folderOpen=new Map();
const isOpen=(name,query)=>!!query||(folderOpen.get(name)??folderFavorites().has(name));
// 폴더 머리 줄(⋯: 이름 바꾸기 · 폴더 풀기). redraw(): 목록 다시 그리기
function presetFolderHead(section,{query,redraw,tick=null}){
    const name=section.folder;
    return folderHeader({name,count:section.items.length,open:isOpen(name,query),tick,
        onToggle:()=>{folderOpen.set(name,!isOpen(name,query));redraw();},
        star:{on:section.star,toggle:()=>{setFolderFavorite(name,!section.star);redraw();}},
        menu:[
            {label:'폴더 이름 바꾸기',icon:'fa-pen',run:async()=>{const next=await askText({title:'폴더 이름 바꾸기',label:'폴더 이름',value:name});if(!next||next===name)return;renamePresetFolder(name,next);if(folderOpen.has(name)){folderOpen.set(next,folderOpen.get(name));folderOpen.delete(name);}redraw();}},
            {label:'폴더 풀기 (프리셋은 그대로)',icon:'fa-folder-minus',run:()=>{clearPresetFolder(name);folderOpen.delete(name);redraw();notice(`“${name}” 폴더를 풀었습니다.`);}},
        ]});
}
// 여러 개를 골라 한 번에 폴더에 넣거나 빼기. after(): 옮긴 뒤(목록 다시 그리기 등)
export function movePresetsToFolder(presets,after=null,back=null){
    if(!presets?.length)throw new Error('저장한 프리셋이 없습니다.');
    openPresetPicker({title:'여러 개 폴더로 옮기기',presets,multi:{label:'폴더로',icon:'fa-folder',back,run:async indexes=>{
        const names=indexes.map(i=>presets[i]?.name).filter(Boolean),map=presetFolders();
        const same=new Set(names.map(n=>map[n]||'')),current=same.size===1?[...same][0]||null:null;
        const next=await askFolder({title:'폴더로 옮기기',subtitle:`프리셋 ${names.length}개`,folders:folderNames(presets),current});
        if(next===null)return false;
        setPresetFolder(names,next);if(next)folderOpen.set(next,true);
        notice(next?`프리셋 ${names.length}개를 “${next}” 폴더에 넣었습니다.`:`프리셋 ${names.length}개를 폴더에서 뺐습니다.`);
        await after?.();
    }}});
}
// 프리셋 하나를 폴더에 넣거나 빼기
export async function choosePresetFolder(preset,presets){
    const map=presetFolders(),next=await askFolder({title:'프리셋 폴더',subtitle:preset.name,folders:folderNames(presets),current:map[preset.name]||null});
    if(next===null)return false;setPresetFolder([preset.name],next);notice(next?`“${preset.name}”을 “${next}” 폴더에 넣었습니다.`:`“${preset.name}”을 폴더에서 뺐습니다.`);return true;
}

// [{preset,index}]: ★ 먼저, 그 안에서는 저장한 순서
export function orderedPresets(presets){
    const fav=presetFavorites(),all=(presets??[]).map((preset,index)=>({preset,index}));
    return[...all.filter(x=>fav.has(x.preset.name)),...all.filter(x=>!fav.has(x.preset.name))];
}
const lookName=config=>config?.look?LOOKS.find(([id])=>id===config.look)?.[1]??'':''; /* 그림체 없음('')은 적지 않음 */
export function presetPreview(config){
    const look=lookName(config),style=String(config?.style??'').replace(/\s+/g,' ').trim();
    return[look,style?style.slice(0,90)+(style.length>90?'…':''):'메인 프롬프트 없음'].filter(Boolean).join(' · ');
}
// 프리셋 목록을 보여 주는 탭(시작 탭 빠른 선택 등)을 다시 그릴지 정하는 값: 프리셋 이름들 + 적용 중 번호
export const presetSignature=api=>JSON.stringify([(api.settings().presets??[]).map(p=>p.name),api.activeStyle?.()??-1]);
export const matchesQuery=(preset,query)=>!query||[preset.name,preset.config?.style,preset.config?.negative,lookName(preset.config)].join(' ').toLocaleLowerCase().includes(query);

const CSS=`
.ap2-plus-picker .ap2-body{display:flex;flex-direction:column;gap:10px}
.ap2-plus-picker-search{box-sizing:border-box;width:100%;min-height:40px;padding:0 12px;border-radius:12px;border:1px solid var(--ap2-line);background:var(--ap2-1);color:inherit;font:inherit}
.ap2-plus-picker-list{display:flex;flex-direction:column;gap:6px;max-height:min(60vh,520px);overflow:auto;overscroll-behavior:contain}
.ap2-plus-picker-group{margin:6px 2px 0;font-size:.82em;opacity:.7}
.ap2-plus-picker-row{display:flex;align-items:center;gap:8px;min-width:0;padding:6px 8px 6px 6px;border-radius:12px;background:var(--ap2-1)}
.ap2-plus-picker-row[data-current=true]{outline:1.5px solid var(--ap2-fg);outline-offset:-1.5px}
.ap2-plus-picker-main{all:unset;box-sizing:border-box;flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;padding:4px 2px;cursor:pointer}
.ap2-plus-picker-main:focus-visible{outline:2px solid var(--ap2-fg);border-radius:8px}
.ap2-plus-picker-name{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ap2-plus-picker-preview{font-size:.82em;opacity:.65;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ap2-plus-picker-star i{color:var(--ap2-fg)!important;opacity:.35}
.ap2-plus-picker-star[aria-pressed=true] i{color:#f5b301!important;opacity:1}
.ap2-plus-picker-tick{flex:none;background:none!important}.ap2-plus-picker-tick i{font-size:1.15em}.ap2-plus-picker-tick[aria-pressed=false] i{opacity:.55}
.ap2-plus-picker-folder{flex:none;background:none!important}.ap2-plus-picker-folder i{opacity:.35}.ap2-plus-picker-folder[data-on=true] i{opacity:.8}
.ap2-plus-picker-row.ap2-plus-in-folder{margin-left:14px}
.ap2-plus-picker-bulk{display:flex;justify-content:flex-end;align-items:center;gap:6px}.ap2-plus-picker-views{margin-right:auto;flex-wrap:nowrap}
.ap2-plus-picker-list>.ap2-plus-folder-head{background:var(--ap2-1)}
.ap2-plus-chooser{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;min-width:0}
.ap2-plus-chooser-name{flex:1 1 auto;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}
.ap2-plus-chooser-name[aria-disabled=true]{cursor:default}
.ap2-plus-chooser>.ap2-button{flex:none}
@media (max-width:650px){.ap2-plus-picker .ap2-plus-picker-list{flex:1 1 auto;min-height:0;max-height:none}}
`;
function addStyle(){if(document.getElementById('ap2-plus-picker-css'))return;const style=document.createElement('style');style.id='ap2-plus-picker-css';style.textContent=CSS;document.head.append(style);}

// 검색 칸: 글자마다 전부 다시 그리지 않고, 입력이 잠깐 멈추면 한 번 그립니다.
const later=render=>{let timer=0;return event=>{event.stopPropagation();clearTimeout(timer);timer=setTimeout(render,120);};};

// 팝업 열기.
// presets: 프리셋 목록, current: 지금 고른 번호(-1 없음), currentLabel: 그 줄에 붙는 말, noneLabel: '사용 안 함' 줄 이름(없으면 그 줄 없음)
// onPick(index): 한 개 고르기(-1은 noneLabel). multi가 있으면 여러 개 골라 multi.run(indexes)로 넘깁니다(삭제 등).
export function openPresetPicker(options={}){
    const {title='프리셋 고르기',presets=[],current=-1,currentLabel='적용 중',noneLabel='',onPick=()=>{},multi=null,checked=[]}=options;
    addStyle();
    const pick=index=>{dialog.close();Promise.resolve().then(()=>onPick(index)).catch(e=>notice(e.message,true));};
    const {dialog,body}=modal(title,`${presets.length}개 · ★ 즐겨찾기가 맨 위에 보입니다`);dialog.classList.add('ap2-plus-picker');
    const search=el('input','ap2-plus-picker-search');search.type='search';search.placeholder='프리셋 이름 · 프롬프트 검색';search.setAttribute('aria-label','프리셋 검색');
    const list=el('div','ap2-plus-picker-list'),chosen=new Set(checked.filter(i=>presets[i]));
    body.append(search);
    // 여러 개 고르기: 보이는 것 전체 고르기 / 전체 풀기
    let allButton=null,visible=[];
    // 하나씩 고르는 창: '여러 개 폴더로' → 여러 개 고르는 창으로 바꿔 엽니다.
    if(!multi&&presets.length>1){const bar=el('div','ap2-plus-picker-bulk');bar.append(button('여러 개 폴더로',()=>{dialog.close();movePresetsToFolder(presets,null,()=>openPresetPicker(options)) /* 취소하면 하나씩 고르는 창으로 돌아감 */;},false,'fa-folder-tree'));body.append(bar);}
    if(multi){const bar=el('div','ap2-plus-picker-bulk');allButton=button('전체 선택',()=>{const every=visible.length&&visible.every(i=>chosen.has(i));for(const i of visible){if(every)chosen.delete(i);else chosen.add(i);}render();},false,'fa-check-double');bar.append(allButton);body.append(bar);}
    // 하나씩 고르는 창에는 목록 · 사진 보기. 여러 개 고르기(삭제 · 폴더)는 목록으로만 합니다.
    let photo=!multi&&presetView()==='photo';
    const now=el('p','ap2-plus-picker-group');
    if(!multi&&presets.length){
        addThumbStyle();
        const views=segmented('프리셋 보기',[['list','목록'],['photo','사진']],photo?'photo':'list',value=>{photo=value==='photo';setPresetView(value);last=null;render();});views.wrap.classList.add('ap2-plus-picker-views');
        let bar=body.querySelector('.ap2-plus-picker-bulk');if(!bar){bar=el('div','ap2-plus-picker-bulk');body.append(bar);}
        bar.prepend(views.wrap);body.append(now);
    }
    body.append(list);
    let footerButton=null;
    if(multi){
        const footer=el('footer','ap2-footer');
        footerButton=button(multi.label??'삭제',async()=>{
            if(!chosen.size)throw new Error('프리셋을 골라 주세요.');
            const names=[...chosen].map(i=>presets[i]?.name).filter(Boolean);
            if(multi.confirm&&!await confirmAction(multi.confirm.title??title,multi.confirm.message(names),multi.label??'삭제'))return;
            if(await multi.run([...chosen])===false)return; /* false: 창을 닫지 않음(폴더 고르기를 취소한 경우 등) */dialog.close();
        },true,multi.icon??'fa-trash-can');
        if(multi.danger)footerButton.classList.add('ap2-danger');
        footer.append(button('취소',()=>{dialog.close();multi.back?.();}),footerButton);dialog.append(footer);
    }
    const sync=()=>{if(footerButton){footerButton.disabled=!chosen.size;footerButton.lastChild.textContent=`${multi.label??'삭제'}${chosen.size?` (${chosen.size})`:''}`;}if(allButton)allButton.lastChild.textContent=visible.length&&visible.every(i=>chosen.has(i))?'전체 해제':`전체 선택${visible.length?` (${visible.length})`:''}`;};
    let map={}; /* 폴더 목록은 다시 그릴 때 한 번만 읽습니다 */
    const row=({preset,index},fav)=>{
        const line=el('div','ap2-plus-picker-row');line.dataset.current=String(index===current);
        const main=el('button','ap2-plus-picker-main');main.type='button';
        main.append(el('span','ap2-plus-picker-name',`${preset.name}${index===current&&!multi?` · ${currentLabel}`:''}`),el('span','ap2-plus-picker-preview',presetPreview(preset.config)));
        main.title=preset.config?.style??'';
        let tick=null;
        if(multi){
            // 테마가 체크 칸을 까맣게 칠하므로 아이콘으로 그립니다(□ · ☑). 폴더 머리 줄 표시도 같이 바뀌게 다시 그립니다.
            const on=chosen.has(index),toggle=()=>{if(chosen.has(index))chosen.delete(index);else chosen.add(index);render();};
            tick=iconButton(`${preset.name} ${on?'풀기':'고르기'}`,'fa-square-check',toggle);tick.classList.add('ap2-plus-picker-tick');tick.setAttribute('aria-pressed',String(on));
            if(!on)tick.querySelector('i')?.classList.replace('fa-solid','fa-regular'),tick.querySelector('i')?.classList.replace('fa-square-check','fa-square');
            line.dataset.picked=String(on);main.addEventListener('click',toggle);line.append(tick);}
        else main.addEventListener('click',()=>pick(index));
        const star=iconButton(fav?'즐겨찾기에서 빼기':'즐겨찾기','fa-star',()=>{setPresetFavorite(preset.name,!fav);render();});
        star.classList.add('ap2-plus-picker-star');star.setAttribute('aria-pressed',String(fav));
        const folder=map[preset.name]||'',move=iconButton(folder?`폴더: ${folder} (바꾸기)`:'폴더에 넣기',folder?'fa-folder':'fa-folder-plus',async()=>{if(await choosePresetFolder(preset,presets))render();});
        move.classList.add('ap2-plus-picker-folder');if(folder)move.dataset.on='true';
        line.append(main,move,star);return line;
    };
    let thumbs=new Map(),last=null; /* last: 바로 전 검색어. 같으면(★ · 폴더만 바꿈) 보던 자리를 지킵니다 */
    const card=({preset,index},fav)=>photoCard({name:preset.name,text:presetPreview(preset.config),thumb:thumbs.get(preset.name)??null,current:index===current,currentLabel,fav,
        onPick:()=>pick(index),onStar:()=>{setPresetFavorite(preset.name,!fav);render();},onChange:render});
    function render(){
        const query=search.value.trim().toLocaleLowerCase(),fav=presetFavorites(),top=query===last?list.scrollTop:0;last=query;map=presetFolders();list.replaceChildren();
        list.dataset.view=photo?'photo':'list';if(photo)thumbs=presetThumbs();
        now.textContent=photo&&presets[current]?`${currentLabel} · ${presets[current].name}`:'';now.hidden=!now.textContent;
        const draw=photo?card:row;
        if(noneLabel&&!multi&&!query){
            const none=el('div','ap2-plus-picker-row');none.dataset.current=String(current<0);
            const main=el('button','ap2-plus-picker-main');main.type='button';main.append(el('span','ap2-plus-picker-name',noneLabel));
            main.addEventListener('click',()=>pick(-1));none.append(main);list.append(none);
        }
        const shown=orderedPresets(presets).filter(x=>matchesQuery(x.preset,query));
        visible=shown.map(x=>x.index);
        for(const section of presetSections(shown,presets)){
            if(section.folder){
                const ids=section.items.map(x=>x.index),on=ids.filter(i=>chosen.has(i)).length;
                const tick=multi?{checked:on===ids.length,indeterminate:on>0&&on<ids.length,change:value=>{for(const i of ids){if(value)chosen.add(i);else chosen.delete(i);}render();}}:null;
                list.append(presetFolderHead(section,{query,redraw:render,tick}));
                if(!isOpen(section.folder,query))continue;
                for(const x of section.items){const r=draw(x,fav.has(x.preset.name));r.classList.add('ap2-plus-in-folder');list.append(r);}
            }else{
                if(section.label)list.append(el('p','ap2-plus-picker-group',section.label));
                for(const x of section.items)list.append(draw(x,fav.has(x.preset.name)));
            }
        }
        if(!shown.length)list.append(el('p','ap2-muted',presets.length?'검색 결과가 없습니다.':'저장한 프리셋이 없습니다.'));
        sync();if(top)list.scrollTop=top;
    }
    search.addEventListener('input',later(render));
    render();search.focus();
    return dialog;
}

// 칸: '지금 프리셋 이름 [≡]'. 이름이나 아이콘을 누르면 위 팝업.
export function presetChooser({label='프리셋',presets=[],current=-1,currentLabel,noneText='고른 프리셋 없음',noneLabel='',onPick,title}){
    addStyle();
    const wrap=el('div','ap2-field ap2-plus-chooser-field');wrap.append(el('span','ap2-field-label',label));
    const line=el('div','ap2-plus-chooser'),name=el('span','ap2-plus-chooser-name');
    let at=current;
    const show=()=>{name.textContent=presets[at]?.name??noneText;name.title=presets[at]?presetPreview(presets[at].config):'';};
    const pick=()=>openPresetPicker({title:title??label,presets,current:at,currentLabel,noneLabel,onPick:async index=>{const before=at;at=index;show();try{await onPick(index);}catch(e){at=before;show();throw e;}}});
    // 버튼은 아이콘만, 이름 옆에 둡니다. 이름을 눌러도 같은 팝업이 열립니다.
    const open=iconButton(presets.length?'프리셋 고르기':'프리셋 없음','fa-list',pick);
    open.disabled=!presets.length;
    if(presets.length){name.setAttribute('role','button');name.tabIndex=0;name.addEventListener('click',()=>{try{pick();}catch(e){notice(e.message,true);}});name.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick();}});}
    else name.setAttribute('aria-disabled','true');
    line.append(name,open);wrap.append(line);show();
    return{wrap,set(index){at=index;show();},read:()=>at};
}

// '프리셋 · 백업' 칸 (목록만 + 메뉴):
//  맨 위 줄: 설명 · [+ 새로 저장] · [⋯](전체 보기 · 이전 설정 · 내보내기 · 가져오기)
//  검색 칸, 그 아래 프리셋 줄: ★ · 이름 · 적용 중 · [적용] · [⋮](적용 · 삭제)
// 평소에는 ★ 즐겨찾기와 적용 중인 프리셋만, 검색하면 전체에서 찾고, '전체 보기'로 나머지도 펼칩니다.
// 원본의 이름 칸·저장 버튼·이전 설정·내보내기·가져오기는 그대로 두고 숨긴 뒤 이 버튼들이 대신 누릅니다(원본 저장 동작 그대로).
// box: 칸, presets: 프리셋 목록, active: 적용 중 번호(-1 없음), actions(preset,index): [적용, 삭제] 버튼,
// showAll/setShowAll: 펼친 상태(탭을 다시 그려도 유지). 원본 버튼이 다 붙은 뒤 tidyBackupBox(box)를 부릅니다.
const BACKUP_CSS=`
.ap2-plus-backup-top{display:flex;align-items:center;gap:6px;margin:0 0 10px}
.ap2-plus-backup-top>.ap2-muted{flex:1;min-width:0;margin:0}
.ap2-plus-backup-top>.ap2-button,.ap2-plus-backup-top .ap2-menu-trigger{flex:none}
.ap2-plus-backup-list{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.ap2-plus-backup-list .ap2-preset-row{gap:8px;padding:4px 4px 4px 4px;border-radius:12px;background:var(--ap2-1)}
.ap2-plus-backup-list .ap2-preset-row>span{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;overflow-wrap:normal}
.ap2-plus-backup-star{flex:none;background:none!important}.ap2-plus-backup-star i{opacity:.35}.ap2-plus-backup-star[aria-pressed=true] i{color:#f5b301!important;opacity:1}
.ap2-plus-backup-list .ap2-action-menu{flex:none}
.ap2-plus-backup-list .ap2-preset-row.ap2-plus-in-folder{margin-left:14px}
.ap2-plus-backup-list>.ap2-plus-folder-head{background:var(--ap2-1)}
.ap2-plus-backup-hidden{display:none!important}
`;
function askName(onSave){
    const {dialog,body}=modal('새 프리셋 저장');dialog.classList.add('ap2-plus-center');
    body.append(el('p','ap2-muted','지금 설정(모델·크기·프롬프트·참조)을 이 이름으로 저장합니다.'));
    const input=el('input','ap2-plus-picker-search');input.placeholder='새 프리셋 이름';input.maxLength=100;input.setAttribute('aria-label','새 프리셋 이름');body.append(input);
    const footer=el('footer','ap2-footer');
    const save=async()=>{const name=input.value.trim();if(!name){notice('프리셋 이름을 입력하세요.',true);input.focus();return;}if(await onSave(name)!==false)dialog.close();};
    footer.append(button('취소',()=>dialog.close()),button('저장',save,true,'fa-plus'));dialog.append(footer);
    input.addEventListener('input',e=>e.stopPropagation());input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void save();}});
    requestAnimationFrame(()=>input.focus());
}
export function backupPresetList({box,presets=[],active=-1,actions,showAll=false,setShowAll=()=>{},listen}){
    addStyle();
    if(!document.getElementById('ap2-plus-backup-css')){const style=document.createElement('style');style.id='ap2-plus-backup-css';style.textContent=BACKUP_CSS;document.head.append(style);}
    let all=showAll;
    // 원본 이름 칸·저장 버튼은 숨기고 맨 위 [+ 새로 저장]이 대신 씁니다.
    const nameField=box.querySelector('.ap2-field'),saveButton=box.lastElementChild?.tagName==='BUTTON'?box.lastElementChild:null;
    nameField?.classList.add('ap2-plus-backup-hidden');saveButton?.classList.add('ap2-plus-backup-hidden');
    const desc=box.querySelector(':scope > p.ap2-muted'),top=el('div','ap2-plus-backup-top');
    if(desc)desc.replaceWith(top);top.append(desc??el('p','ap2-muted',''));
    const add=button('새로 저장',()=>askName(async name=>{const input=nameField?.querySelector('input');if(!input||!saveButton)return false;input.value=name;saveButton.click();return true;}),true,'fa-plus');
    top.append(add);if(!desc)box.prepend(top);
    box._plusBackup={top,extras:[],all:()=>all,toggle:()=>{all=!all;setShowAll(all);render();},count:presets.length,presets:()=>presets,redraw:()=>render()};
    rebuildMenu(box);
    if(!presets.length)return;
    const search=el('input','ap2-plus-picker-search');search.type='search';search.placeholder=`프리셋 검색 (${presets.length}개)`;search.setAttribute('aria-label','프리셋 검색');
    const list=el('div','ap2-plus-backup-list');box.append(search,list);
    function render(){
        const query=search.value.trim().toLocaleLowerCase(),fav=presetFavorites();list.replaceChildren();
        const map=presetFolders(),favF=folderFavorites();
        const shown=orderedPresets(presets).filter(({preset,index})=>query?matchesQuery(preset,query):all||fav.has(preset.name)||index===active||favF.has(map[preset.name]));
        const line=({preset,index})=>{
            const on=fav.has(preset.name),row=el('div','ap2-preset-row');
            const star=iconButton(on?'즐겨찾기에서 빼기':'즐겨찾기','fa-star',()=>{setPresetFavorite(preset.name,!on);render();});
            star.classList.add('ap2-plus-backup-star');star.setAttribute('aria-pressed',String(on));
            const name=el('span','',preset.name);name.title=presetPreview(preset.config);row.append(star,name);
            const [apply,remove]=actions(preset,index);
            if(index===active)row.append(el('b','ap2-active-badge','적용 중'));else row.append(apply);
            const menu=actionMenu([{label:'적용',icon:'fa-check',run:()=>apply.click()},{label:map[preset.name]?`폴더 바꾸기 · ${map[preset.name]}`:'폴더에 넣기',icon:'fa-folder',run:async()=>{if(await choosePresetFolder(preset,presets))render();}},{label:'삭제',icon:'fa-trash-can',danger:true,run:()=>remove.click()}],`${preset.name} 더 보기`,{compact:true});
            menu.querySelector('.ap2-menu-trigger i')?.classList.replace('fa-ellipsis','fa-ellipsis-vertical');
            row.append(menu);return row;
        };
        for(const section of presetSections(shown,presets)){
            if(section.folder){
                list.append(presetFolderHead(section,{query,redraw:render}));
                if(!isOpen(section.folder,query))continue;
                for(const x of section.items){const r=line(x);r.classList.add('ap2-plus-in-folder');list.append(r);}
            }else{
                if(section.label)list.append(el('p','ap2-plus-picker-group',section.label));
                for(const x of section.items)list.append(line(x));
            }
        }
        const starCount=presets.filter(p=>fav.has(p.name)).length;
        if(!shown.length)list.append(el('p','ap2-muted',query?'검색 결과가 없습니다.':'★ 즐겨찾기한 프리셋이 여기에 보입니다. ⋯ 메뉴의 전체 보기나 검색에서 ★를 눌러 추가하세요.'));
        else if(!query&&!all&&!starCount&&!shown.some(x=>favF.has(map[x.preset.name])))list.append(el('p','ap2-muted','★ 즐겨찾기한 프리셋이 여기에 보입니다. ⋯ 메뉴의 전체 보기에서 ★를 눌러 추가하세요.'));
        rebuildMenu(box);
    }
    search.addEventListener('input',later(render));
    // 다른 곳(고르기 팝업 등)에서 ★를 바꾸면 다시 그림. 목록이 화면에서 빠지면 듣기를 멈춤
    listen([FAV_EVENT],()=>render());
    render();
}
// 맨 위 ⋯ 메뉴: 전체 보기 / 즐겨찾기만 보기 + 원본 이전 설정·내보내기·가져오기
function rebuildMenu(box){
    const state=box._plusBackup;if(!state)return;
    const items=[];
    if(state.count)items.push({label:state.all()?'즐겨찾기만 보기':`전체 보기 (${state.count}개)`,icon:'fa-list',run:state.toggle});
    if(state.count>1)items.push({label:'여러 개 폴더로 옮기기',icon:'fa-folder-tree',run:()=>movePresetsToFolder(state.presets(),state.redraw)});
    for(const b of state.extras)items.push({label:b.textContent.trim(),icon:[...(b.querySelector('i')?.classList??[])].find(c=>c.startsWith('fa-')&&c!=='fa-solid')??'',run:()=>b.click()});
    const menu=actionMenu(items,'프리셋 메뉴',{compact:true});
    state.menu?state.menu.replaceWith(menu):state.top.append(menu);state.menu=menu;
}
// 원본 '이전 설정 · 내보내기 · 가져오기' 줄을 숨기고 ⋯ 메뉴로 옮깁니다.
export function tidyBackupBox(box){
    const state=box._plusBackup;if(!state)return;
    const row=[...box.querySelectorAll(':scope > .ap2-actions')].pop();if(!row)return;
    state.extras=[...row.querySelectorAll(':scope > button')];row.classList.add('ap2-plus-backup-hidden');
    rebuildMenu(box);
}

// 프리셋 칸 '적용 중 · 이름' 설명: 처음엔 접힘, 사용자가 펼치면 이번 접속 동안 펼친 채로 (studio.mjs [add])
let detailOpen=false;
export function presetDetailFold(detail){
    detail.open=detailOpen;
    detail.addEventListener('toggle',()=>{detailOpen=detail.open;});
}
