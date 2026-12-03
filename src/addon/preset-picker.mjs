// 씬북+ · 프리셋 고르기 팝업
// 프리셋이 많아져도 찾기 쉽도록, 칸에는 '지금 프리셋 + 고르기' 버튼만 두고 누르면 팝업을 엽니다.
// 팝업: 이름·프롬프트 검색, ★ 즐겨찾기 묶음이 맨 위, 각 줄에서 ★ 켜고 끄기.
// 같은 팝업을 시작 탭 빠른 선택, 맨 위 프리셋 칸, 그림 고치기(연필), 이미지 읽기의 프리셋 삭제에 씁니다.
import { el, button, iconButton, modal, confirmAction, notice } from '../ui.mjs';
import { LOOKS } from '../framing.mjs';

// 즐겨찾기는 프리셋 이름 목록으로 따로 둡니다(원본 설정 정리가 모르는 값을 지우므로).
const FAV_KEY='autopic2_preset_favorites';
const FAV_EVENT='ap2-plus-favorites'; // 즐겨찾기가 바뀌면 열린 목록을 다시 그림
const stContext=()=>{try{return SillyTavern.getContext();}catch{return null;}};
export function presetFavorites(){const value=stContext()?.extensionSettings?.[FAV_KEY];return new Set(Array.isArray(value)?value.filter(x=>typeof x==='string'):[]);}
function writeFavorites(set){const c=stContext();if(!c?.extensionSettings)return;c.extensionSettings[FAV_KEY]=[...set];c.saveSettingsDebounced?.();document.dispatchEvent(new CustomEvent(FAV_EVENT));}
export function setPresetFavorite(name,on){const set=presetFavorites();if(on)set.add(name);else set.delete(name);writeFavorites(set);}
export function renamePresetFavorite(from,to){const set=presetFavorites();if(!set.has(from))return;set.delete(from);set.add(to);writeFavorites(set);}
export function dropPresetFavorites(names){const set=presetFavorites();let changed=false;for(const name of names)changed=set.delete(name)||changed;if(changed)writeFavorites(set);}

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
.ap2-plus-picker-tick{width:18px;height:18px;flex:none;margin:0 4px;accent-color:var(--ap2-fg)}
.ap2-plus-chooser{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;min-width:0}
.ap2-plus-chooser-name{flex:1 1 auto;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}
.ap2-plus-chooser-name[aria-disabled=true]{cursor:default}
.ap2-plus-chooser>.ap2-button{flex:none}
@media (max-width:650px){.ap2-plus-picker .ap2-plus-picker-list{flex:1 1 auto;min-height:0;max-height:none}}
`;
function addStyle(){if(document.getElementById('ap2-plus-picker-css'))return;const style=document.createElement('style');style.id='ap2-plus-picker-css';style.textContent=CSS;document.head.append(style);}

// 팝업 열기.
// presets: 프리셋 목록, current: 지금 고른 번호(-1 없음), noneLabel: '사용 안 함' 줄 이름(없으면 그 줄 없음)
// onPick(index): 한 개 고르기(-1은 noneLabel). multi가 있으면 여러 개 골라 multi.run(indexes)로 넘깁니다(삭제 등).
export function openPresetPicker({title='프리셋 고르기',presets=[],current=-1,noneLabel='',onPick=()=>{},multi=null}){
    addStyle();
    const pick=index=>{dialog.close();Promise.resolve().then(()=>onPick(index)).catch(e=>notice(e.message,true));};
    const {dialog,body}=modal(title,`${presets.length}개 · ★ 즐겨찾기가 맨 위에 보입니다`);dialog.classList.add('ap2-plus-picker');
    const search=el('input','ap2-plus-picker-search');search.type='search';search.placeholder='프리셋 이름 · 프롬프트 검색';search.setAttribute('aria-label','프리셋 검색');
    const list=el('div','ap2-plus-picker-list'),chosen=new Set();
    body.append(search,list);
    let footerButton=null;
    if(multi){
        const footer=el('footer','ap2-footer');
        footerButton=button(multi.label??'삭제',async()=>{
            if(!chosen.size)throw new Error('프리셋을 골라 주세요.');
            const names=[...chosen].map(i=>presets[i]?.name).filter(Boolean);
            if(multi.confirm&&!await confirmAction(multi.confirm.title??title,multi.confirm.message(names),multi.label??'삭제'))return;
            await multi.run([...chosen]);dialog.close();
        },true,multi.icon??'fa-trash-can');
        if(multi.danger)footerButton.classList.add('ap2-danger');
        footer.append(button('취소',()=>dialog.close()),footerButton);dialog.append(footer);
    }
    const sync=()=>{if(footerButton){footerButton.disabled=!chosen.size;footerButton.lastChild.textContent=`${multi.label??'삭제'}${chosen.size?` (${chosen.size})`:''}`;}};
    const row=({preset,index},fav)=>{
        const line=el('div','ap2-plus-picker-row');line.dataset.current=String(index===current);
        const main=el('button','ap2-plus-picker-main');main.type='button';
        main.append(el('span','ap2-plus-picker-name',`${preset.name}${index===current&&!multi?' · 적용 중':''}`),el('span','ap2-plus-picker-preview',presetPreview(preset.config)));
        main.title=preset.config?.style??'';
        let tick=null;
        if(multi){tick=el('input','ap2-plus-picker-tick');tick.type='checkbox';tick.checked=chosen.has(index);tick.setAttribute('aria-label',`${preset.name} 고르기`);
            const toggle=()=>{if(chosen.has(index))chosen.delete(index);else chosen.add(index);tick.checked=chosen.has(index);sync();};
            tick.addEventListener('change',()=>{if(tick.checked!==chosen.has(index))toggle();});main.addEventListener('click',toggle);line.append(tick);}
        else main.addEventListener('click',()=>pick(index));
        const star=iconButton(fav?'즐겨찾기에서 빼기':'즐겨찾기','fa-star',()=>{setPresetFavorite(preset.name,!fav);render();});
        star.classList.add('ap2-plus-picker-star');star.setAttribute('aria-pressed',String(fav));
        line.append(main,star);return line;
    };
    function render(){
        const query=search.value.trim().toLocaleLowerCase(),fav=presetFavorites();list.replaceChildren();
        if(noneLabel&&!multi&&!query){
            const none=el('div','ap2-plus-picker-row');none.dataset.current=String(current<0);
            const main=el('button','ap2-plus-picker-main');main.type='button';main.append(el('span','ap2-plus-picker-name',noneLabel));
            main.addEventListener('click',()=>pick(-1));none.append(main);list.append(none);
        }
        const shown=orderedPresets(presets).filter(x=>matchesQuery(x.preset,query));
        const stars=shown.filter(x=>fav.has(x.preset.name)),rest=shown.filter(x=>!fav.has(x.preset.name));
        if(stars.length){list.append(el('p','ap2-plus-picker-group',`★ 즐겨찾기 ${stars.length}`));for(const x of stars)list.append(row(x,true));}
        if(rest.length){if(stars.length)list.append(el('p','ap2-plus-picker-group',`나머지 ${rest.length}`));for(const x of rest)list.append(row(x,false));}
        if(!shown.length)list.append(el('p','ap2-muted',presets.length?'검색 결과가 없습니다.':'저장한 프리셋이 없습니다.'));
        sync();
    }
    search.addEventListener('input',event=>{event.stopPropagation();render();});
    render();search.focus();
    return dialog;
}

// 칸: '지금 프리셋 이름 [≡]'. 이름이나 아이콘을 누르면 위 팝업.
export function presetChooser({label='프리셋',presets=[],current=-1,noneText='고른 프리셋 없음',noneLabel='',onPick,title}){
    addStyle();
    const wrap=el('div','ap2-field ap2-plus-chooser-field');wrap.append(el('span','ap2-field-label',label));
    const line=el('div','ap2-plus-chooser'),name=el('span','ap2-plus-chooser-name');
    let at=current;
    const show=()=>{name.textContent=presets[at]?.name??noneText;name.title=presets[at]?presetPreview(presets[at].config):'';};
    const pick=()=>openPresetPicker({title:title??label,presets,current:at,noneLabel,onPick:async index=>{const before=at;at=index;show();try{await onPick(index);}catch(e){at=before;show();throw e;}}});
    // 버튼은 아이콘만, 이름 옆에 둡니다. 이름을 눌러도 같은 팝업이 열립니다.
    const open=iconButton(presets.length?'프리셋 고르기':'프리셋 없음','fa-list',pick);
    open.disabled=!presets.length;
    if(presets.length){name.setAttribute('role','button');name.tabIndex=0;name.addEventListener('click',()=>{try{pick();}catch(e){notice(e.message,true);}});name.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick();}});}
    else name.setAttribute('aria-disabled','true');
    line.append(name,open);wrap.append(line);show();
    return{wrap,set(index){at=index;show();},read:()=>at};
}

// '프리셋 · 백업' 목록: 평소에는 ★ 즐겨찾기와 적용 중인 프리셋만, 검색하면 전체에서 찾고,
// '전체 보기'를 누르면 나머지도 펼칩니다. 각 줄의 ★로 즐겨찾기를 켜고 끕니다.
// box: 목록을 넣을 칸, presets: 프리셋 목록, active: 적용 중 번호(-1 없음),
// actions(preset, index): 줄 오른쪽 버튼들(적용·삭제), showAll/setShowAll: 펼친 상태(탭을 다시 그려도 유지)
const BACKUP_CSS='.ap2-plus-backup-star{flex:none}.ap2-plus-backup-star i{opacity:.35}.ap2-plus-backup-star[aria-pressed=true] i{color:#f5b301!important;opacity:1}.ap2-plus-backup-bar{margin:0 0 12px}';
export function backupPresetList({box,presets=[],active=-1,actions,showAll=false,setShowAll=()=>{}}){
    addStyle();
    if(!document.getElementById('ap2-plus-backup-css')){const style=document.createElement('style');style.id='ap2-plus-backup-css';style.textContent=BACKUP_CSS;document.head.append(style);}
    if(!presets.length)return;
    let all=showAll;
    const search=el('input','ap2-plus-picker-search');search.type='search';search.placeholder='프리셋 검색 (전체에서 찾기)';search.setAttribute('aria-label','프리셋 검색');
    const list=el('div','ap2-plus-backup-list'),more=button('',()=>{all=!all;setShowAll(all);render();},false,'fa-list');more.classList.add('ap2-plus-backup-more');
    // '전체 보기' 버튼은 바로 위 '프리셋 저장' 버튼 옆에 둡니다(같은 줄로 묶음).
    const save=box.lastElementChild;
    if(save?.tagName==='BUTTON'){const line=el('div','ap2-actions ap2-plus-backup-bar');save.replaceWith(line);line.append(save,more);box.append(search,list);}
    else box.append(search,list,more);
    function render(){
        const query=search.value.trim().toLocaleLowerCase(),fav=presetFavorites();list.replaceChildren();
        const shown=orderedPresets(presets).filter(({preset,index})=>query?matchesQuery(preset,query):all||fav.has(preset.name)||index===active);
        for(const {preset,index} of shown){
            const on=fav.has(preset.name),row=el('div','ap2-preset-row');
            const star=iconButton(on?'즐겨찾기에서 빼기':'즐겨찾기','fa-star',()=>{setPresetFavorite(preset.name,!on);render();});
            star.classList.add('ap2-plus-backup-star');star.setAttribute('aria-pressed',String(on));
            row.append(star,el('span','',preset.name));
            if(index===active)row.append(el('b','ap2-active-badge','적용 중'));
            row.append(...actions(preset,index));list.append(row);
        }
        const starCount=presets.filter(p=>fav.has(p.name)).length;
        if(!shown.length)list.append(el('p','ap2-muted',query?'검색 결과가 없습니다.':'★ 즐겨찾기한 프리셋이 여기에 보입니다. 전체 보기나 검색에서 ★를 눌러 추가하세요.'));
        else if(!query&&!all&&!starCount)list.append(el('p','ap2-muted','★ 즐겨찾기한 프리셋이 여기에 보입니다. 전체 보기에서 ★를 눌러 추가하세요.'));
        more.hidden=!!query;more.lastChild.textContent=all?'즐겨찾기만 보기':`전체 보기 (${presets.length}개)`;
    }
    search.addEventListener('input',event=>{event.stopPropagation();render();});
    // 다른 곳(고르기 팝업 등)에서 ★를 바꾸면 다시 그림. 목록이 화면에서 빠지면 듣기를 멈춤
    const refresh=()=>{if(!list.isConnected){document.removeEventListener(FAV_EVENT,refresh);return;}render();};
    document.addEventListener(FAV_EVENT,refresh);
    render();
}
