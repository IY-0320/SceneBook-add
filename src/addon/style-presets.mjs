// 씬북+ · 프리셋 그림체 빠른 선택
// '프리셋 · 백업'에 저장한 프리셋을 바로 고르고, 지금 적용 중인 프리셋을 표시하며,
// 이미 만든 그림을 다시 만들 때 적용 중인 프리셋의 그림체를 반영합니다.
import { host } from './host.mjs';
import { splitLook } from '../framing.mjs';
import { MODELS } from '../../plugin/core.mjs';
import { presetChooser } from './preset-picker.mjs';

const STYLE_STORE='scenebook-active-style';
export const STYLE_NONE='\u0000none';
// 그림체로 취급하는 항목. 가로·세로 크기와 시드는 그림마다 따로 유지합니다.
const STYLE_KEYS=['model','steps','scale','sampler','scheduler','cfgRescale','style','negative','look','quality','references','useCoords','useOrder'];
const ASK_KEYS=['steps','scale','sampler','scheduler','cfgRescale','quality','references']; /* 프리셋 칸이 적용할 때 되돌리는 값만: 인물 좌표 · 순서는 안 되돌리므로 넣지 않음 */
const sameValue=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
// 고른 프리셋 이름은 설정 파일(extensionSettings.autopic2_active_style)에 둡니다. 휴대폰·PC 어디서 골라도 같게 보이도록.
// 원본 설정(autopic2)은 모르는 값을 지우므로 따로 둡니다. 예전 브라우저 저장(localStorage)은 한 번 옮깁니다.
const ACTIVE_KEY='autopic2_active_style';
const stContext=()=>{try{return SillyTavern.getContext();}catch{return null;}};
const readActiveStyle=()=>{
    const c=stContext(),saved=c?.extensionSettings?.[ACTIVE_KEY];
    if(typeof saved==='string')return saved;
    let old='';try{old=localStorage.getItem(STYLE_STORE)||'';}catch{}
    if(old&&c?.extensionSettings){c.extensionSettings[ACTIVE_KEY]=old;c.saveSettingsDebounced?.();}
    return old;
};
export const writeActiveStyle=name=>{
    const c=stContext();if(c?.extensionSettings){c.extensionSettings[ACTIVE_KEY]=name||'';c.saveSettingsDebounced?.();}
    try{localStorage.removeItem(STYLE_STORE);}catch{}
};
// look(원본의 '그림체' 선택)이 없는 프리셋은 적용해도 look이 바뀌지 않으므로 비교하지 않습니다.
export const matchesStyle=(preset,now)=>{
    const config=preset?.config;if(!config)return false;
    if(!['style','negative','model'].every(k=>sameValue(config[k],now?.[k])))return false;
    return typeof config.look!=='string'||(config.look||'')===(now?.look||'');
};

