// 씬북+ · 프리셋과 인물을 따로 백업하기 (66차)
// 내보내기: 전부 / 프리셋만 / 인물만. 가져오기: 나눠 저장한 파일은 그것만, 전부 든 파일은 무엇을 가져올지 묻습니다.
//  · '프리셋만' · '인물만'은 지금 있는 것에 더합니다(다른 설정 · 자동 삽화는 그대로). 이름이 같고 내용이 다를 때만 한 번 묻습니다.
//  · 프리셋 파일에는 폴더 · ★도, 인물 파일에는 계정 전체와 캐릭터별 인물 · 폴더 · 다른 외형 · 세계관이 들어갑니다.
//  · '현재 채팅' 범위의 인물은 그 채팅 파일에 저장되는 것이라 백업에 들어가지 않습니다.
import { chooseAction, downloadJson } from '../ui.mjs';
import { addonBackup, cleanAddon } from './backup.mjs';
import { driftedPreset, writeActiveStyle } from './style-presets.mjs';

const plain=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const listOf=value=>Array.isArray(value)?value.filter(x=>plain(x)&&typeof x.name==='string'&&x.name.trim()):[];
const ordered=value=>Array.isArray(value)?value.map(ordered):plain(value)?Object.fromEntries(Object.keys(value).sort().map(key=>[key,ordered(value[key])])):value;
const same=(a,b)=>JSON.stringify(ordered(a))===JSON.stringify(ordered(b));
const FOLDERS='autopic2_preset_folders',STARS='autopic2_preset_favorites',FOLDER_STARS='autopic2_preset_folder_favorites';
const pick=(from,keys)=>Object.fromEntries(keys.filter(key=>from?.[key]!==undefined).map(key=>[key,structuredClone(from[key])]));
const VISUAL=['library','world','direction','playerMode'];

// ---- 담기 ----
export const presetPart=(settings,addon)=>({presets:structuredClone(listOf(settings?.presets)),addon:pick(addon,[FOLDERS,STARS,FOLDER_STARS])});
export const peoplePart=settings=>({account:pick(settings,VISUAL),characters:Object.fromEntries(Object.entries(plain(settings?.characterVisuals)?settings.characterVisuals:{}).filter(([key,value])=>key!=='__proto__'&&plain(value)).map(([key,value])=>[key,pick(value,VISUAL)]))});
const heads=people=>[people?.account,...Object.values(plain(people?.characters)?people.characters:{})].reduce((sum,x)=>sum+listOf(x?.library).length,0);

// ---- 더하기 ----
// over: 이름이 같고 내용이 다를 때 파일 것으로 바꿀지. 돌려주는 값: 새 목록과 {added, changed, kept} 이름들
function merge(now,incoming,over,sameItem,put){
    const list=[...now],done={added:[],changed:[],kept:[]},seen=new Set();
    for(const item of incoming){
        if(seen.has(item.name))continue;seen.add(item.name);
        const at=list.findIndex(x=>x.name===item.name);
        if(at<0){list.push(put(item,null,list));done.added.push(item.name);}
        else if(!sameItem(list[at],item)){if(over){list[at]=put(item,list[at],list);done.changed.push(item.name);}else done.kept.push(item.name);}
    }
    return{list,...done};
}
// 저장할 때 빠진 칸이 기본값으로 채워지므로(예전 버전의 파일), 양쪽에 다 있는 칸만 견줍니다.
const samePreset=(a,b)=>{const x=a.config??{},y=b.config??{},keys=Object.keys(x).filter(key=>Object.hasOwn(y,key));return same(pick(x,keys),pick(y,keys))&&(x.look??'')===(y.look??'');}; /* 그림체는 빈 값이면 아예 안 적힐 수 있음 */
const person=({id,folder,...x})=>({appearance:'',outfit:'',negative:'',...x,player:!!x.player,profiles:x.profiles??[],folder:folder||''});
const samePerson=(a,b)=>same(person(a),person(b));
const putPerson=(item,old,list)=>({...structuredClone(item),id:old?.id??(item.id&&!list.some(x=>x.id===item.id)?item.id:crypto.randomUUID())});
export const mergePresets=(now,incoming,over)=>merge(now,listOf(incoming),over,samePreset,item=>structuredClone(item));

