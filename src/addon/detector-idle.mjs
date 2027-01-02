// 씬북+ · 말풍선 찾기 모듈을 쓸 때만 켜 두기 (70차)
// 전에는 만화를 한 번 그리면 새로고침할 때까지 메모리 150~200MB를 계속 잡고 있었습니다.
// 이제 1분 동안 안 쓰거나, 쓰지 않는 중에 다른 앱으로 넘어가면 꺼서 메모리를 돌려줍니다. 다음에 필요하면 저절로 다시 켭니다.
const IDLE=60000;
let worker=null,timer=0,count=0,unusable=false;const waiting=new Map();
function stop(error=null){
    clearTimeout(timer);worker?.terminate();worker=null;
    for(const one of waiting.values())one.fail(error??new Error('말풍선 찾기를 그만두었습니다.'));
    waiting.clear();
}
function rest(){
    clearTimeout(timer);if(!worker||waiting.size)return;
    if(globalThis.document?.hidden)stop();else timer=setTimeout(rest.now,IDLE);
}
rest.now=()=>{if(!waiting.size)stop();};
globalThis.document?.addEventListener('visibilitychange',rest);
const unfit=why=>{unusable=true;return Object.assign(new Error(why),{plusStart:true});}; /* 이 브라우저에서는 일꾼을 못 씀 → 원래 방식으로 */
function start(){
    let own,ready=false;
    try{own=new Worker(new URL('./detector-worker.mjs',import.meta.url),{type:'module',name:'scenebook-bubbles'});}catch(error){throw unfit(error.message);}
    own.addEventListener('message',({data})=>{
        if(data.ready){ready=true;return;}
        const one=waiting.get(data.id);if(!one||worker!==own)return;
        if(data.error){stop(new Error(data.error));return;} /* 모델을 못 받았거나 메모리가 모자람: 다음에는 새로 켬 */
        waiting.delete(data.id);one.done(data.out);rest();
    });
    own.addEventListener('error',event=>{
        event.preventDefault?.();if(worker!==own)return;
        const why=event.message||'말풍선 찾기 모듈을 시작하지 못했습니다.';stop(ready?new Error(why):unfit(why));
    });
    return own;
}
// usual(): 원래 방식(새로고침할 때까지 켜 둠). 일꾼을 못 쓰는 브라우저에서만 씁니다.
export async function plusDetect(input,side,base,usual){
    if(unusable||typeof Worker==='undefined')return usual();
    try{
        clearTimeout(timer);worker??=start();
        return await new Promise((done,fail)=>{const id=++count;worker.postMessage({id,input,side,base});waiting.set(id,{done,fail});});
    }catch(error){
        if(error.plusStart)return usual();
        throw error;
    }
}
