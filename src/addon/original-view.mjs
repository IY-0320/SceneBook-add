// 씬북+ · 원본(NovelAI가 그린 그대로) ↔ 씬북+(대사를 다시 써넣은 그림) 바꿔 보기 (68차)
// 그림마다 어느 쪽을 볼지 그림 id로 기억합니다(기본은 씬북+). 두 그림은 원래 따로 저장되어 있으므로 파일도 대사도 바꾸지 않습니다.
// 채팅 파일을 다시 저장하지 않아 긴 채팅에서도 바로 바뀝니다. 채팅 · 갤러리 · 크게 보기 · 저장 · 내보내기가 모두 shownUrl로 같은 쪽을 씁니다.
import { safeImagePath } from '../../plugin/core.mjs';
const KEY='autopic2_original_view',MOST=1000;
const stContext=()=>globalThis.SillyTavern?.getContext?.();
let read=null,ids=new Set();
const chosen=()=>{const list=stContext()?.extensionSettings?.[KEY];if(list!==read){read=list;ids=new Set(Array.isArray(list)?list:[]);}return ids;};

export const plusOriginal=job=>!!job?.id&&chosen().has(job.id);
// 바꿔 볼 것이 있는 그림인지
export const plusBoth=job=>safeImagePath(job?.lettered)&&safeImagePath(job?.url)&&job.lettered!==job.url;
export function plusShowOriginal(job,on){
    const c=stContext();if(!job?.id||!c?.extensionSettings||plusOriginal(job)===!!on)return;
    c.extensionSettings[KEY]=on?[...chosen(),job.id].slice(-MOST):[...chosen()].filter(id=>id!==job.id);
    c.saveSettingsDebounced?.();
    globalThis.document?.dispatchEvent(new CustomEvent('ap2-plus-shown'));
}
