// 씬북+ · 그리는 사이 다른 채팅에 다녀와도 그림을 제자리에 붙이기 (51차)
// 채팅을 다시 열면 같은 답변이라도 메시지가 새 객체가 되어, 도착한 그림이 '대상 답변이 바뀌었다'며 갤러리로만 갔습니다.
// 같은 채팅의 같은 글 · 같은 스와이프인 답변을 다시 찾아 target에 이어 줍니다. 글이 바뀌었거나 못 찾으면 예전처럼 갤러리로 갑니다.
// chat은 target과 같은 채팅일 때만 넘깁니다(부르는 쪽에서 확인).
export function plusRelink(target,chat,KEY){
    if(!target||chat.includes(target.message))return false;
    const {source,swipe}=target.snapshot,same=m=>!!m&&!m.is_user&&m.mes===source&&(m.swipe_id??0)===swipe;
    // 씬북 id가 같은 답변 → 없으면(처음 그리는 중이라 id가 저장되기 전) 같은 번호의 같은 글
    const found=chat.find(m=>same(m)&&m.extra?.[KEY]?.id===target.id)??(same(chat[target.index])?chat[target.index]:null);
    if(!found)return false;
    found.extra??={};found.extra[KEY]??={schema:1,id:target.id,views:{}};
    target.message=found;return true;
}
