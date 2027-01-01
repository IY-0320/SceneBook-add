// 씬북+ · 만든 삽화를 프리셋 대표 그림으로 등록하는 창
// 갤러리와 채팅의 큰 그림 보기 → 더 보기 → '프리셋 대표 그림으로'에서 엽니다.
// 그 그림을 만든 프리셋을 먼저 골라 두고, 사용자가 확인하고 등록합니다. 모르면 직접 고릅니다. AI 요청 · 그림 생성은 없습니다.
import { safeImagePath } from '../../plugin/core.mjs';
import { el, button, modal, notice } from '../ui.mjs';
import { host } from './host.mjs';
import { presetChooser } from './preset-picker.mjs';
import { likelyPreset } from './style-presets.mjs';
import { cropFrame, presetThumbs, savePresetThumb } from './preset-thumbs.mjs';

export const plusCoverItem=job=>({label:'프리셋 대표 그림으로',icon:'fa-image',run:()=>openPresetCover(job)});

function openPresetCover(job){
    const presets=host.settings().presets??[];
    if(!presets.length)throw new Error('저장한 프리셋이 없습니다. 프롬프트 탭에서 프리셋을 먼저 저장해 주세요.');
    if(!safeImagePath(job?.url))throw new Error('이미지 경로를 확인할 수 없습니다.');
    const known=presets.some(p=>p.name===job.preset)?job.preset:'',made=known||likelyPreset(job.config);
    const {dialog,body}=modal('프리셋 대표 그림으로');dialog.classList.add('ap2-compact');
    const crop=cropFrame(job.url),note=el('p','ap2-muted');note.setAttribute('role','status');
    let at=presets.findIndex(p=>p.name===made);
    const sync=()=>{const name=presets[at]?.name;note.textContent=!name?'대표 그림을 넣을 프리셋을 골라 주세요.':presetThumbs().has(name)?'이미 대표 그림이 있습니다. 등록하면 이 그림으로 바뀝니다.':name===known?'이 그림을 만든 프리셋입니다. 다른 프리셋으로 바꿀 수 있습니다.':name===made?'이 그림과 그림체가 같은 프리셋입니다. 맞는지 확인해 주세요.':'';save.disabled=!name;};
    const pick=presetChooser({label:'프리셋',presets,current:at,currentLabel:'선택됨',noneText:'프리셋을 골라 주세요',title:'대표 그림을 넣을 프리셋',onPick:index=>{at=index;sync();}});
    const save=button('등록',async()=>{
        const name=presets[at]?.name,exists=now=>dialog.open&&(host.settings().presets??[]).some(p=>p.name===now);let done=false;
        if(!name)throw new Error('프리셋을 골라 주세요.');
        try{done=await savePresetThumb(name,await crop.read(),{from:job.id,exists});}catch(e){if(!dialog.open)return; /* 올리는 중에 취소함: 전 대표 그림 그대로 */throw e;}
        dialog.close();if(done)notice(`“${name}”의 대표 그림으로 등록했습니다.`);
    },true,'fa-check');
    body.append(crop.wrap,pick.wrap,note);
    const footer=el('footer','ap2-footer');footer.append(button('취소',()=>dialog.close()),save);dialog.append(footer);sync();
    crop.ready.catch(e=>{if(dialog.open){save.disabled=true;note.textContent=e.message;}});
    return dialog;
}
