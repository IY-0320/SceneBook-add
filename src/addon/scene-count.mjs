// 씬북+ · 그릴 장수: 'AI 자동(최대 N장)' 또는 '정확히 N장' (58차)
// - 설정 fixedScenes: 0 = AI 자동(원래의 maxScenes가 최대 장수), 1~6 = 정확히 그 장수.
// - 정확히 N장이면 AI에게 '꼭 N장'이라고 부탁하고, '보통 1장 · 최대 N장 · 필요한 만큼만' 같은 말은 뺍니다.
// - AI가 적게 써 오면 같은 장면을 다른 구도로 나누거나 만화 칸을 나눠 채웁니다(AI 요청 없음).
//   나눈 장면은 NovelAI에 보낼 최종 프롬프트로 견주어, 같은 그림이 두 번 들어가지 않게 합니다(63차).
//   그래도 모자라면 그리지 않고 사용자에게 묻습니다. 자동으로 다시 부탁하지 않습니다(횟수제 사용자).
// - 많이 써 오면 처음과 끝을 포함해 고르게 고릅니다.
import { PAGE_GRIDS, compilePage } from '../comic.mjs';
import { compileScene, splitTags } from '../prompt-order.mjs';
import { withLook, splitLook } from '../framing.mjs';
import { fixViewpoint } from '../viewpoint.mjs';
import { positionPoint } from '../position.mjs';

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
const SHOTS=['close-up','close up','extreme close-up','portrait','upper body','cowboy shot','full body','wide shot','very wide shot','long shot','medium shot'],VIEWS=['from side','three quarter view','three-quarter view','from above','from below','from behind','straight-on'];
const tags=text=>splitTags(text),low=x=>x.toLowerCase().replace(/_/g,' ').replace(/^[\s{[(]*(?:-?[\d.]+::)?\s*|\s*(?:::)?[\s}\])]*$/g,'');
// 같은 그림인지 견줄 값: 그림체까지 합친 최종 프롬프트와 인물 글. 크기 · 태그 순서만 다른 것은 같은 그림으로 봅니다.
export function pictureKey(scene,config){
    const sorted=text=>[...new Set(splitTags(text).map(x=>x.toLowerCase().replace(/_/g,' ')))].sort().join();
    try{
        const dressed=withLook(config,typeof config.look==='string'?config.look:splitLook(config).look),page=!!scene.page?.panels?.length;
        const sent=page?compilePage(scene,{...dressed,speechBubbles:!!scene.bubbles}).scene:compileScene(scene,dressed);
        return JSON.stringify([page?sent.prompt:sorted(sent.prompt),(sent.characters??[]).map(c=>sorted(c.prompt))]);
    }catch{return JSON.stringify([scene.prompt,scene.camera,scene.characters,scene.page?.panels]);}
}
// 같은 장면의 다른 구도들, 좋은 것부터. 거리를 먼저 바꾸고, 모자라면 같은 거리에서 시점을 바꿉니다. 1인칭은 1인칭 그대로 둡니다.
const FRAMES={
    place:[['wide shot','from above'],['close-up',''],['wide shot','from side'],['wide shot','straight-on'],['wide shot','from below']],
    one:[['wide shot','from side'],['close-up','straight-on'],['upper body','from side'],['cowboy shot','from above']],
    many:[['wide shot','from side'],['upper body','straight-on'],['close-up','from side'],['cowboy shot','from above']],
};
const FIRST=/\bpov\b|\bfirst[- ]person (?:view|perspective|pov|shot)\b/,first=list=>list.some(x=>!/^\s*-/.test(x)&&FIRST.test(low(x))); /* male pov · first-person view도 1인칭 */
function reframed(scene){
    const own=tags(scene.camera),shot=own.map(low).find(x=>SHOTS.includes(x))??'',rest=own.filter(x=>!SHOTS.includes(low(x))&&!VIEWS.includes(low(x))),views=own.filter(x=>VIEWS.includes(low(x)));
    const said=!first(own)&&!views.length&&first(tags(scene.prompt)),pov=said||first(own);if(said)rest.push('pov'); /* 카메라 칸이 아니라 장면 글에 적힌 1인칭 */
    const people=scene.characters?.length??0;let plans=FRAMES[people>1?'many':people?'one':'place'];
    if(pov){const near=[...new Set(plans.map(([next])=>next))].map(next=>[next,views.join(', ')]);plans=[...near,...(people?[]:[['wide shot','from above'],['wide shot','from below'],['wide shot',''],['close-up','']])];}
    return [...plans.filter(([next])=>next!==shot),...plans.filter(([next])=>next===shot)].map(([next,view])=>fixViewpoint({...structuredClone(scene),camera:[...rest,...(view?[view]:[]),next].join(', ')}));
}
// 만화 한 쪽의 칸을 두 쪽으로. 한 쪽에 적어도 2칸은 남깁니다.
function splitPage(scene){
    const panels=scene.page.panels,half=Math.ceil(panels.length/2);if(panels.length<4)return null;
    return[panels.slice(0,half),panels.slice(half)].map(part=>{const copy=structuredClone(scene),{grid,...page}=copy.page;copy.page={...page,layout:'',panels:structuredClone(part)};if(PAGE_GRIDS[part.length]?.some(([id])=>id===grid))copy.page.grid=grid;return copy;});
}
// scenes를 정확한 장수로 맞춰 돌려줍니다. {scenes, made(나눠 만든 수), dropped(안 쓴 수), twins(겹쳐서 뺀 수), short}
export function fitCount(scenes,config){
    const n=exactCount(config);if(!n)return{scenes,made:0,dropped:0,twins:0,short:0};
    const key=scene=>pictureKey(scene,config),seen=new Set(),only=scenes.filter(scene=>{const k=key(scene);if(seen.has(k))return false;seen.add(k);return true;}),twins=scenes.length-only.length;
    if(only.length>=n){
        const pick=n===1?[only.length-1]:Array.from({length:n},(_,i)=>Math.round(i*(only.length-1)/(n-1)));
        return{scenes:pick.map(i=>only[i]),made:0,dropped:scenes.length-n,twins,short:0};
    }
    const groups=only.map(x=>[x]),total=()=>groups.reduce((sum,g)=>sum+g.length,0);
    const split=group=>{
        for(const scene of [...group].sort((a,b)=>b.page.panels.length-a.page.panels.length)){
            const two=splitPage(scene);if(!two)return false;
            const keys=two.map(key);if(keys[0]===keys[1]||keys.some(k=>seen.has(k)))continue; /* 나눠도 같은 쪽이 되면 나누지 않음 */
            seen.delete(key(scene));for(const k of keys)seen.add(k);group.splice(group.indexOf(scene),1,...two);return true;
        }
        return false;
    };
    const turn=group=>{
        if(group.length>2)return false; /* 한 장면은 3장까지 */
        const next=reframed(group[0]).find(scene=>!seen.has(key(scene)));if(!next)return false;
        seen.add(key(next));group.push(next);return true;
    };
    for(let more=true;more&&total()<n;){
        more=false;
        for(const group of groups){
            if(total()>=n)break;
            if(group[0].page?.panels?.length){if(!(config.panelCount>=2)&&split(group))more=true;} /* 칸 수를 정해 둔 사람의 쪽은 나누지 않음 */
            else if(!group[0].finalPrompt&&turn(group))more=true;
        }
    }
    // 다 채울 수 있을 때만 채웁니다. 모자라면 받은 장면 그대로 두고(겹친 것만 빼고) 사용자가 고르게 합니다.
    return total()===n?{scenes:groups.flat(),made:n-only.length,dropped:0,twins,short:0}:{scenes:only,made:0,dropped:0,twins,short:n-only.length};
}
// 목록을 제자리에서 맞추고, 바뀐 것이 있으면 알립니다.
export function plusFitScenes(list,config,notice){
    const n=exactCount(config),had=list.length,fit=fitCount(list,config);if(!fit.made&&!fit.dropped&&!fit.twins)return list;
    list.splice(0,list.length,...fit.scenes);if(fit.short)return list; /* 모자란 것은 묻는 창이 알림 */
    const how=fit.scenes[0]?.page?'칸을 나눠':'다른 구도로 나눠';
    notice?.(fit.made?fit.twins?`AI가 똑같은 장면을 겹쳐 써서, ${how} 서로 다른 ${n}장을 맞췄습니다.`:`AI가 ${had}장만 써서, 같은 장면을 ${how} ${n}장을 맞췄습니다.`:fit.twins?`AI가 쓴 ${had}장 가운데 겹치지 않게 ${n}장을 골랐습니다.`:`AI가 ${had}장을 써서, 처음부터 끝까지 고르게 ${n}장을 골랐습니다.`);
    return list;
}
// 한 번에 보내는 여러 장 가운데, 시드가 고정이라 똑같은 그림이 될 요청을 가려냅니다(안라스만 나감). 랜덤 시드는 서로 다른 그림이라 두고,
// 사진 · 손보기 · 콘티의 장처럼 저마다 자리가 있는 것도 둡니다.
export function twinGuard(){
    const seen=new Set();
    return(sent,config,scene)=>{
        if(config.seed===-1||scene.photo||scene.edit||scene.plusEp)return false;
        const cast=(sent.characters??[]).map(c=>{const at=positionPoint(c.x??.5,c.y??.5,config.model);return[c.prompt,c.negative,at.x,at.y];}); /* 보내는 것만: V4.5는 위치를 5 × 5 격자로 맞춰 보냄 */
        const key=JSON.stringify([sent.prompt,sent.negative,cast,config.width,config.height,scene.page?.panels],(name,value)=>name==='plusLook'?undefined:value); /* 이어 그리기 기록은 그림과 상관없음 */
        if(seen.has(key))return true;seen.add(key);return false;
    };
}
// 모자란 장수. 0이면 맞음.
export const shortBy=(scenes,config)=>{const n=exactCount(config);return n?Math.max(0,n-scenes.length):0;};
export const shortText=(scenes,config)=>`${exactCount(config)}장 중 ${scenes.length}장 준비됨 · ${shortBy(scenes,config)}장 보완 필요`;

// ---- 여러 장의 완료 알림 ----
// 한 번에 요청한 그림이 모두 끝났을 때 한 번만 알립니다. 실패한 장만 다시 그려도 같은 묶음으로 셉니다.
export function countBatch(total){
    const state=new Map();
    return{total,set(at,how){state.set(at,how);if(state.size<total)return null;const all=[...state.values()].filter(x=>x!=='twin'),done=all.filter(x=>x==='done').length,failed=all.filter(x=>x==='failed').length;return{done,failed,total:all.length};}};
}
export function batchText({done,failed,total},label=''){
    if(total===1)return done?`삽화 생성 완료${label?` · ${label}`:''}`:'';
    if(done===total)return`삽화 ${total}장 생성 완료`;
    return done&&failed?`삽화 ${done}/${total}장 완료 · ${failed}장 실패. 실패한 자리의 [다시 그리기]를 누르면 그 장만 다시 그립니다.`:'';
}
