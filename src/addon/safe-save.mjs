// 씬북+ · 채팅 저장을 안전하게 (50차)
// 실리의 saveChat은 앞 저장이 1초 안에 안 끝나면 콘솔에만 적고 그만둡니다 → 그림이 왔는데 저장되지 않아 새로고침하면 사라졌습니다.
// 또 저장이 이어지는 사이 다른 채팅을 열면, 비워진 채팅이 새 채팅 이름으로 저장돼 그 대화가 빈 파일이 될 수 있었습니다.
// 그래서 앞 저장이 끝나기를 기다리고, 잠깐 두었다가(그사이 채팅이 열리면 알 수 있게) 같은 채팅이고 비어 있지 않을 때만 저장합니다.
import { host } from './host.mjs';
import { plusDue, plusSweep } from './file-sweep.mjs';

const context=()=>SillyTavern.getContext(),pause=ms=>new Promise(r=>setTimeout(r,ms));
let core=null;
// isChatSaving은 살아 있는 값이라 모듈째로 봅니다. 못 불러오면 예전처럼 그냥 저장합니다.
const saving=async()=>{core??=await import('../../../../../../script.js').catch(()=>({}));return()=>core.isChatSaving===true;};
const WAIT=60000,SETTLE=150;
let lastSaved=0; // 우리 저장이 끝난 때. 바로 이어서 또 저장하면 그 사이 채팅이 열렸는지 다시 봐야 합니다.
// 실리의 저장 함수는 실패해도(서버 오류 · 끊김) 알림만 띄우고 조용히 끝납니다. 정말 저장됐는지는 저장 요청의 응답을 보고 압니다. (69차)
const SAVE=/\/api\/chats\/(?:group\/)?save(?:$|[?#])/;
async function watched(run){
    const real=globalThis.fetch,seen=[];let live=true;
    const look=(...args)=>{
        const sent=real.apply(globalThis,args);
        if(live&&SAVE.test(String(args[0]?.url??args[0])))Promise.resolve(sent).then(r=>seen.push(!!r?.ok),()=>seen.push(false));
        return sent;
    };
    globalThis.fetch=look;
    try{await run();}finally{live=false;if(globalThis.fetch===look)globalThis.fetch=real;}
    return seen.at(-1); /* undefined: 우리 저장은 안 나감(실리가 자기 저장을 기다리다 그만둠). 아직 안 끝난 요청은 실리의 것이라 세지 않음 */
}
// 돌려주는 값: 'ok' 저장됨 · 'failed' 저장 요청이 실패함 · '' 채팅이 바뀌어 저장하지 않음. begin(): 지금까지 바뀐 것을 담아 저장을 시작함
async function plusSaveChat(chatId,begin){
    const same=()=>{const c=context();return c.getCurrentChatId?.()===chatId&&c.chat.length>0;};
    const busy=await saving(),started=Date.now();let tries=0,waited=Date.now()-lastSaved<SETTLE*2;
    while(same()){
        if(busy()&&Date.now()-started<WAIT){waited=true;await pause(50);continue;}
        // 앞 저장을 기다리던 '채팅 열기'가 있으면 이 틈에 채팅을 비웁니다. 그 뒤에 다시 봅니다.
        if(waited){waited=false;await pause(SETTLE);continue;}
        begin();const due=plusDue(chatId);let ok=false;
        try{ok=await watched(()=>context().saveChat());}finally{lastSaved=Date.now();}
        if(ok===undefined&&++tries<5){waited=true;continue;} /* 앞 저장이 끝난 뒤 다시 */
        if(ok)plusSweep(chatId,due); /* 이 저장에 담긴 것만: 저장이 확인된 뒤에야 안 쓰는 그림 파일을 지움 */
        return ok?'ok':'failed';
    }
    return'';
}
// 저장을 차례로. 저장하는 사이 또 바뀌면 끝난 뒤 한 번 더 저장합니다. (원본 persistChat과 같은 약속)
// 부른 곳마다 '부른 때의 내용이 담긴 저장'의 결과(true/false)를 돌려줍니다. 뒤이은 다른 저장이 실패해도 이미 저장된 수정을 되돌리지 않게.
const queue=[];let running=null;
export const plusSaving=()=>running!==null;
export function plusPersistChat(){
    const chatId=context().getCurrentChatId?.();
    return new Promise((done,fail)=>{queue.push({chatId,done,fail});running??=pump();});
}
async function pump(){
    while(queue.length){
        const chatId=queue[0].chatId,mine=[],take=()=>{for(let i=0;i<queue.length;)if(queue[i].chatId===chatId)mine.push(...queue.splice(i,1));else i++;};
        try{
            const result=await plusSaveChat(chatId,take);if(!mine.length)take();
            if(!result&&chatId)host.notice?.('채팅이 바뀌는 중이라, 앞 채팅에서 마지막에 바꾼 그림 기록은 저장하지 못했습니다. 그림은 갤러리에 있습니다.');
            for(const one of mine)one.done(result==='ok');
        }catch(error){if(!mine.length)take();for(const one of mine)one.fail(error);}
    }
    running=null;
}