// 프리셋을 더한 뒤의 폴더 · ★: 새로 들어온 프리셋 것만 더하고, 원래 있던 프리셋의 폴더 · ★는 그대로 둡니다.
export function mergeMarks(now,incoming,added){
    const mine=new Set(added),folders={...(now[FOLDERS]??{})},had=new Set(Object.values(folders)),next={};
    for(const [name,folder]of Object.entries(incoming[FOLDERS]??{}))if(mine.has(name))folders[name]=folder;
    next[FOLDERS]=folders;
    next[STARS]=[...new Set([...(now[STARS]??[]),...(incoming[STARS]??[]).filter(name=>mine.has(name))])];
    const came=new Set(Object.values(folders).filter(folder=>!had.has(folder)));
    next[FOLDER_STARS]=[...new Set([...(now[FOLDER_STARS]??[]),...(incoming[FOLDER_STARS]??[]).filter(name=>came.has(name))])];
    return next;
}
// settings에 파일의 인물을 더합니다. 세계관 · 연출은 비어 있을 때만 채웁니다.
export function mergePeople(settings,people,over){
    const total={added:0,changed:0,kept:[]},next={};
    const into=(now,file)=>{
        const made=merge(listOf(now?.library),listOf(file?.library),over,samePerson,putPerson);
        total.added+=made.added.length;total.changed+=made.changed.length;total.kept.push(...made.kept);
        const fill=Object.fromEntries(['world','direction'].filter(key=>!String(now?.[key]??'').trim()&&typeof file?.[key]==='string'&&file[key].trim()).map(key=>[key,file[key]]));
        return{...now,library:made.list,...fill};
    };
    Object.assign(next,into(pick(settings,VISUAL),people.account));
    const saved={...(settings.characterVisuals??{})};
    for(const [key,file]of Object.entries(plain(people.characters)?people.characters:{})){
        if(!plain(file)||key==='__proto__')continue;
        const own=Object.hasOwn(saved,key)&&saved[key];
        if(!own&&!listOf(file.library).length)continue; /* 빈 목록을 새로 만들면 그 캐릭터에서 쓰던 계정 전체 인물이 가려짐 */
        saved[key]=into(own||{...pick(file,['world','direction','playerMode']),library:[]},file);
    }
    next.characterVisuals=saved;
    const full=[next,...Object.values(saved)].find(x=>listOf(x?.library).length>100);
    if(full)throw new Error('인물은 한 범위에 100명까지입니다. 몇 명을 지운 뒤 다시 가져와 주세요. 아직 아무것도 바꾸지 않았습니다.');
    return{next,...total};
}

