// 씬북+ · 답변 글이 새로 그려지면 그림 다시 넣기
// 실리태번 번역 버튼(원문 ↔ 번역)처럼 다른 기능이 답변 글을 통째로 새로 쓰면 그 안의 씬북 그림도 지워집니다.
// 이때 실리는 알림(이벤트)을 보내지 않아, 채팅을 다시 열어야 그림이 보였습니다.
// 채팅에서 씬북 그림이 빠지는 것을 보고 그림 넣기를 한 번 더 부릅니다. (씬북이 스스로 다시 그릴 때도 불리지만,
// 그때는 바뀐 것이 없어 바로 끝납니다)
const OURS='.ap2-figure,.ap2-tools';
const gone=node=>node.nodeType===1&&(node.matches(OURS)||!!node.querySelector(OURS));
export function plusWatchRerender(schedule){
    const chat=document.getElementById('chat');if(!chat||chat.dataset.plusRerender)return;
    chat.dataset.plusRerender='1';
    new MutationObserver(records=>{for(const record of records)for(const node of record.removedNodes)if(gone(node)){schedule();return;}})
        .observe(chat,{childList:true,subtree:true});
}
