// 씬북+ · 그릴 장수: 'AI 자동(최대 N장)' 또는 '정확히 N장' (58차)
// - 설정 fixedScenes: 0 = AI 자동(원래의 maxScenes가 최대 장수), 1~6 = 정확히 그 장수.
// - 정확히 N장이면 AI에게 '꼭 N장'이라고 부탁하고, '보통 1장 · 최대 N장 · 필요한 만큼만' 같은 말은 뺍니다.
// - AI가 적게 써 오면 같은 장면을 다른 구도로 나누거나 만화 칸을 나눠 채웁니다(AI 요청 없음).
//   그래도 모자라면 그리지 않고 사용자에게 묻습니다. 자동으로 다시 부탁하지 않습니다(횟수제 사용자).
// - 많이 써 오면 처음과 끝을 포함해 고르게 고릅니다.
import { PAGE_GRIDS } from '../comic.mjs';

const whole=value=>Number.isInteger(value)&&value>=1&&value<=6?value:0;
export const fixedCount=config=>whole(config?.fixedScenes);
// 답변 전체를 그리는 요청에 쓸 설정. 고정이면 장면 수 한도도 그 장수로 맞춥니다.
export const withFixed=config=>fixedCount(config)?{...config,maxScenes:fixedCount(config)}:config;
// 지금 요청이 정확히 몇 장이어야 하는지. 한 장만 다시 쓰는 요청(드래그 · 형식 바꾸기)은 0.
export const exactCount=config=>fixedCount(config)&&config.maxScenes===config.fixedScenes&&!config.plusSelection&&!config.plusFocus?config.fixedScenes:0;
// 저장해 둔 장면을 읽을 때: 지금 장수와 상관없이 들어 있는 만큼.
export const asStored=config=>({...config,maxScenes:6,fixedScenes:0});

const s=n=>n===1?'':'s';
// 원래 지시에서 장수가 흔들리는 말을 바꿉니다. 직접 고친 지시문에 없는 문장은 그대로 지나갑니다.
const LOOSE=[
    [/Choose 1 to (?:\{\{maxScenes\}\}|\d) distinct moments from TARGET/,n=>`Choose exactly ${n} picture${s(n)} (moments, or different framings of one moment) from TARGET`],
    [' Choose fewer scenes when the remaining candidates repeat the same visual information.',()=>''],
    [/Plan 1 scene \(at most (?:\{\{maxScenes\}\}|\d) when the moments clearly differ\)\./,n=>`Plan exactly ${n} scene${s(n)}.`],
    ['holding at least one usable scene',n=>`holding exactly ${n} usable scene${s(n)}`],
    ['the scenes array holds at least one complete scene',n=>`the scenes array holds exactly ${n} complete scene${s(n)}`],
];
// 지시문에 채팅 내용을 넣기 전에 부릅니다(대화 글은 건드리지 않음).
export function tightCount(prompt,config){
    const n=exactCount(config);if(!n)return prompt;
    return LOOSE.reduce((text,[from,to])=>text.replace(from,()=>to(n)),prompt);
}
export function exactRule(config){
    const n=exactCount(config);if(!n)return'';
    const page=config.pageFormat&&config.pageFormat!=='single';
    return `EXACT SCENE COUNT: write exactly ${n} scene${s(n)}, no fewer and no more. The user chose this number; it replaces every other statement about how many scenes to write, including any "normally 1", "up to" or "only as many as needed".${n>1?` A short reply still gets ${n}: split its moment into different pictures instead of writing fewer, such as the place seen wide, the hands or the object, then the face or the reaction.${page?' Spread the beats over the pages so that each page has its own panels.':''} Every picture must look clearly different in framing or subject; never repeat a picture, and never invent events or people the reply does not have. When the reply has fewer paragraphs than scenes, several scenes may follow the same paragraph, even where another rule asks for different ones. Count the scenes before ending.`:''}`;
}
// 웹툰 컷 지시의 장수 줄.
export const exactStrips=n=>`How many: exactly ${n} strip${s(n)}. Divide the whole reply, from its beginning to its end, into ${n} stretch${n===1?'':'es'} in story order and give each one strip. When the reply is short, split its moment into smaller beats instead of writing fewer strips; never invent events.`;

