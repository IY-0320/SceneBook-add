// 씬북+ · '캐릭터 카드에서 가져오기'가 늦게 끝났을 때 (50차)
// AI가 답하는 몇 초 사이 창을 닫았다 열거나 탭이 새로 그려지면, 예전 화면이 자기 옛 목록을 저장해 그사이 더한 인물이 사라졌습니다.
// 지금 화면(없으면 저장된 최신 목록)에 그 인물만 더합니다.
import { notice } from '../ui.mjs';
export async function plusAddPerson({page,add,api,scope,contextKey,person}){
    if(contextKey!==api.contextKey()){notice(`채팅이 바뀌어 “${person.name}”을 저장하지 않았습니다. 그 채팅에서 다시 가져와 주세요.`,true);return false;}
    const same=()=>{notice(`“${person.name}”은 이미 있어 넣지 않았습니다.`,true);return false;};
    // 다른 창에서 목록이 바뀐 탭(stale)은 옛 목록을 들고 있으므로 쓰지 않습니다.
    const fresh=x=>x.isConnected&&!x.dataset.replaced&&x.dataset.stale!=='true';
    if(fresh(page))return add(person)||same();
    const live=[...document.querySelectorAll('.ap2-page[data-page="characters"]')].find(x=>x._plusAdd&&fresh(x)&&x.dataset.plusScope===scope&&x.dataset.contextKey===contextKey);
    if(live)return live._plusAdd(person)||same();
    const latest=api.visualSettings(scope),library=structuredClone(latest.library??[]);
    if(library.some(x=>x.name===person.name))return same();
    await api.saveVisual({...latest,library:[...library,person]},scope,contextKey);return true;
}
