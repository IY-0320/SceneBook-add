// 씬북+ · 업데이트 뒤 자동 새로고침
// 실리는 확장 하나를 업데이트하면 '새로고침하세요' 알림만 띄웁니다. manifest.json의 hooks.update로
// 업데이트가 끝나면 이 함수가 불리고, 잠깐 알림을 보여 준 뒤 페이지를 새로고침합니다.
// 실리는 업데이트 전의 manifest를 쓰므로, 이 기능이 들어간 버전을 받은 다음 업데이트부터 동작합니다.
// 답변을 받거나 그림을 그리는 중이면 끝날 때까지 기다리고(50차: 전에는 그리던 그림이 채팅에 안 붙었음),
// 입력창에 쓰던 글이 있으면 새로고침하지 않고 알림만 띄웁니다. 10분 넘게 안 끝나면 직접 새로고침하라고 알립니다.
import { host } from './host.mjs';
const replying=()=>{try{const c=SillyTavern.getContext();return document.body.dataset.generating==='true'||(!!c.streamingProcessor&&!c.streamingProcessor.isFinished);}catch{return false;}};
const drawing=()=>{try{return !!host.drawing?.();}catch{return false;}};
const typing=()=>!!document.getElementById('send_textarea')?.value?.trim();
// 그림을 기다리는 사이 연 씬북 창이나 쓰던 칸의 글을 날리지 않습니다.
const editing=()=>!!document.querySelector('dialog.ap2-dialog[open]')||!!document.activeElement?.matches?.('textarea:not(#send_textarea),input[type=text],input:not([type])');
const LIMIT=600000,QUIET=3; /* AI 답 → 대기열 → 저장 사이의 짧은 틈에 새로고침하지 않게, 세 번(3초) 이어서 한가할 때만 */
export function reloadAfterUpdate(){
    const say=message=>{try{toastr.info(message,'씬북+ 업데이트 완료',{timeOut:4000});}catch{}};
    const typed=()=>say('입력창에 쓰던 글이 있어 자동으로 새로고침하지 않았습니다. 새로고침하면 적용됩니다.');
    if(typing()){typed();return;}
    say(drawing()?'그리던 그림이 끝나면 페이지를 새로고침합니다.':'잠시 후 페이지를 새로고침합니다.');
    const started=Date.now();let waited=drawing()||replying(),quiet=0,told=false;
    const tryReload=()=>{
        const busy=replying()||drawing(),open=!busy&&editing();
        if(busy||open){waited=true;quiet=0;}else quiet++; /* 창이 다른 창으로 바뀌는 사이도 기다림 */
        if(open&&!told){told=true;say('열려 있는 씬북 창이나 쓰던 글이 있어, 닫으면 새로고침합니다.');}
        if(busy||open||(waited&&quiet<QUIET)){
            if(Date.now()-started>LIMIT){say('아직 하던 작업이 있어 자동으로 새로고침하지 않았습니다. 끝난 뒤 새로고침하면 적용됩니다.');return;}
            setTimeout(tryReload,1000);return;
        }
        if(typing()){typed();return;}
        location.reload();
    };
    setTimeout(tryReload,1500);
}
