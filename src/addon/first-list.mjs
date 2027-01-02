// 씬북+ · 전용 인물 목록이 모르는 새 생기지 않게 (72차)
// 인물 탭에서 전용 목록이 없는 범위(현재 채팅 · 현재 캐릭터)를 열면 위 범위의 인물이 대신 보입니다.
// 거기서 한 칸만 고쳐도 보이던 인물이 통째로 그 범위에 복사되고, 그 뒤로는 그 목록이 계속 앞섰습니다.
// → 전용 목록이 처음 생길 때 한 번, 어디에 저장할지 묻습니다. 적는 중에는 묻지 않고 그 칸을 떠난 뒤에 묻습니다.
import { chooseAction, notice } from '../ui.mjs';
import { scopeLabel } from './people-store.mjs';

const typing=page=>{const x=document.activeElement;return page.isConnected&&page.contains(x)&&(x instanceof HTMLTextAreaElement||x instanceof HTMLInputElement&&!['checkbox','radio','file'].includes(x.type));};
const rest=ms=>new Promise(resolve=>setTimeout(resolve,ms));
/**
 * save(): 지금까지처럼 이 범위에 저장
 * look(): {count: 빌려 보던 인물 수, edited: 새로 넣거나 고친 인물 [{id,name}], total: 저장될 인물 수, same: 달라진 것이 없음, late: 이름이 겹친 오류(없으면 null)}
 * only(ids): 목록에 그 인물만 남김, moveTo(범위): 고친 그대로 그 범위에 저장하고 그 범위를 엶
 */
export function firstListGate({page,api,scope,contextKey,save,look,only,moveTo}){
    const own=()=>scope==='account'||api.hasVisualOverride(scope);let asking=null;
    const check=()=>{if(contextKey!==api.contextKey())throw new Error('채팅이 바뀌었습니다. 인물 탭을 다시 열어 주세요.');};
    const write=()=>{page.dataset.plusSaving='1';try{return save();}finally{delete page.dataset.plusSaving;}}; /* 이 탭이 직접 저장하는 중 */
    async function ask(){
        while(typing(page))await rest(200);
        check();if(own())return write();
        const now=look();if(now.late)throw now.late;if(now.same)return;if(!now.count)return write();
        const home=scope==='chat'&&api.hasVisualOverride('character')?'character':'account',mine=scope==='chat'?'이 채팅':'이 캐릭터',names=now.edited;
        const pick=await chooseAction(`${scopeLabel(scope)}에 저장`,`${mine} 전용 인물 목록은 아직 없고, 지금 보이는 인물은 ${scopeLabel(home)} 목록의 ${now.count}명입니다. 바꾼 내용을 어디에 저장할까요? 전용 목록을 새로 만들면 ${scope==='chat'?'이 채팅':'이 캐릭터의 채팅'}에서는 그 목록의 인물만 씁니다.`,
            [...(names.length&&names.length<now.total?[['fresh',`전용 목록: ${names.length===1?`“${names[0].name}”만`:`고친 ${names.length}명만`}`]]:[]),['merge',`전용 목록: ${now.total?`${now.total}명 모두`:'인물 없이'}`],['home',`${scopeLabel(home)}에 저장`,true]]);
        if(!pick)throw new Error('저장할 곳을 고르지 않았습니다. 바꾼 내용을 버리려면 맨 아래 [다시 불러오기]를 누르세요.');
        check();if(own())return write();
        if(pick==='home'){await moveTo(home);notice(`${scopeLabel(home)} 목록에 저장했습니다.`);return;}
        if(pick==='fresh')only(names.map(x=>x.id));
        await write();notice(`${mine} 전용 인물 목록을 만들었습니다.`);
    }
    return()=>{
        if(contextKey!==api.contextKey()||own())return save(); /* 채팅이 바뀌었으면 저장 쪽에서 막음 */
        const now=look();if(now.same&&!now.late)return; /* 이름을 아직 안 적은 새 칸뿐이면 저장할 것이 없음 */
        return asking??=ask().finally(()=>{asking=null;});
    };
}
