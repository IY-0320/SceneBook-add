// 씬북+ · 알림 없이 바뀐 원문에도 그림 옮기기
// 그림은 답변 원문에 묶여 저장됩니다. 실리 연필로 고치면 MESSAGE_EDITED 알림을 받고 그림을 새 글로 옮깁니다.
// 그런데 다른 확장(예: ST-QuickActions의 '번역 유지')은 원문만 바꾸고 알림을 보내지 않아, 그림이 사라졌습니다.
// 그래서 그림을 그리기 직전에 원문이 바뀌었는지 보고, 바뀌었으면 연필로 고쳤을 때와 똑같이 옮깁니다.
// 글이 그대로면 adoptEditedView가 바로 false를 돌려주므로 평소에는 아무 일도 하지 않습니다.
import { adoptEditedView } from '../edited-view.mjs';
import { plusHiddenReply } from './hidden-reply.mjs';

export function plusAdoptSilentEdit(ctx,message,key,placement){
    if(!message||message.is_user||(message.is_system&&!plusHiddenReply(message,key)))return false;
    if(!adoptEditedView(message.extra?.[key],message,placement))return false;
    const swipe=message.swipe_info?.[message.swipe_id??0];if(swipe)swipe.extra=structuredClone(message.extra);
    ctx.saveChatDebounced?.();
    return true;
}
