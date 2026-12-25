// 씬북+ · 채팅 저장을 안전하게 (50차)
// 실리의 saveChat은 앞 저장이 1초 안에 안 끝나면 콘솔에만 적고 그만둡니다 → 그림이 왔는데 저장되지 않아 새로고침하면 사라졌습니다.
// 또 저장이 이어지는 사이 다른 채팅을 열면, 비워진 채팅이 새 채팅 이름으로 저장돼 그 대화가 빈 파일이 될 수 있었습니다.
// 그래서 앞 저장이 끝나기를 기다리고, 잠깐 두었다가(그사이 채팅이 열리면 알 수 있게) 같은 채팅이고 비어 있지 않을 때만 저장합니다.
import { host } from './host.mjs';

const context=()=>SillyTavern.getContext(),pause=ms=>new Promise(r=>setTimeout(r,ms));
let core=null;
// isChatSaving은 살아 있는 값이라 모듈째로 봅니다. 못 불러오면 예전처럼 그냥 저장합니다.
const saving=async()=>{core??=await import('../../../../../../script.js').catch(()=>({}));return()=>core.isChatSaving===true;};
const WAIT=60000,SETTLE=150;
let lastSaved=0; // 우리 저장이 끝난 때. 바로 이어서 또 저장하면 그 사이 채팅이 열렸는지 다시 봐야 합니다.
export async function plusSaveChat(chatId){
    const same=()=>{const c=context();return c.getCurrentChatId?.()===chatId&&c.chat.length>0;};
    const busy=await saving(),started=Date.now();let waited=Date.now()-lastSaved<SETTLE*2;
    while(same()){
        if(busy()&&Date.now()-started<WAIT){waited=true;await pause(50);continue;}
        // 앞 저장을 기다리던 '채팅 열기'가 있으면 이 틈에 채팅을 비웁니다. 그 뒤에 다시 봅니다.
        if(waited){waited=false;await pause(SETTLE);continue;}
        try{await context().saveChat();}finally{lastSaved=Date.now();}
        return true;
    }
    return false;
}
// 저장을 이어서 하는 묶음. 그사이 또 바뀌면 끝난 뒤 한 번 더 저장합니다. (원본 persistChat과 같은 약속)
let running=null,more=false,runningChat=null;
export const plusSaving=()=>running!==null;
export function plusPersistChat(){
    const chatId=context().getCurrentChatId?.();
    if(running&&runningChat===chatId){more=true;return running;}
    const previous=running;runningChat=chatId;
    const own=(async()=>{
        if(previous)await previous.catch(()=>{});
        do{
            more=false;
            if(!await plusSaveChat(chatId)){
                if(chatId)host.notice?.('채팅이 바뀌는 중이라, 앞 채팅에서 마지막에 바꾼 그림 기록은 저장하지 못했습니다. 그림은 갤러리에 있습니다.');
                break;
            }
        }while(more&&runningChat===chatId);
    })().finally(()=>{if(running===own){running=null;runningChat=null;}});
    return running=own;
}
