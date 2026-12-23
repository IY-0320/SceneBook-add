// 씬북+ · '이전 설정' 기록 줄이기
// 이전 설정은 10개까지 남는데, 하나하나에 프리셋 전체가 들어 있어 프리셋이 많으면 설정 파일이 열 배로 커졌습니다
// (실리는 설정을 저장할 때마다 이 파일을 통째로 보냅니다).
// 바로 위(더 최근) 기록과 프리셋이 같으면 빼 두고, 꺼내 볼 때 다시 채웁니다. 서로 다른 프리셋 목록은 최근 3벌까지 남깁니다.
// 그보다 오래된 기록은 presetsKept:false로 적고, 복구해도 프리셋은 지금 목록을 그대로 씁니다.
const KEEP=3;
// 빼 둔 프리셋을 다시 채운 목록 (원래 배열은 바꾸지 않음)
export function openHistory(list){
    const out=[];
    for(const entry of list){
        const settings=entry.settings??{},newer=out.at(-1);
        if(settings.presets!==undefined||entry.presetsKept===false||!newer)out.push(entry);
        else if(newer.settings.presets===undefined)out.push({...entry,presetsKept:false});
        else out.push({...entry,settings:{...settings,presets:newer.settings.presets}});
    }
    return out;
}
export function packHistory(list){
    const full=openHistory(list),texts=full.map(entry=>JSON.stringify(entry.settings?.presets));let kept=0,dropped=false;
    return full.map((entry,i)=>{
        if(texts[i]===undefined)return entry;
        if(i===0||texts[i]!==texts[i-1])dropped=++kept>KEEP;
        else if(!dropped){const {presets,...settings}=entry.settings;return{...entry,settings};}
        if(!dropped)return entry;
        const {presets,...settings}=entry.settings;return{...entry,settings,presetsKept:false};
    });
}
