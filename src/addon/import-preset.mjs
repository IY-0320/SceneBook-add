// 씬북+ · 이미지 읽기 창의 '프리셋 빠른 저장'
// PNG를 불러오면 'PNG 선택' 옆에 버튼이 나타납니다. 누르면 확인 창(예/아니오)이 뜨고,
// 'PNG 파일 이름 그대로 사용'을 체크하면 파일 이름(확장자 .png 제외)으로, 아니면 직접 적은 이름으로
// 불러온 그림의 설정을 '프리셋 · 백업'에 저장합니다.
// 같은 줄의 '프리셋 삭제'는 저장한 프리셋을 검색 팝업에서 여러 개 골라 지웁니다.
// 그림을 읽은 뒤에는 '투명 배경' 켜기/끄기 칸이 생기고, 설정에 적용·장면으로 열기·프리셋 빠른 저장에 그대로 쓰입니다.
import { el, button, field, modal, notice } from '../ui.mjs';
import { MODELS } from '../../plugin/core.mjs';
import { openPresetPicker, dropPresetFavorites } from './preset-picker.mjs';

const CSS='.ap2-plus-import-row{justify-content:center;flex-wrap:wrap;gap:8px}';
function addStyle(){if(document.getElementById('ap2-plus-import-preset-css'))return;const style=document.createElement('style');style.id='ap2-plus-import-preset-css';style.textContent=CSS;document.head.append(style);}
const fileTitle=name=>String(name??'').replace(/\.png$/i,'').trim().slice(0,100);

// api: 씬북 api, config(): 불러온 그림을 적용한 설정 (원본 '설정에 적용'과 같은 값)
export function importPresetButton(api){
    addStyle();let source=null;
    const save=button('프리셋 빠른 저장',()=>{if(source)return askAndSave(api,source);},false,'fa-floppy-disk');
    save.classList.add('ap2-plus-import-preset');save.hidden=true;
    return{
        button:save,
        // 그림을 다 읽었을 때 {fileName, config}, 읽기 시작·실패 때 null
        ready(value){source=value;save.hidden=!value;},
    };
}

function askAndSave(api,{fileName,config}){
    const {dialog,body}=modal('프리셋 빠른 저장');dialog.classList.add('ap2-compact');
    const title=fileTitle(fileName);
    body.append(el('p','','불러온 그림의 메인·UC 프롬프트와 생성 설정을 프리셋으로 저장할까요?'));
    const useFile=field('PNG 파일 이름 그대로 사용',!!title,{type:'checkbox',help:title?`프리셋 이름: ${title}`:'파일 이름이 없는 그림입니다.'});
    const name=field('프리셋 이름',title);name.input.maxLength=100;
    const warn=el('p','ap2-muted');warn.setAttribute('role','status');
    const chosen=()=>useFile.read()?title:name.read().trim();
    const sync=()=>{name.wrap.hidden=useFile.read();const exists=(api.settings().presets??[]).some(p=>p.name===chosen());warn.textContent=exists?'같은 이름의 프리셋이 있어 덮어씁니다.':'';};
    useFile.input.disabled=!title;
    for(const f of [useFile,name])f.input.addEventListener('input',sync),f.input.addEventListener('change',sync);
    body.append(useFile.wrap,name.wrap,warn);sync();
    const footer=el('footer','ap2-footer');
    footer.append(button('아니오',()=>dialog.close()),button('예',()=>{
        const presetName=chosen();
        if(!presetName)throw new Error('프리셋 이름을 입력하세요.');
        const latest=api.settings(),list=[...(latest.presets??[])],at=list.findIndex(p=>p.name===presetName);
        const preset={name:presetName,config:config()};
        if(at>=0)list[at]=preset;else list.push(preset);
        api.saveSettings({...latest,presets:list});
        dialog.close();
        notice(`프리셋 저장 · ${presetName}`);
    },true));
    dialog.append(footer);
    return dialog;
}

// '프리셋 삭제' 버튼: 검색 팝업에서 여러 개 골라 확인 후 지웁니다. 지운 프리셋이 적용 중이면 고른 기록도 비웁니다.
// label: 버튼 이름, checkActive: 적용 중인 프리셋을 미리 골라 둠, after(): 지운 뒤(탭 다시 그리기 등)
export function deletePresetsButton(api,{label='프리셋 삭제',checkActive=false,after=null}={}){
    return button(label,()=>{
        const presets=api.settings().presets??[];
        if(!presets.length)throw new Error('저장한 프리셋이 없습니다.');
        const active=api.activeStyle?.()??-1;
        openPresetPicker({title:'프리셋 삭제',presets,checked:checkActive&&active>=0?[active]:[],multi:{label:'삭제',danger:true,confirm:{title:'프리셋 삭제',message:names=>`${names.length}개를 삭제할까요? 되돌릴 수 없습니다.\n${names.slice(0,8).join(', ')}${names.length>8?` 외 ${names.length-8}개`:''}`},run:indexes=>{
            const latest=api.settings(),names=new Set(indexes.map(i=>presets[i]?.name).filter(Boolean)),active=(latest.presets??[])[api.activeStyle?.()??-1]?.name;
            api.saveSettings({...latest,presets:(latest.presets??[]).filter(p=>!names.has(p.name))});
            dropPresetFavorites([...names]);if(active&&names.has(active))api.setActiveStyle?.('');
            notice(`프리셋 ${names.size}개를 삭제했습니다.`);
            return after?.();
        }}});
    },false,'fa-trash-can');
}

// '투명 배경' 칸: 처음 값은 PNG에 적힌 값(없으면 꺼짐). V5 모델에서만 켤 수 있습니다.
// model(): 지금 고른 적용 모델. apply(config)는 가져올 설정에 이 값을 넣어 돌려줍니다.
export function transparentToggle(result,model){
    const box=field('투명 배경',result.patch.transparent===true,{type:'checkbox',help:'켜면 배경이 투명한 그림으로 그립니다. NovelAI V5 모델에서만 됩니다.'});
    const v5=()=>MODELS[model()]?.family===5; /* model(): 고른 모델, 없으면 지금 설정 모델 */
    const sync=()=>{const ok=v5();box.input.disabled=!ok;if(!ok)box.input.checked=false;box.wrap.title=ok?'':'V5 모델을 고르면 켤 수 있습니다.';};
    sync();
    return{wrap:box.wrap,sync,apply:config=>({...config,transparent:MODELS[config.model]?.family===5&&!box.input.disabled&&box.read()})};
}