// 지금 적용 중인 프리셋 번호 (없으면 -1)
export function activeStyleIndex(){
    const now=host.settings(),list=now.presets??[],name=readActiveStyle();
    if(name===STYLE_NONE)return -1;
    if(name){const i=list.findIndex(p=>p.name===name&&matchesStyle(p,now));if(i>=0)return i;}
    return list.findIndex(p=>matchesStyle(p,now));
}
// 적용해 둔 프리셋이 있는데 그 뒤 그림체 설정(메인 프롬프트 · UC · 그림체 · 모델)을 고쳐 프리셋과 달라졌으면 {preset,index}
export function driftedPreset(){
    const name=readActiveStyle();if(!name||name===STYLE_NONE)return null;
    const now=host.settings(),index=(now.presets??[]).findIndex(p=>p.name===name);
    if(index<0)return null;
    const preset=now.presets[index],clear=preset.config?.transparent!==undefined&&!!preset.config.transparent!==!!now.transparent;
    // 투명 배경은 '지금 적용 중인 프리셋' 판단(matchesStyle)에는 넣지 않고, 달라졌는지 묻는 데에만 씁니다.
    // Steps · Guidance · 샘플러 · 참조 등도 달라졌는지 묻는 데에만 씁니다(적용하면 되돌아가는 값이므로).
    const rest=ASK_KEYS.some(k=>preset.config?.[k]!==undefined&&!sameValue(preset.config[k],now[k]));
    return!matchesStyle(preset,now)||clear||rest?{preset,index}:null;
}
// 이미 만든 그림을 다시 만들 때 쓰는 그림체: 씬북 창의 지금 그림체 설정(모델·Steps·메인 프롬프트·제외할 요소·그림체 등)을
// 그 그림의 설정 위에 덮어씁니다. 크기·시드·장면은 그 그림 그대로입니다.
// 프리셋 빠른 선택에서 '사용 안 함'을 고른 경우만 그 그림의 원래 그림체로 그리되, 그림체(look) 칸은 지금 설정을 따릅니다.
export function restyle(config){
    if(!config)return config;
    const now=host.settings();
    if(readActiveStyle()===STYLE_NONE){
        const look=now.look??'',own=typeof config.look==='string'?config.look:splitLook(config).look;
        return own===look?config:{...config,look};
    }
    // 투명 배경도 지금 설정을 따릅니다(꺼 두면 투명 배경으로 그렸던 그림도 배경을 그려 다시 그림). V5가 아니면 끕니다.
    const keys=[...STYLE_KEYS,'transparent'];
    const next={...config,...Object.fromEntries(keys.filter(k=>now[k]!==undefined).map(k=>[k,structuredClone(now[k])]))};
    if(MODELS[next.model]?.family!==5)next.transparent=false;
    return keys.every(k=>k==='transparent'?!!next[k]===!!config[k]:sameValue(next[k],config[k]))?config:next;
}
export function applyStylePreset(index){
    const now=host.settings(),preset=now.presets?.[index];if(!preset)throw new Error('프리셋을 찾을 수 없습니다.');
    // 그림체 항목만 바꿉니다. 프리셋에는 저장할 때의 설정이 통째로 들어 있어, 전부 덮으면 표시(그림 위치)·그림 형식·장 수까지 바뀌었습니다.
    const style=Object.fromEntries([...STYLE_KEYS,'transparent'].filter(key=>preset.config?.[key]!==undefined).map(key=>[key,preset.config[key]]));
    const next={...now,...style,look:preset.config?.look??''};if(MODELS[next.model]?.family!==5)next.transparent=false; /* 투명 배경은 V5에서만 */
    host.saveSettings(next);writeActiveStyle(preset.name);
    host.notice(`그림체 적용 · ${preset.name}`);
}

// 그림 고치기(연필)에서 고른 그림체를 씬북 창에서 바꿀 때처럼 기본 설정으로 고정합니다.
// preset: 새로 고른 프리셋 번호(-1이면 없음), look/startLook: '그림체' 칸의 지금 값과 처음 값
export function pinQuickStyle({preset,look,startLook}){
    if(preset>=0)applyStylePreset(preset);
    if(look!==startLook||preset>=0&&(host.settings().look??'')!==look){
        host.saveSettings({...host.settings(),look});
        if(preset<0)host.notice(`그림체를 기본 설정에 저장했습니다.`);
    }
}

// 장면 편집 창의 '프롬프트' 탭: 이 작업에 쓰인 프리셋(그림체)을 보여 주기만 합니다. 바꾸는 곳은 그림 고치기 창입니다.
export function presetInfo({presets,config}){
    const index=presets.findIndex(p=>matchesStyle(p,config));
    const line=document.createElement('p');line.className='ap2-note';
    line.textContent=index>=0?`그림체 프리셋 · ${presets[index].name}`:'그림체 프리셋 · 저장한 프리셋과 다른 설정입니다';
    line.title='그림체는 그림 위 연필(그림 고치기)에서 바꿉니다.';
    return line;
}

