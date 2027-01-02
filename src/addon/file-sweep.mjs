// 씬북+ · 더 안 쓰는 말풍선 그림 파일 정리 (69차)
// 전에는 새 그림을 만들자마자 옛 파일을 지우고 채팅을 저장했습니다 → 저장이 실패하면 되돌릴 옛 그림이 없었습니다.
// 이제 지울 파일을 적어만 두고, 그 내용이 담긴 채팅 저장이 확인된 뒤에, 채팅 어디에서도 안 쓰는 것만 지웁니다.
// 분기 · 체크포인트 채팅은 원래 채팅과 같은 파일을 씁니다 → 갈라진 적이 있는 채팅에서는, 그 뒤에 이 채팅이 새로 만든 파일만 지웁니다.
import { safeImagePath } from '../../plugin/core.mjs';

const context=()=>SillyTavern.getContext(),KEY='autopic2';
const made=new Map(); // 파일 → 만든 때의 갈라진 흔적
// 채팅 → 지울 파일들. 저장에 실패한 뒤 새로고침해도 잊지 않게 이 기기에 적어 둡니다(파일이 쌓이지 않게).
const STORE='autopic2_sweep',MOST=200;
const later=(()=>{const map=new Map();try{for(const [chat,list] of Object.entries(JSON.parse(localStorage.getItem(STORE)??'{}')))if(Array.isArray(list))map.set(chat,new Set(list));}catch{}return map;})();
const keep=()=>{try{const all=[...later].map(([chat,list])=>[chat,[...list].slice(-MOST)]).slice(-20);if(all.length)localStorage.setItem(STORE,JSON.stringify(Object.fromEntries(all)));else localStorage.removeItem(STORE);}catch{}};
// 채팅 이름은 캐릭터마다 같을 수 있어 캐릭터까지 함께
const spot=chatId=>{const c=context();return`${c.groupId??c.characters?.[c.characterId]?.avatar??''}|${chatId}`;};

// 이 채팅에서 갈라져 나간(또는 갈라져 나온) 채팅들. 갈라진 답변을 넘기면 표시가 그 스와이프 기록으로 옮겨 가므로 거기까지 봅니다.
function forks(){
    const c=context(),own=c.chatMetadata??c.chat_metadata??{},names=new Set();
    for(const m of c.chat??[])for(const extra of [m?.extra,...(m?.swipe_info??[]).map(x=>x?.extra)]){if(Array.isArray(extra?.branches))for(const name of extra.branches)names.add(name);if(extra?.bookmark_link)names.add(extra.bookmark_link);}
    return{on:!!own.main_chat||names.size>0,mark:JSON.stringify([c.getCurrentChatId?.(),own.main_chat??'',...[...names].sort()])};
}
// 그림 기록 전부(다른 스와이프의 사본까지)
export function* plusEveryJob(chat=context().chat){
    for(const m of chat??[])for(const extra of [m?.extra,...(m?.swipe_info??[]).map(x=>x?.extra)])
        for(const view of Object.values(extra?.[KEY]?.views??{}))for(const slot of view?.slots??[])for(const job of slot?.versions??[])if(job)yield job;
}
export function plusMade(url){if(url)made.set(url,forks().mark);}
export async function plusDropFile(url){
    if(!safeImagePath(url))return;
    made.delete(url);
    await fetch('/api/images/delete',{method:'POST',headers:context().getRequestHeaders(),body:JSON.stringify({path:url.replace(/^\//,'')})}).catch(()=>{});
}
// 다음에 이 채팅이 저장되면 지울 파일
export function plusLater(urls,chatId=context().getCurrentChatId?.()){
    if(!chatId)return;const key=spot(chatId),list=later.get(key)??new Set();
    for(const url of urls)if(safeImagePath(url))list.add(url);
    if(list.size){later.set(key,list);keep();}
}
export const plusDue=chatId=>[...(later.get(spot(chatId))??[])];
export function plusSweep(chatId,due){
    if(!due.length||context().getCurrentChatId?.()!==chatId)return;
    const used=new Set();for(const job of plusEveryJob()){used.add(job.lettered);used.add(job.letteredKo);used.add(job.url);}
    const fork=forks(),key=spot(chatId),list=later.get(key);
    for(const url of due){list?.delete(url);if(used.has(url)||fork.on&&made.get(url)!==fork.mark)continue;plusDropFile(url);}
    if(!list?.size)later.delete(key);
    keep();
}
