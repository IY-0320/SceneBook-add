// 씬북+ · 정확한 장수가 모자랄 때 묻는 창과 알림 (58차). 장수 계산은 scene-count.mjs.
import { chooseAction } from '../ui.mjs';
import { shortText } from './scene-count.mjs';

/**
 * 모자랄 때 묻는 창. again(): AI에 다시 부탁(1번), edit(): 장면 편집, draw(): 있는 장면만 그리기
 */
export async function askShort({scenes,config,again,edit,draw}){
    const how=await chooseAction('그릴 장수가 모자랍니다',`${shortText(scenes,config)}. 아직 그림은 그리지 않았습니다(안라스 0).${scenes.length?' 받은 장면은 초안으로 저장했습니다.':''} [다시 구성]은 AI 요청을 1번 더 씁니다.`,
        [...(scenes.length?[['draw',`${scenes.length}장만 그리기`]]:[]),['edit','직접 편집'],['again','다시 구성',true]]);
    if(how==='again')return again();if(how==='edit')return edit();if(how==='draw')return draw();
    return false; /* 취소: 수동 생성 창과 적은 글을 그대로 둠 */
}
// 자동 생성에서는 갑자기 창을 띄우지 않고, 누르면 위 창이 열리는 알림을 둡니다.
export function noticeShort(message,open){
    const node=globalThis.toastr?.warning?.(`${message}. 여기를 누르면 고를 수 있습니다.`,'씬북+',{escapeHtml:true,closeButton:true,timeOut:20000,extendedTimeOut:8000,onclick:()=>open()});
    return node;
}
