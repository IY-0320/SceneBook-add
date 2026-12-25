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

// 다른 채팅에 있는 동안 완성된 그림은 기억해 두었다가, 원래 채팅으로 돌아오면 붙입니다(새로 그리지 않음).
// 새로고침하면 기억은 사라지고 그림은 갤러리에 남습니다.
const waiting=[],MAX=50;
export function plusKeep(target,job,slotId,{scope,chat}){
    // 그 채팅이 열려 있고 글까지 불러와졌는데도 자리를 못 찾았으면, 답변이 바뀌거나 지워진 것
    if(target.scope===scope&&chat.length)return false;
    if(!waiting.some(x=>x.job.id===job.id)){waiting.push({target,job,slotId});if(waiting.length>MAX)waiting.shift();}
    return true;
}
// attach(target,job,slotId)는 붙였으면 true. gone은 그사이 지운 그림의 id들입니다.
export async function plusReturn({scope,chat,attach,notice,gone=[]}){
    if(!chat.length)return;
    const mine=waiting.filter(x=>x.target.scope===scope);if(!mine.length)return;
    for(const x of mine)waiting.splice(waiting.indexOf(x),1);
    let done=0;const removed=new Set(gone);
    for(const x of mine){
        if(removed.has(x.job.id))continue;
        try{if(await attach(x.target,x.job,x.slotId))done++;}catch(e){notice(e.message,true);}
    }
    if(done)notice(`다른 채팅에 있는 동안 완성된 그림 ${done}장을 제자리에 붙였습니다.`);
}
