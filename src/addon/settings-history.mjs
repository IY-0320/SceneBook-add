// 씬북+ · '이전 설정' 기록 줄이기
// 이전 설정은 10개까지 남는데, 하나하나에 프리셋 전체와 인물 목록 전체가 들어 있어 설정 파일이 열 배로 커졌습니다
// (실리는 설정을 저장할 때마다 이 파일을 통째로 보냅니다).
// - 프리셋: 바로 위(더 최근) 기록과 같으면 빼 두고, 꺼내 볼 때 다시 채웁니다. 서로 다른 프리셋 목록은 최근 3벌까지 남깁니다.
//   그보다 오래된 기록은 presetsKept:false로 적고, 복구해도 프리셋은 지금 목록을 그대로 씁니다.
// - 인물(70차): 계정 전체 목록과 캐릭터 · 채팅별 목록을 하나씩 견주어, 바로 위 기록과 같은 것만 빼 둡니다. 잃는 기록은 없습니다.
//   빼 둔 것은 settings 밖의 people에 적습니다 → people을 모르는 예전 버전에서 복구하면 인물은 지금 목록 그대로입니다.
const KEEP=3;
const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b),isMap=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
// 빼 둔 프리셋 · 인물을 다시 채운 목록 (원래 배열은 바꾸지 않음)
export function openHistory(list){
    const out=[];
    for(const stored of list){
        const newer=out.at(-1),{people,...entry}=stored;let settings=entry.settings??{};
        if(people){
            settings={...settings};
            if(people.library&&newer?.settings?.library!==undefined)settings.library=newer.settings.library;
            if(people.visuals)settings.characterVisuals=Object.fromEntries(people.visuals.keys.flatMap(key=>{const value=Object.hasOwn(people.visuals.own,key)?people.visuals.own[key]:newer?.settings?.characterVisuals?.[key];return value===undefined?[]:[[key,value]];}));
            entry.settings=settings;
        }
        if(settings.presets!==undefined||entry.presetsKept===false||!newer)out.push(entry);
        else if(newer.settings?.presets===undefined)out.push({...entry,presetsKept:false});
        else out.push({...entry,settings:{...settings,presets:newer.settings.presets}});
    }
    return out;
}
function packPeople(entry,newer){
    const now=entry.settings,next=newer?.settings;if(!now||!next)return entry;
    const settings={...now},people={};
    if(now.library!==undefined&&next.library!==undefined&&same(now.library,next.library)){delete settings.library;people.library=true;}
    if(isMap(now.characterVisuals)&&isMap(next.characterVisuals)){
        const keys=Object.keys(now.characterVisuals),own=keys.filter(key=>!Object.hasOwn(next.characterVisuals,key)||!same(now.characterVisuals[key],next.characterVisuals[key]));
        if(own.length<keys.length){delete settings.characterVisuals;people.visuals={keys,own:Object.fromEntries(own.map(key=>[key,now.characterVisuals[key]]))};}
    }
    return{...entry,settings,people};
}
export function packHistory(list){
    const full=openHistory(list);let kept=0,dropped=false;
    return full.map((entry,i)=>{
        const light=packPeople(entry,full[i-1]),presets=entry.settings?.presets;
        if(presets===undefined)return light;
        if(i===0||!same(presets,full[i-1].settings?.presets))dropped=++kept>KEEP;
        else if(!dropped){const {presets:_,...settings}=light.settings;return{...light,settings};}
        if(!dropped)return light;
        const {presets:_,...settings}=light.settings;return{...light,settings,presetsKept:false};
    });
}
// 인물까지 줄인 적이 있는 기록인지. 아니면 시작할 때 한 번 줄입니다.
export const historyPacked=list=>list.every((entry,i)=>!i||!!entry?.people||!entry?.settings);
