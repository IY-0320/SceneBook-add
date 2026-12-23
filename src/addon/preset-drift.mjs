// 씬북+ · 적용 중이던 프리셋과 달라졌을 때 묻고 반영
// 프리셋을 적용한 뒤 프롬프트 탭 · 그림 설정 탭에서 메인 프롬프트 · UC · 그림체 · 모델 · Steps · Guidance · 참조 등을 고치면,
// 고친 구역(메인 프롬프트 · UC 등) 바로 아래에 "프리셋 “이름”과 달라졌습니다 [프리셋에 반영] [그대로 두기]"를 보여 줍니다.
// 아직 고친 구역이 없으면(다른 곳에서 바뀐 경우) '저장됨' 아래에 둡니다.
// 반영하면 그 프리셋을 지금 설정으로 덮어씁니다(이름 그대로). 그대로 두면 프리셋은 예전 값 그대로이고 적용 중 기록만 풀립니다.
import { el, button, notice } from '../ui.mjs';
import { host } from './host.mjs';
import { driftedPreset, writeActiveStyle } from './style-presets.mjs';

const CSS=`
.ap2-plus-drift{display:flex;flex-direction:column;gap:8px;margin:0 0 14px;padding:12px 14px;border-radius:14px;border:1.5px solid var(--ap2-fg);background:var(--ap2-1)}
.ap2-plus-drift[hidden]{display:none}
.ap2-plus-drift p{margin:0;overflow-wrap:anywhere}
.ap2-plus-drift .ap2-actions{display:flex;flex-wrap:wrap;gap:6px}
`;
function addStyle(){if(document.getElementById('ap2-plus-drift-css'))return;const style=document.createElement('style');style.id='ap2-plus-drift-css';style.textContent=CSS;document.head.append(style);}

export function presetDriftBar(page,{open,tab}){
    addStyle();
    const bar=el('div','ap2-plus-drift'),text=el('p',''),help=el('p','ap2-muted','반영하면 이 프리셋을 고를 때(연필 · 빠른 선택 포함)도 고친 내용으로 그립니다. 그대로 두면 프리셋에는 예전 값이 남습니다.');
    bar.setAttribute('role','status');
    const actions=el('div','ap2-actions');
    const apply=button('프리셋에 반영',()=>{
        const found=driftedPreset();if(!found)return update();
        const now=host.settings(),name=found.preset.name;
        host.saveSettings({...now,presets:(now.presets??[]).map(p=>p.name===name?{name,config:{...now,presets:undefined}}:p)});
        writeActiveStyle(name);notice(`프리셋 “${name}”에 반영했습니다.`);
        return open(tab,true);
    },true,'fa-floppy-disk');
    const keep=button('그대로 두기',()=>{writeActiveStyle('');update();},false,'fa-xmark');
    actions.append(apply,keep);bar.append(text,help,actions);
    let seen=false;
    function update(){
        /* 탭 페이지는 화면 밖에서 먼저 만들어지므로, 한 번 화면에 붙은 뒤 빠졌을 때만 듣기를 멈춤 */
        if(bar.isConnected)seen=true;else if(seen){document.removeEventListener('scenebook-settings-changed',update);return;}
        const found=driftedPreset();
        if(found)text.textContent=`적용 중이던 프리셋 “${found.preset.name}”과 달라졌습니다. 고친 내용을 이 프리셋에도 반영할까요?`;
        if(bar.hidden===!!found)bar.hidden=!found;
    }
    const savebar=page.querySelector(':scope > .ap2-savebar');
    if(savebar)savebar.after(bar);else page.append(bar);
    // 고친 칸이 든 구역(페이지 바로 아래 칸) 뒤로 옮깁니다. 칸 자신 안의 입력은 무시합니다.
    const follow=event=>{
        if(!(event.target instanceof Element)||bar.contains(event.target))return;
        let block=event.target;while(block&&block.parentElement!==page)block=block.parentElement;
        if(block&&block!==bar&&block.nextElementSibling!==bar)block.after(bar);
    };
    page.addEventListener('input',follow);page.addEventListener('change',follow);
    document.addEventListener('scenebook-settings-changed',update);update();
}