// 그림 고치기 창(연필)의 '그림체 프리셋' 칸.
// 고르면 아래 메인 프롬프트·제외할 요소·그림체 칸을 프리셋 값으로 채우고, 모델·Steps 등 나머지 그림체 설정은
// 이번에 다시 그릴 그림에만 씁니다. 크기와 시드는 그 그림 그대로입니다.
// fields: {style, negative, look} (원본 quick-edit.mjs의 입력 칸), characters(): 지금 장면의 인물 수
export function quickPresetPicker({presets,config,fields,characters,isFinal,field,notice,MODELS}){
    const box=document.createElement('section');box.className='ap2-edit-block';
    const head=document.createElement('header'),title=document.createElement('h3'),help=document.createElement('p');
    title.textContent='그림체 프리셋';help.className='ap2-muted';
    help.textContent=presets.length?'프리셋 · 백업에 저장한 그림체로 이 그림을 다시 그립니다. 크기와 시드는 그대로입니다.':'프리셋 · 백업에 저장한 프리셋이 아직 없습니다.';
    head.append(title,help);box.append(head);
    const current=presets.findIndex(p=>matchesStyle(p,config));
    const original={style:config.style??'',negative:config.negative??'',look:config.look??''};
    let extra={},chosen=current>=0?String(current):'';
    const set=(f,value)=>{f.input.value=value;f.input.dispatchEvent(new Event('input',{bubbles:true}));};
    // 프리셋이 많아도 찾기 쉽게: 누르면 검색 · ★ 즐겨찾기 팝업 (preset-picker.mjs)
    const pick=presetChooser({label:'프리셋',presets,current,noneText:'지금 그림 그대로',noneLabel:'지금 그림 그대로',title:'그림체 프리셋',onPick:index=>{
        const preset=presets[index];
        if(index<0||!preset){extra={};set(fields.style,original.style);set(fields.negative,original.negative);set(fields.look,original.look);chosen='';return;}
        const model=MODELS[preset.config.model??config.model];
        if(model&&characters()>model.characters)throw new Error(`이 프리셋의 모델은 인물 ${model.characters}명까지 지원합니다.`);
        extra=Object.fromEntries([...STYLE_KEYS,'transparent'].filter(k=>!['style','negative','look'].includes(k)&&preset.config[k]!==undefined).map(k=>[k,structuredClone(preset.config[k])]));
        if(extra.transparent!==undefined&&MODELS[extra.model??config.model]?.family!==5)extra.transparent=false; /* 투명 배경은 V5에서만 */
        set(fields.style,preset.config.style??'');set(fields.negative,preset.config.negative??'');
        if(typeof preset.config.look==='string')set(fields.look,preset.config.look);
        chosen=String(index);
        notice(isFinal()?`그림체 프리셋 · ${preset.name} · 최종 프롬프트를 직접 고친 그림이라 모델 등 설정만 바뀝니다.`:`그림체 프리셋 · ${preset.name}`);
    }});
    box.append(pick.wrap);
    // 처음 보인 프리셋에서 다른 프리셋으로 바꿨을 때만 그 번호 (다시 그릴 때 기본 설정으로 고정)
    const start=chosen;
    return{wrap:box,extra:()=>structuredClone(extra),pinned:()=>chosen!==''&&chosen!==start?Number(chosen):-1};
}

// 만든 그림의 설정이 어느 프리셋과 같은지: 큰 그림 보기 제목에 '삽화 · 프리셋 이름'으로 보입니다.
// 생성 기록에는 그림체 태그가 메인 프롬프트에 합쳐져 있어 나눈 뒤 비교합니다. 같은 프리셋이 없으면 ''.
export function styleName(config){
    if(!config||!host.settings)return '';
    const presets=host.settings().presets??[],plain=splitLook(config);
    const now={...config,style:plain.style,negative:plain.negative,look:typeof config.look==='string'?config.look:plain.look};
    return presets.find(p=>matchesStyle(p,now))?.name??'';
}
// 만든 프리셋 이름이 안 적힌 그림: 그림체가 같은 프리셋 중 Steps · Guidance · 샘플러 · 투명 배경까지 같은 것을 먼저 고릅니다. 없으면 ''.
export function likelyPreset(config){
    if(!config||!host.settings)return '';
    const plain=splitLook(config),now={...config,style:plain.style,negative:plain.negative,look:typeof config.look==='string'?config.look:plain.look};
    const like=(host.settings().presets??[]).filter(p=>matchesStyle(p,now)),differs=p=>['steps','scale','sampler','scheduler','cfgRescale','transparent'].filter(k=>p.config[k]!==undefined&&config[k]!==undefined&&!sameValue(p.config[k],config[k])).length;
    return like.sort((a,b)=>differs(a)-differs(b))[0]?.name??'';
}