// ---- 화면 ----
export async function exportBackup(api){
    const settings=api.settings(),addon=addonBackup(),presets=presetPart(settings,addon),people=peoplePart(settings),count=heads(people);
    const how=await chooseAction('내보내기',`무엇을 파일로 저장할까요? 프리셋 ${presets.presets.length}개 · 인물 ${count}명(계정 전체 + 캐릭터별).${api.hasVisualOverride('chat')?" '현재 채팅' 범위의 인물은 그 채팅에 저장되어 있어 들어가지 않습니다.":''}`,
        [...(presets.presets.length?[['presets','프리셋만']]:[]),...(count?[['people','인물만']]:[]),['all','전부',true]]);
    if(how==='all')downloadJson({schema:1,settings,addon},'scenebook-settings.json');
    if(how==='presets')downloadJson({schema:1,kind:'presets',...presets},'scenebook-presets.json');
    if(how==='people')downloadJson({schema:1,kind:'people',people},'scenebook-people.json');
}
const clashAsk=(what,names)=>chooseAction(`같은 이름의 ${what}`,`이름은 같은데 내용이 다른 ${what}이 ${names.length}${what==='인물'?'명':'개'} 있습니다: ${names.slice(0,6).join(', ')}${names.length>6?' …':''}. 어떻게 할까요?`,[['skip','지금 것 유지'],['over','파일 것으로 바꾸기',true]]);
const told=(what,unit,added,changed,kept)=>added||changed||kept?`${what}을 가져왔습니다. 더함 ${added}${unit}${changed?` · 바꿈 ${changed}${unit}`:''}${kept?` · 그대로 둠 ${kept}${unit}`:''}.`:`파일의 ${what}이 지금 있는 것과 모두 같습니다.`;
async function importPresets(api,part){
    const file=listOf(part.presets);if(!file.length)throw new Error('이 파일에는 프리셋이 없습니다.');
    let made=mergePresets(api.settings().presets??[],file,false),over=false;
    if(made.kept.length){const how=await clashAsk('프리셋',made.kept);if(!how)return null;over=how==='over';}
    const settings=api.settings();made=mergePresets(settings.presets??[],file,over);
    let note='';
    if(made.added.length||made.changed.length){
        api.saveSettings({...settings,presets:made.list});
        // 적용 중이던 프리셋이 파일 것으로 바뀌면 '고친 내용을 반영할까요?'가 떠서 가져온 것을 옛 설정으로 덮게 됩니다 → 적용 중 표시만 풉니다.
        const now=driftedPreset()?.preset.name;if(now&&[...made.added,...made.changed].includes(now)){writeActiveStyle('');note=` 적용 중이던 “${now}”의 내용이 바뀌었습니다. 새 내용으로 그리려면 프리셋을 다시 적용해 주세요.`;}
    }
    if(made.added.length){
        const c=SillyTavern.getContext();Object.assign(c.extensionSettings,mergeMarks(addonBackup(),cleanAddon(part.addon),made.added));
        c.saveSettingsDebounced();document.dispatchEvent(new CustomEvent('ap2-plus-favorites'));
    }
    return told('프리셋','개',made.added.length,made.changed.length,made.kept.length)+note;
}
async function importPeople(api,people){
    if(!heads(people))throw new Error('이 파일에는 인물이 없습니다.');
    let made=mergePeople(api.settings(),people,false),over=false;
    if(made.kept.length){const how=await clashAsk('인물',made.kept);if(!how)return null;over=how==='over';}
    const settings=api.settings();made=mergePeople(settings,people,over);
    api.saveSettings({...settings,...made.next});
    return told('인물','명',made.added,made.changed,made.kept.length);
}
// 돌려주는 값: 'all' = 전처럼 전부 가져오기, null = 그만둠, {text, how} = 나눠 가져왔고 알릴 말과 가져온 것('presets' | 'people')
export async function importPart(api,data){
    if(data?.schema!==1)return'all'; /* 원본이 형식 오류를 알림 */
    let how=data.kind,presets=data,people=data.people;
    if(how!=='presets'&&how!=='people'){
        if(!plain(data.settings))return'all';
        presets=presetPart(data.settings,data.addon);people=peoplePart(data.settings);
        const n=presets.presets.length,m=heads(people);if(!n&&!m)return'all';
        how=await chooseAction('가져오기',`이 파일에는 설정이 모두 들어 있습니다(프리셋 ${n}개 · 인물 ${m}명). '전부'는 지금 설정 · 프리셋 · 인물을 파일의 것으로 바꿉니다. '프리셋만' · '인물만'은 지금 있는 것에 더하고 다른 설정은 그대로 둡니다.`,
            [...(n?[['presets','프리셋만']]:[]),...(m?[['people','인물만']]:[]),['all','전부',true]]);
        if(!how)return null;if(how==='all')return'all';
    }
    const text=how==='presets'?await importPresets(api,presets):await importPeople(api,people);
    return text?{text,how}:null;
}
