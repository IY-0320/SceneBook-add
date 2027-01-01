// 씬북+ · 설정 내보내기/가져오기에 씬북+ 자료도 담기 (50차)
// 프리셋 폴더 · ★ · 저장한 지시문 · 출력 규칙 · 적용 중인 프리셋 · 탭 순서 · 스위치는 원본 설정과 따로 저장되어,
// 전에는 내보낸 파일에 빠져 있었습니다. 파일의 addon 칸에 함께 적고, 가져올 때 하나씩 모양을 확인해 넣습니다.
// 이 칸이 없는 예전 파일도 그대로 가져올 수 있습니다.
import { chooseAction } from '../ui.mjs';
import { cleanModes } from './card-people.mjs';
import { cleanEpisodeChoice } from './episode-ui.mjs';
import { cleanFolder } from './folder-ui.mjs';

const store=()=>{try{return SillyTavern.getContext().extensionSettings;}catch{return null;}};
const word=(value,max=100)=>typeof value==='string'&&value.trim()&&value.length<=max?value:'';
const plain=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const names=value=>Array.isArray(value)?[...new Set(value.map(x=>word(x)).filter(Boolean))].slice(0,5000):undefined;
const long=value=>typeof value==='string'&&value.length<=30000?value:'';
const part=value=>({prompt:long(value?.prompt),rules:long(value?.rules)});
const listed=(value,make)=>(Array.isArray(value)?value:[]).filter(x=>plain(x)&&word(x.name)).slice(0,30).map(x=>({name:x.name,...make(x)}));
const onOff=value=>typeof value==='boolean'?value:undefined;
// 저장 키 → 모양 확인. undefined를 돌려주면 넣지 않습니다.
const CLEAN={
    autopic2_preset_favorites:names,
    autopic2_preset_folders:value=>plain(value)?Object.fromEntries(Object.entries(value).map(([name,folder])=>[word(name),typeof folder==='string'?cleanFolder(folder):'']).filter(([name,folder])=>name&&name!=='__proto__'&&folder).slice(0,5000)):undefined,
    autopic2_preset_folder_favorites:names,
    autopic2_prompt_presets:value=>plain(value)?{analysis:listed(value.analysis,part),injection:listed(value.injection,part),sets:listed(value.sets,x=>({analysis:part(x.analysis),injection:part(x.injection)}))}:undefined,
    autopic2_output_rules:value=>plain(value)?{analysis:long(value.analysis),injection:long(value.injection)}:undefined,
    autopic2_active_style:value=>typeof value==='string'&&value.length<=100?value:undefined,
    autopic2_tab_order:names,
    autopic2_selection_draw:onOff,
    autopic2_save_metadata:onOff,
    autopic2_people_import:cleanModes,
    autopic2_scene_link:onOff,
    autopic2_episode:value=>plain(value)?cleanEpisodeChoice(value):undefined,
};
// 바꾸기 전에 물어볼 것(사용자가 직접 만든 자료)
const ASK={autopic2_preset_folders:'프리셋 폴더',autopic2_preset_favorites:'★ 즐겨찾기',autopic2_preset_folder_favorites:'폴더 ★',autopic2_prompt_presets:'저장한 지시문',autopic2_output_rules:'출력 규칙'};
const clean=source=>Object.fromEntries(Object.entries(CLEAN).map(([key,check])=>[key,plain(source)&&Object.hasOwn(source,key)?check(source[key]):undefined]).filter(([,value])=>value!==undefined));
const filled=value=>Array.isArray(value)?value.length>0:plain(value)?Object.values(value).some(filled):typeof value==='string'?!!value.trim():false;

export const addonBackup=()=>clean(store()??{});
export const cleanAddon=value=>clean(value); // 나눠 백업하기(split-backup.mjs)에서도 같은 확인
// 가져오기 전에: 지금 자료와 다르면 어떻게 할지 묻습니다. 넣을 자료({}=그대로 둠)를, 취소하면 null을 돌려줍니다.
export async function askAddonRestore(file){
    if(!plain(file?.addon))return{};
    const incoming=clean(file.addon),now=addonBackup();
    const clash=Object.keys(ASK).filter(key=>incoming[key]!==undefined&&filled(now[key])&&JSON.stringify(now[key])!==JSON.stringify(incoming[key]));
    if(!clash.length)return incoming;
    const how=await chooseAction('설정 가져오기',`이 파일에는 씬북+ 자료도 들어 있습니다. 지금 있는 것(${clash.map(key=>ASK[key]).join(', ')})을 파일의 것으로 바꿀까요?`,[['keep','지금 것 유지'],['replace','파일 것으로 바꾸기',true]]);
    if(!how)return null;
    if(how==='keep')for(const key of clash)delete incoming[key];
    return incoming;
}
export function restoreAddon(incoming){
    const target=store();if(!target||!Object.keys(incoming??{}).length)return false;
    Object.assign(target,incoming);SillyTavern.getContext().saveSettingsDebounced();
    document.dispatchEvent(new CustomEvent('ap2-plus-favorites'));
    return true;
}
