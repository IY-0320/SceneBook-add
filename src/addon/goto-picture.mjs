// 씬북+ · 갤러리 그림의 원래 자리로 이동
// 갤러리 그림 보기 → 더 보기 → '원래 자리로 이동'. 그 그림이 붙어 있는 답변을 찾아 스크롤하고 잠깐 반짝입니다.
// 아직 화면에 안 불러온 예전 답변이면 실리의 '더 보기'를 대신 눌러 불러옵니다.
import { sourceKey } from '../../plugin/core.mjs';
import { notice } from '../notifications.mjs';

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
// 1) 창을 닫고(닫힐 때 원래 칸으로 포커스가 돌아가며 화면이 끌려가므로 잠깐 기다림)
// 2) 실리의 메시지 이동(/chat-jump, 안 불러온 예전 답변도 불러옴)으로 그 답변 번호까지 가고
// 3) 그 답변 안의 그림을 채팅 칸(#chat) 안에서 가운데로 맞춥니다.
// 가는 동안 사이 답변이 커져도(그림 · 번역 글이 늦게 도착) 제자리에 올 때까지 다시 맞추고, 사용자가 화면을 만지면 그만둡니다.
const chatBox=()=>document.getElementById('chat');
function offset(target){
    const box=chatBox();if(!box)return 0;
    const r=target.getBoundingClientRect(),c=box.getBoundingClientRect();
    return(r.top+Math.min(r.height,c.height)/2)-(c.top+c.height/2);
}
async function settle(target){
    let stop=false;const quit=()=>{stop=true;};
    const events=['touchstart','wheel','keydown'];for(const e of events)addEventListener(e,quit,{capture:true,passive:true});
    let calm=0;
    for(let i=0;i<40&&!stop&&calm<4;i++){
        const box=chatBox(),off=offset(target());
        if(box&&Math.abs(off)>40){box.scrollTo({top:box.scrollTop+off,behavior:'instant'});calm=0;}else calm++;
        await wait(200);
    }
    for(const e of events)removeEventListener(e,quit,{capture:true});
}
export async function plusGotoPicture(job){
    const ctx=SillyTavern.getContext(),found=findPicture(ctx.chat,job?.id);
    if(!found)throw new Error('이 채팅에서 이 그림이 붙은 답변을 찾지 못했습니다.');
    if(!found.shown)throw new Error('지금 화면에 없는 그림입니다(다른 스와이프 · 숨김 · 삭제된 그림).');
    closeWindows();
    await wait(120);document.activeElement?.blur?.();
    const block=()=>document.querySelector(`#chat .mes[mesid="${found.index}"]`);
    // 실리의 메시지 이동: 예전 답변이면 불러오고 그 답변으로 스크롤합니다.
    if(typeof ctx.executeSlashCommandsWithOptions==='function'){try{await ctx.executeSlashCommandsWithOptions(`/chat-jump ${found.index}`,{handleExecutionErrors:true});}catch{}}
    for(let i=0;i<40&&!block();i++){const more=document.getElementById('show_more_messages');if(!more)break;more.click();await wait(400);}
    if(!block())throw new Error('그 답변을 화면에 불러오지 못했습니다.');
    const selector=`.ap2-figure[data-plus-slot="${globalThis.CSS?.escape?.(found.slot.id)??found.slot.id}"]`;
    const figure=()=>block()?.querySelector(selector);
    for(let i=0;i<15&&!figure();i++)await wait(150);
    if(!document.getElementById('ap2-plus-flash-css')){const s=document.createElement('style');s.id='ap2-plus-flash-css';s.textContent=CSS;document.head.append(s);}
    // 실리의 부드러운 스크롤이 끝날 때까지 기다렸다가(위치가 멈춤) 그림에 맞춥니다.
    const box=chatBox();let last=-1;for(let i=0;i<20&&box&&box.scrollTop!==last;i++){last=box.scrollTop;await wait(120);}
    await settle(()=>figure()??block());
    const shown=figure();
    if(shown){shown.classList.remove('ap2-plus-flash');void shown.offsetWidth;shown.classList.add('ap2-plus-flash');setTimeout(()=>shown.classList.remove('ap2-plus-flash'),1700);}
    else notice('답변으로 이동했지만 그림은 찾지 못했습니다.');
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
