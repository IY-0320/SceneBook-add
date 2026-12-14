// 씬북+ · 갤러리 그림의 원래 자리로 이동
// 갤러리 그림 보기 → 더 보기 → '원래 자리로 이동 · N번 메시지'. 그 그림이 붙은 메시지로 실리의 메시지 이동(/chat-jump)을 합니다.
// 아직 화면에 안 불러온 예전 메시지면 실리가 알아서 불러옵니다.
import { sourceKey } from '../../plugin/core.mjs';

const KEY='autopic2';
const CSS=`.ap2-figure.ap2-plus-flash{animation:ap2-plus-flash 1.6s ease-out}
@keyframes ap2-plus-flash{0%,40%{box-shadow:0 0 0 4px #f5b301,0 0 24px 6px rgba(245,179,1,.55)}100%{box-shadow:0 0 0 0 rgba(245,179,1,0)}}`;
const wait=ms=>new Promise(r=>setTimeout(r,ms));

// 그림(job.id)이 들어 있는 답변 · 그림 칸 · 지금 화면에 보이는지
export function findPicture(chat,id){
    for(let index=0;index<chat.length;index++){
        const m=chat[index],views=m?.extra?.[KEY]?.views;if(!views||typeof views!=='object')continue;
        for(const [key,view]of Object.entries(views))for(const slot of view?.slots??[]){
            if(!(slot.versions??[]).some(v=>v?.id===id))continue;
            const current=key===sourceKey(String(m.mes??''),m.swipe_id??0)&&view.source===m.mes;
            return{index,slot,shown:current&&!slot.hidden&&!slot.deleted};
        }
    }
    return null;
}
function closeWindows(){
    for(const d of document.querySelectorAll('dialog.ap2-dialog[open]'))d.close();
    const panel=document.getElementById('rm_extensions_block');
    if(panel?.classList.contains('openDrawer'))document.querySelector('#extensions-settings-button .drawer-toggle')?.click();
}
// 창을 닫고(닫힐 때 포커스가 돌아가며 화면이 끌려가므로 잠깐 기다림) 실리의 메시지 이동(/chat-jump)으로 그 메시지까지만 갑니다.
// 그림까지 스크롤해 맞추지는 않습니다(사용자 결정 12-14: 답변 도착 시 스크롤하는 확장 · 긴 답변 접기 확장과 부딪힘).
// 그림이 화면에 있으면 노랗게 잠깐 반짝여 찾기 쉽게 합니다.
export async function plusGotoPicture(job){
    const ctx=SillyTavern.getContext(),found=findPicture(ctx.chat,job?.id);
    if(!found)throw new Error('이 채팅에서 이 그림이 붙은 답변을 찾지 못했습니다.');
    if(!found.shown)throw new Error('지금 화면에 없는 그림입니다(다른 스와이프 · 숨김 · 삭제된 그림).');
    closeWindows();
    await wait(120);document.activeElement?.blur?.();
    if(typeof ctx.executeSlashCommandsWithOptions!=='function')throw new Error('실리의 메시지 이동을 쓸 수 없습니다.');
    await ctx.executeSlashCommandsWithOptions(`/chat-jump ${found.index}`,{handleExecutionErrors:true});
    const block=()=>document.querySelector(`#chat .mes[mesid="${found.index}"]`);
    const selector=`.ap2-figure[data-plus-slot="${globalThis.CSS?.escape?.(found.slot.id)??found.slot.id}"]`;
    let figure=null;for(let i=0;i<15&&!(figure=block()?.querySelector(selector));i++)await wait(150);
    if(!figure)return;
    if(!document.getElementById('ap2-plus-flash-css')){const s=document.createElement('style');s.id='ap2-plus-flash-css';s.textContent=CSS;document.head.append(s);}
    figure.classList.remove('ap2-plus-flash');void figure.offsetWidth;figure.classList.add('ap2-plus-flash');setTimeout(()=>figure.classList.remove('ap2-plus-flash'),1700);
}
// 더 보기 메뉴 이름에 답변 번호를 같이 적습니다(실리 메시지 번호와 같음).
export function plusGotoLabel(job){
    try{const f=findPicture(SillyTavern.getContext().chat,job?.id);return f?.shown?`원래 자리로 이동 · ${f.index}번 메시지`:'원래 자리로 이동';}catch{return'원래 자리로 이동';}
}

// 갤러리 → 편집으로 연 장면 편집 창: 원래 그림을 고치는 창이 아니라는 것을 제목 아래에 적어 둡니다.
export function plusMarkImported(){
    const before=new Set(document.querySelectorAll('dialog.ap2-editor'));
    let tries=0;const look=()=>{
        const d=[...document.querySelectorAll('dialog.ap2-editor[open]')].find(x=>!before.has(x));
        if(!d){if(++tries<40)setTimeout(look,100);return;}
        const box=d.querySelector('.ap2-header-title');if(!box||box.querySelector('.ap2-plus-import-note'))return;
        const note=document.createElement('p');note.className='ap2-muted ap2-plus-import-note';
        note.style.cssText='white-space:normal;overflow:visible;text-overflow:clip';note.textContent='갤러리 그림을 복사해 가장 최근 답변에 새 그림으로 만듭니다.';box.append(note);
    };look();
}
