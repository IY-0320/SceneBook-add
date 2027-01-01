// 씬북+ · 연필에서 바꿔 그린 형식을 다음 답변에도 (65차 후속)
// 그림 고치기(연필) 창에서 그림 형식을 바꾸고 실제로 다시 그리면, 그 형식을 그림 설정의 형식으로 적습니다.
// 취소 · 태그만 고침 · 그냥 재생성 · AI가 실패해 못 그린 것은 여기에 오지 않습니다(index.js에서 그릴 때만 부름).
// 재생성은 원래 그림 설정의 형식을 따르므로, 이렇게 바뀐 설정 때문에 다른 그림까지 바뀌지 않게 '연필이 바꾼 형식'이라고 남깁니다.
// 설정 화면에서 형식을 직접 바꾸면 그 기록은 지우고, 재생성도 전처럼 설정을 따릅니다.
import { pagesAllowed } from '../comic.mjs';
import { host } from './host.mjs';

const PICK='autopic2_format_pick',context=()=>globalThis.SillyTavern?.getContext?.(),mark=()=>context()?.extensionSettings?.[PICK];
export function plusRememberFormat(format){
    const now=host.settings?.();if(!format||!now||now.pageFormat===format)return;
    if(format!=='single'&&!pagesAllowed(now))return; /* 그림 설정의 모델에서는 안 되는 형식(다른 프리셋으로 이 그림만 그림) */
    context().extensionSettings[PICK]={format};host.saveSettings({...now,pageFormat:format});
}
// 지금 설정의 형식이 (설정 화면이 아니라) 연필에서 온 것인지. 그렇다면 다른 그림의 재생성은 저마다 제 형식 그대로입니다.
export const plusByPencil=format=>mark()?.format===format;
globalThis.document?.addEventListener?.('scenebook-settings-changed',()=>{const pick=mark();if(pick&&host.settings&&host.settings().pageFormat!==pick.format)delete context().extensionSettings[PICK];});