// ---- 받은 장면의 수 맞추기 ----
const SHOTS=['close-up','upper body','cowboy shot','full body','wide shot'],VIEWS=['from side','from above','from below','from behind','straight-on'];
const tags=text=>String(text??'').split(',').map(x=>x.trim()).filter(Boolean),low=x=>x.toLowerCase();
// 같은 장면을 다른 구도로. 1인칭이면 시점은 두고 거리만 바꿉니다.
function reframed(scene){
    const own=tags(scene.camera),pov=own.some(x=>low(x)==='pov'),shot=own.map(low).find(x=>SHOTS.includes(x))??'',rest=own.filter(x=>!SHOTS.includes(low(x))&&!VIEWS.includes(low(x)));
    const people=scene.characters?.length??0,plans=people>1?[['wide shot','from side'],['upper body','straight-on'],['close-up','from side']]:people?[['wide shot','from side'],['close-up','straight-on'],['upper body','from side']]:[['wide shot','from above'],['close-up',''],['wide shot','from side']];
    return plans.filter(([next])=>next!==shot).slice(0,2).map(([next,view])=>({...structuredClone(scene),camera:[...rest,...(pov?own.filter(x=>VIEWS.includes(low(x))):view?[view]:[]),next].join(', ')}));
}
// 만화 한 쪽의 칸을 두 쪽으로. 한 쪽에 적어도 2칸은 남깁니다.
function splitPage(scene){
    const panels=scene.page.panels,half=Math.ceil(panels.length/2);if(panels.length<4)return null;
    return[panels.slice(0,half),panels.slice(half)].map(part=>{const copy=structuredClone(scene),{grid,...page}=copy.page;copy.page={...page,layout:'',panels:structuredClone(part)};if(PAGE_GRIDS[part.length]?.some(([id])=>id===grid))copy.page.grid=grid;return copy;});
}
// scenes를 정확한 장수로 맞춰 돌려줍니다. {scenes, made, dropped, short}
export function fitCount(scenes,config){
    const n=exactCount(config);if(!n||scenes.length===n)return{scenes,made:0,dropped:0,short:0};
    if(scenes.length>n){
        const pick=n===1?[scenes.length-1]:Array.from({length:n},(_,i)=>Math.round(i*(scenes.length-1)/(n-1)));
        return{scenes:pick.map(i=>scenes[i]),made:0,dropped:scenes.length-n,short:0};
    }
    const groups=scenes.map(x=>[x]),total=()=>groups.reduce((sum,g)=>sum+g.length,0);
    for(let more=true;more&&total()<n;){
        more=false;
        for(const group of groups){
            if(total()>=n)break;
            if(group[0].page?.panels?.length){
                if(config.panelCount>=2)continue; /* 칸 수를 정해 둔 사람의 쪽은 나누지 않음 */
                const at=group.reduce((best,x,i)=>x.page.panels.length>(group[best]?.page.panels.length??0)?i:best,0),two=splitPage(group[at]);if(two){group.splice(at,1,...two);more=true;}
            }else if(!group[0].finalPrompt){const next=reframed(group[0])[group.length-1];if(next){group.push(next);more=true;}}
        }
    }
    // 다 채울 수 있을 때만 채웁니다. 모자라면 받은 장면 그대로 두고 사용자가 고르게 합니다.
    return total()===n?{scenes:groups.flat(),made:n-scenes.length,dropped:0,short:0}:{scenes,made:0,dropped:0,short:n-scenes.length};
}
// 목록을 제자리에서 맞추고, 바뀐 것이 있으면 알립니다.
export function plusFitScenes(list,config,notice){
    const n=exactCount(config),had=list.length,fit=fitCount(list,config);if(!fit.made&&!fit.dropped)return list;
    list.splice(0,list.length,...fit.scenes);
    notice?.(fit.made?`AI가 ${had}장만 써서, 같은 장면을 ${fit.scenes[0]?.page?'칸을 나눠':'다른 구도로 나눠'} ${n}장을 맞췄습니다.`:`AI가 ${had}장을 써서, 처음부터 끝까지 고르게 ${n}장을 골랐습니다.`);
    return list;
}
// 모자란 장수. 0이면 맞음.
export const shortBy=(scenes,config)=>{const n=exactCount(config);return n?Math.max(0,n-scenes.length):0;};
export const shortText=(scenes,config)=>`${exactCount(config)}장 중 ${scenes.length}장 준비됨 · ${shortBy(scenes,config)}장 보완 필요`;

// ---- 여러 장의 완료 알림 ----
// 한 번에 요청한 그림이 모두 끝났을 때 한 번만 알립니다. 실패한 장만 다시 그려도 같은 묶음으로 셉니다.
export function countBatch(total){
    const state=new Map();
    return{total,set(at,how){state.set(at,how);if(state.size<total)return null;const all=[...state.values()],done=all.filter(x=>x==='done').length,failed=all.filter(x=>x==='failed').length;return{done,failed,total};}};
}
export function batchText({done,failed,total},label=''){
    if(total===1)return done?`삽화 생성 완료${label?` · ${label}`:''}`:'';
    if(done===total)return`삽화 ${total}장 생성 완료`;
    return done&&failed?`삽화 ${done}/${total}장 완료 · ${failed}장 실패. 실패한 자리의 [다시 그리기]를 누르면 그 장만 다시 그립니다.`:'';
}
