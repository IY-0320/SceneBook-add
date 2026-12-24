// 씬북+ · 알림 없이 바뀐 원문 · 스와이프 삭제 · 이어쓰기에도 그림 옮기기
// 그림은 답변 원문에 묶여 저장됩니다. 실리 연필로 고치면 MESSAGE_EDITED 알림을 받고 그림을 새 글로 옮깁니다.
// 그런데 다른 확장(예: ST-QuickActions의 '번역 유지')은 원문만 바꾸고 알림을 보내지 않아, 그림이 사라졌습니다.
// 그래서 그림을 그리기 직전에 원문이 바뀌었는지 보고, 바뀌었으면 연필로 고쳤을 때와 똑같이 옮깁니다.
// 글이 그대로면 adoptEditedView가 바로 false를 돌려주므로 평소에는 아무 일도 하지 않습니다.
import { sourceKey } from '../../plugin/core.mjs';
import { adoptEditedView } from '../edited-view.mjs';
import { readPhotos, hidePhotoLines } from '../photos.mjs';
import { plusHiddenReply } from './hidden-reply.mjs';

// 그림 기록의 이름표는 '스와이프 번호-글 표시'입니다(sourceKey).
const numbered=key=>{const m=/^(\d+)-(.*)$/.exec(key);return m?[Number(m[1]),m[2]]:null;};

// 스와이프를 지우면 뒤 스와이프의 번호가 하나씩 당겨집니다. 그림 기록의 번호도 같이 당기고, 지운 스와이프의 기록은 뺍니다.
// (그대로 두면 다음 스와이프가 지운 답변의 그림을 '원문이 바뀐 것'으로 보고 가져갔습니다.)
export function plusSwipeDeleted(message,swipeId,key){
    /* 같은 기록을 두 곳에서 함께 쓰고 있어도 한 번만 당깁니다. */
    const books=new Set([message?.extra,...(message?.swipe_info??[]).map(info=>info?.extra)].map(extra=>extra?.[key]).filter(Boolean));let changed=false;
    for(const book of books){
        const views=book.views;if(!views||typeof views!=='object')continue;
        const next={};let moved=false;
        for(const [name,view]of Object.entries(views)){
            const at=numbered(name);
            if(!at||at[0]<swipeId){next[name]=view;continue;}
            moved=true;if(at[0]>swipeId)next[`${at[0]-1}-${at[1]}`]=view;
        }
        if(moved){book.views=next;changed=true;}
    }
    return changed;
}
// 예전에 스와이프를 지워 번호가 어긋난 기록: 다른 스와이프의 글과 똑같은 기록은 그 스와이프 번호로 돌려놓습니다.
function sendHome(views,message){
    const swipes=message.swipes;if(!Array.isArray(swipes)||swipes.length<1)return;
    const now=message.swipe_id??0,textOf=i=>i===now?String(message.mes??''):String(swipes[i]??'');
    for(const [name,view]of Object.entries(views)){
        const at=numbered(name);if(!at||typeof view?.source!=='string'||(at[0]<swipes.length&&textOf(at[0])===view.source))continue;
        /* 이어쓰기로 늘어난 지금 답변의 그림은 그대로 둡니다(adoptEditedView가 옮김). 번호는 당겨지기만 하므로 더 앞 번호로만 돌려놓습니다. */
        if(at[0]===now&&textOf(now).startsWith(view.source))continue;
        const home=swipes.findIndex((_,i)=>i<at[0]&&textOf(i)===view.source);if(home<0)continue;
        const right=sourceKey(view.source,home);
        if(right===name||views[right]?.slots?.length)continue;
        delete views[name];views[right]=view;
    }
}

// 글이 바뀌어 그림을 옮긴 답변. 이어쓰기로 바뀐 것이면 새 삽화 지시를 읽어야 하므로 processAutomatic이 확인합니다.
const adopted=new WeakSet();
export function plusAdoptSilentEdit(ctx,message,key,placement){
    if(!message||message.is_user||(message.is_system&&!plusHiddenReply(message,key)))return false;
    const views=message.extra?.[key]?.views;
    if(views&&typeof views==='object'){const own=sourceKey(String(message.mes??''),message.swipe_id??0);if(!views[own]?.slots?.length&&!views[own]?.automatic&&Object.keys(views).length)sendHome(views,message);}
    if(!adoptEditedView(message.extra?.[key],message,placement))return false;
    adopted.add(message);
    const swipe=message.swipe_info?.[message.swipe_id??0];if(swipe)swipe.extra=structuredClone(message.extra);
    ctx.saveChatDebounced?.();
    return true;
}
// 이어쓰기(Continue)가 끝난 답변: 있던 그림을 늘어난 글로 옮기고, 새 지시를 읽을 수 있게 예전 처리 기록만 비웁니다.
// fresh: 이번 글에 새 삽화 지시나 아직 안 그린 사진이 있거나, 보조 모델이 장면을 쓰는 설정일 때 true. 아니면 그림만 옮깁니다.
export function plusContinued(ctx,message,key,placement,fresh){
    plusAdoptSilentEdit(ctx,message,key,placement);
    if(!adopted.delete(message)||!fresh)return;
    const view=message.extra?.[key]?.views?.[sourceKey(String(message.mes??''),message.swipe_id??0)];
    if(view){delete view.automatic;delete view.injected;delete view.automaticOrder;}
}
// 캐릭터가 보낸 사진 가운데 아직 그리지 않은 것이 있는지
export function plusUndrawnPhoto(message,key){
    const slots=Object.values(message?.extra?.[key]?.views??{}).flatMap(view=>view.slots??[]);
    return readPhotos(hidePhotoLines(message?.mes)).some(photo=>!slots.some(slot=>slot.photo===photo.id&&slot.versions?.length));
}
// 이어쓰기로 글이 써지는 중인 답변인지. 글자마다 그림을 옮기고 다시 붙이면 깜빡이므로 다 써진 뒤에 붙입니다.
export function plusStreamingContinue(ctx,index){
    const s=ctx.streamingProcessor;
    return!!s&&s.type==='continue'&&!s.isFinished&&!s.isStopped&&s.messageId===index;
}
