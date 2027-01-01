// 씬북+ · 다시 그릴 때 그림 형식 따르기
// 재생성은 그 그림의 장면을 그대로 쓰기 때문에, 그림 설정에서 형식(삽화·웹툰 컷·만화 등)을 바꿔도 예전 형식으로 그려졌습니다.
// 여기서는 그림의 형식과 원하는 형식이 다를 때만 장면을 바꿉니다. (같으면 지금까지와 똑같이 그림)
// - 만화·웹툰 → 삽화: 칸으로 나뉜 장면은 인물이 칸마다 들어 있어, 칸만 빼면 인물 없는 그림이 됩니다.
//   그래서 이 장면 하나를 AI가 삽화로 다시 씀 (AI 요청 1번). 칸 없는 장면이면 칸 정보만 빼고 바로 그림.
// - 삽화 → 만화·웹툰: 칸 나누기와 대사가 필요해서 그 장면 하나를 AI가 새 형식으로 다시 씀 (원본 '장면 다시 쓰기'와 같은 요청 1번)
// 그림 고치기(연필)의 '그림 형식' 칸도 이 함수를 씁니다.
// 연필에서 고른 형식은 그 그림 자리(slot.plusFormat)에 남겨, 채팅의 재생성도 그 형식으로 그립니다. (pickedFormat)
import { selectionRule } from './selection-rule.mjs';
import { PAGE_FORMATS, pagesAllowed, withCuts, cutMode, pageFormat } from '../comic.mjs';
import { sizeFor } from '../framing.mjs';
import { el, field } from '../ui.mjs';
import { openFlat } from './nai-bubbles.mjs';
import { plusBeforePick } from './format-memory.mjs';

export const formatLabel=id=>PAGE_FORMATS.find(([x])=>x===id)?.[1]??id;
// 그림이 그려진 형식: 'single' | 'cuts' | 'manga' | 'comic' | 'webtoon'
export function jobFormat(job){
    if(job?.cut)return'cuts';
    const kind=job?.pageScene?.page?.panels?.length?job.pageScene.pageFormat:'';
    return kind&&kind!=='single'?kind:'single';
}
// 설정이 원하는 형식 (만화·웹툰은 V5에서만 되므로 아니면 삽화)
export function wantedFormat(config){
    if(!pagesAllowed(config))return'single';
    return PAGE_FORMATS.some(([id])=>id===config?.pageFormat)?config.pageFormat:'single';
}
// 그 그림을 그린 장면(연필 창에 채우는 것과 같은 것)
export const sceneOf=job=>job?.pageScene??job?.plainScene??openFlat(job);
// 그림 묶음: 형식을 바꾸거나 다시 그려 만든 그림은 '처음 그림' id를 plusFrom에 남깁니다(그림이 도착할 때 plusLanding).
// 묶음이 같아야 같은 장면입니다. 한 자리에 장면이 다른 그림이 섞여 있어도(예: 잘못 그려진 웹툰) 그 지시를 불러오지 않습니다.
// plusFrom이 없는 예전 그림은 자기 자신만의 묶음입니다.
export const familyOf=job=>job?.plusFrom||job?.id||'';
// 같은 자리 버전 중 그 형식으로 그린 가장 최근 그림 (except는 빼고, of와 같은 묶음만)
export function latestOf(slot,format,except=null,of=except){
    const family=of?familyOf(of):'';
    return[...(slot?.versions??[])].reverse().find(v=>v!==except&&v?.id!==except?.id&&jobFormat(v)===format&&sceneOf(v)&&(!family||familyOf(v)===family))??null;
}
// 이 자리에 다음에 도착할 그림이 어느 묶음인지 (자리 id → 처음 그림 id · 처음 그린 때)
const pending=new Map(),kin=job=>({family:familyOf(job),born:job?.plusBorn||job?.created});
// 원본 enqueue에서 그림이 자리에 붙기 직전에 부릅니다.
export function plusLanding(job,slotId){
    if(!slotId||!pending.has(slotId))return;
    const {family,born}=pending.get(slotId);pending.delete(slotId);
    if(family&&family!==job.id){job.plusFrom=family;if(born)job.plusBorn=born;}
}
// 손보기로 그릴 그림도 원래 그림과 같은 묶음 (51차)
export const plusFollow=(slotId,job)=>{pending.set(slotId,kin(job));};
// 연필 → 인물 배치 · 설정: AI가 새 형식으로 써 준 장면을 기억합니다. 창을 그냥 닫았다가 같은 장면으로 다시 열면 AI에 또 묻지 않습니다(51차).
const converted=new Map();
export async function convertScenes(args){
    const {job,scene,want,render,slot,analyze,notice}=args,key=JSON.stringify([job.id,want,render.model,scene]),old=converted.get(key);
    if(old){if(slot?.id)pending.set(slot.id,kin(job));notice?.('방금 새 형식으로 써 둔 장면을 불러왔습니다(AI 요청 없음).');return structuredClone(old);}
    let asked=false;const made=await formatScenes({...args,analyze:(...x)=>{asked=true;return analyze(...x);}});
    if(asked){converted.set(key,structuredClone(made));if(converted.size>8)converted.delete(converted.keys().next().value);}
    return made;
}
// 장면이 이미 그 형식인지: 삽화는 칸이 없고, 만화·웹툰은 칸이 있고 종류가 같음 (웹툰 컷은 세로 웹툰 칸)
function fits(scene,want){
    const panels=scene?.page?.panels?.length;
    if(want==='single')return!panels;
    if(!panels)return false;
    return want==='cuts'?(scene.pageFormat??'webtoon')==='webtoon':scene.pageFormat===want;
}
function asFormat(scene,want){
    const copy=structuredClone(scene);
    if(want==='single')return plain(copy);
    copy.pageFormat=want==='cuts'?'webtoon':want;
    if(want==='cuts')copy.cut=true;else delete copy.cut;
    return copy;
}
// 장면의 모양: 칸이 있으면 그 종류, 없으면 'single'
export const formOf=scene=>scene?.page?.panels?.length?scene.pageFormat??'page':'single';
// 장면에서 만화 칸 정보를 뺀 보통 장면
function plain(scene){
    const copy=structuredClone(scene);
    for(const key of ['page','pageFormat','bubbles','letter','cut'])delete copy[key];
    return copy;
}

// 형식을 바꿔 다시 쓰는 것은 이 장면 하나뿐입니다.
// - 웹툰 컷 지시는 '답변 전체를 1~최대 장 수의 띠로, 장면 수에 대한 앞 지시는 무시'라서 최대 장 수가 2 이상이면
//   AI가 여러 장을 써 와 '수정 중 장면 수가 바뀌었습니다'로 멈췄습니다(27차) → 최대 장 수를 1로 보냅니다.
// - 1장이어도 웹툰 컷 · 배치 규칙('답변을 처음부터 이야기 순서대로')을 따라 답변 앞부분(다른 그림의 장면)을 그렸습니다(28차)
//   → 지시 맨 끝(원본 수정 규칙 바로 뒤)에 '이 그림의 문단 순간만'을 붙입니다. (src/prompts.mjs [add])
export function plusFocusRule(config){
    if(config?.plusSelection)return selectionRule(config.plusSelection); /* 드래그해서 고른 부분 그리기 */
    const f=config?.plusFocus;if(!f)return'';
    const quote=f.excerpt?` ("${f.excerpt}")`:'';
    return `FORMAT CHANGE OF ONE PICTURE: rewrite only the scene given in existing, ${f.after?`the moment after TARGET block ${f.after}${quote}`:'the moment its own prompt and people describe (its "after" number is not a hint)'}, in the new format. Keep its moment, people and action${f.direction?', except where the user direction asks for a change':''}; do not draw the start of the reply or any other ${f.after?'block':'moment'}. The episode, strip, page and placement rules above only decide the panels inside this one picture.`;
}
// 고른 형식으로 장면 쓰기: 연필의 다시 그리기 · AI로 고쳐 쓰기 · 인물 배치, 재생성, 수동 생성이 모두 이 길로 갑니다.
// 예전에는 AI 답에 칸이 없거나(빠뜨림 · 직접 고친 출력 규칙에 칸 규칙이 없음) 값이 틀리면 원래 삽화 장면이 그대로 돌아와
// 알림 없이 삽화로 그렸습니다(49차). 이제 받은 장면이 정말 그 형식인지 보고, 아니면 그리지 않고 알립니다.
// 자동으로 다시 부탁하지 않습니다: AI를 횟수제로 쓰는 사람이 있어, 한 번 누르면 요청은 1번뿐이어야 합니다(사용자 결정).
const kept=new WeakSet();
// 원본 analyze가 답을 읽지 못해 원래 장면을 돌려줄 때 표시해 둡니다. (장면에는 아무것도 적지 않음)
export const plusKept=scene=>{kept.add(scene);return scene;};
export function plusPanelRule(config){
    if(!config?.plusPanels)return'';
    if(config.pageFormat==='single')return'SINGLE PICTURE: this scene is one picture. Do not write panels; put every visible person in the scene-level "characters" with their full action. If a scene in existing is a page with panels, choose its key moment and bring its people out of the panels.';
    return `PANELS ARE REQUIRED: every scene must contain a "panels" array as described in PAGE MODE, each panel with its own "text" and "characters". A scene in existing may still have the old single-picture shape (camera, scene-level characters, no panels): keep its moment and people, but not that shape. Move its people into the panels. Any earlier JSON example without panels does not apply.`;
}
const needV5=want=>`${formatLabel(want)}은(는) NovelAI V5 모델에서만 그릴 수 있습니다. 그림 설정이나 그림체 프리셋에서 V5 모델을 골라 주세요.`;
export async function writeInFormat({target,config,want,existing=[],direction='',analyze,notice,persist=false,strict=false}){
    if(want!=='single'&&!pagesAllowed(config))throw new Error(needV5(want)); /* 될 수 없는 요청에 AI를 쓰지 않음 */
    const page=want!=='single',ok=(scene,i)=>!!scene&&!kept.has(scene)&&(page?fits(scene,want):!lost(scene,i));
    // 칸 속 인물을 밖으로 꺼내지 않은 답(사람 없는 그림이 됨)
    const lost=(scene,i)=>!scene.characters?.length&&!!existing[i]?.page?.panels?.some(p=>p.characters?.length);
    // strict: 장면마다 하나하나 맞아야 하는 요청(장면 편집의 재분석). 하나라도 어긋나면 모두 버립니다.
    const judge=scenes=>{
        if(!scenes.length&&!existing.length)return scenes; /* 그릴 장면이 없다는 답 */
        const good=scenes.filter(ok);
        if(!good.length||(strict&&good.length<scenes.length))throw new Error(page?`AI가 ${formatLabel(want)} 칸을 쓰지 않아 ${strict?'바꾸지':'그리지'} 않았습니다(NovelAI는 쓰지 않음). 다시 누르면 AI에 새로 요청합니다.`:`AI가 장면을 제대로 쓰지 않아 ${strict?'바꾸지':'그리지'} 않았습니다(NovelAI는 쓰지 않음). 다시 누르면 AI에 새로 요청합니다.`);
        if(good.length<scenes.length)notice?.(`${formatLabel(want)} 칸이 없는 장면 ${scenes.length-good.length}개는 뺐습니다.`);
        return good;
    };
    const before=target.config;let scenes=[];
    try{
        target.config=withCuts({...config,pageFormat:want,plusPanels:true});
        // 답을 저장하는 요청(수동 생성 · 재분석)은 확인을 통과한 장면만 저장합니다. 안 되면 저장해 둔 장면이 그대로 남습니다(50차).
        scenes=(await analyze(target,existing,direction,'all',persist?judge:false))??[];
        if(!persist)scenes=judge(scenes);
    }catch(e){target.config=before;throw e;} /* 실패하면 다음에 다시 누를 때 처음 설정에서 */
    const {plusPanels,...rest}=target.config;target.config=rest;
    return scenes;
}
// 그림의 장면에는 이어 그리기 기록이 없어(그림 쪽에만 있음) AI에게 고쳐 쓰게 할 때 붙여 줍니다. 그래야 그 뒤에 사람이 또 고친 옷을 알아봅니다(64차).
const linkFrom=slot=>{const link=(slot?.versions?.[slot.selected]?.plusLink?slot.versions[slot.selected]:slot?.versions?.findLast(v=>v.plusLink))?.plusLink;return link?{plusLink:structuredClone(link)}:{};};
// 연필의 'AI로 고쳐 쓰기': 창에서 고른 형식으로 이 그림 한 장면만 고쳐 씁니다. 형식이 바뀌면 이 그림의 순간만 쓰게 합니다.
export async function rewriteScene({target,scene,request,want,have,model,analyze,notice,slot=null}){
    const after=Math.min(scene.after??1,target.snapshot.blocks.length),own={...target};
    const config={...target.config,model,maxScenes:1,...(want!==have?{plusFocus:{...focus(target,scene,slot),direction:true}}:{})};
    return(await writeInFormat({target:own,config,want,existing:[{...linkFrom(slot),...scene,after}],direction:request,analyze,notice}))[0];
}
// 이 그림이 그린 문단. 그림을 '답변 아래'에 두면 장면의 문단 번호가 모두 마지막 문단이라 믿을 수 없습니다(50차)
// → 근거 문장이나 그림 자리가 있을 때만 문단을 짚고, 없으면 장면 내용으로만 말합니다.
function focus(target,scene,slot){
    const at=scene.evidence?scene.after:slot?.anchor?.index>0?slot.anchor.index:0;
    const block=at?target.snapshot.blocks.find(b=>b.index===at):null;
    return block?{after:block.index,excerpt:String(block.content??'').replace(/\s+/g,' ').trim().slice(0,200)}:{after:0,excerpt:''};
}
const GRID=['manga','comic'];
// 다시 그릴 장면과, 그릴 설정에 더할 값.
// shape: 고른 화면 비율, busy(): 이 자리를 이미 그리는 중이면 멈춤(버려질 AI 요청을 막음)
// job: 원래 그림, scene: 그릴 장면(재생성은 원래 장면, 연필은 고친 장면), want: 원하는 형식,
// target: capture() 결과, render: 그릴 설정, analyze: 원본 analyze, notice: 알림
export async function formatScenes({job,scene,want,target,render,analyze,notice,settings,slot=null,shape='',busy=null}){
    const have=jobFormat(job);
    if(slot?.id)pending.set(slot.id,kin(job)); /* 이번에 그릴 그림은 이 그림과 같은 묶음 */
    // 같은 형식: 그대로. 웹툰 컷은 장면에 컷 표시가 없어(그림에만 있음) 붙여 줍니다. 안 붙이면 세로 웹툰으로 바뀌었습니다.
    // 연필에서 다른 형식으로 고쳐 쓴 뒤 형식을 되돌리면, 창의 장면은 아직 그 다른 형식입니다. 이 그림의 원래 지시로 그립니다(51차).
    if((!want||want===have)&&formOf(scene)!==formOf(sceneOf(job))){notice?.('형식을 되돌려, 이 그림의 원래 지시로 그립니다.');scene=structuredClone(sceneOf(job));}
    if(!want||want===have)return{scenes:[have==='cuts'?{...scene,cut:true}:scene],config:{}};
    // 웹툰 세로 띠 크기는 보통 삽화 크기로 돌려놓습니다.
    const long=Math.max(render.width,render.height)/Math.min(render.width,render.height)>1.6;
    const normal={width:settings.width,height:settings.height},size=want==='single'&&long?{...normal,...(shape?sizeFor({...render,...normal},shape):{})}:{}; /* 고른 화면 비율도 보통 크기에서 */
    // 이미 그 형식의 장면이면(연필 창에 예전 지시를 불러온 경우) AI 없이 그대로 그립니다.
    if(fits(scene,want))return{scenes:[asFormat(scene,want)],config:size};
    // 같은 자리에 그 형식으로 그린 예전 그림이 있으면 그 지시를 다시 씁니다. (AI 요청 없음)
    const older=latestOf(slot,want,job,job);
    if(older){notice?.(`예전 ${formatLabel(want)} 지시로 다시 그립니다.`);return{scenes:[asFormat(sceneOf(older),want)],config:size};}
    // 흑백 만화 ↔ 컬러 만화는 칸 나눔이 같아, 고친 칸 그대로 색만 바꿉니다. (AI 요청 없음)
    if(GRID.includes(want)&&GRID.includes(scene?.pageFormat)&&scene.page?.panels?.length){notice?.(`칸은 그대로 두고 ${formatLabel(want)}로 그립니다.`);return{scenes:[asFormat(scene,want)],config:{}};}
    // 만화·웹툰 → 삽화: 저장해 둔 보통 장면이 있으면 그것, 없으면 칸 정보만 뺀 장면
    if(want==='single'){
        const base=plain(scene);
        // 칸마다 인물이 들어 있던 장면: 칸을 빼면 인물이 사라지므로 AI가 삽화 한 장으로 다시 씁니다.
        if(scene?.page?.panels?.length&&!base.finalPrompt){
            await busy?.();
            const after=Math.min(base.after??0,target.snapshot.blocks.length);
            notice?.(`그림 형식을 ${formatLabel('single')}(으)로 바꿔, AI가 이 장면을 한 장 그림으로 다시 씁니다.`);
            const scenes=await writeInFormat({target,config:{...target.config,model:render.model,maxScenes:1,plusFocus:focus(target,scene,slot)},want,existing:[{...linkFrom(slot),...base,...(scene.page?.panels?.length?{page:structuredClone(scene.page)}:{}),after}]/* 고친 칸과 칸 속 인물도 AI에게 보임 */,analyze,notice});
            return{scenes:scenes.slice(0,1),config:size};
        }
        notice?.(`그림 형식을 ${formatLabel('single')}(으)로 바꿔 다시 그립니다.`);
        return{scenes:[base],config:size};
    }
    if(!pagesAllowed(render))throw new Error(needV5(want));
    const base=plain(scene);
    if(base.finalPrompt)throw new Error('최종 프롬프트를 직접 고쳐 만든 그림은 형식을 바꿀 수 없습니다. 장면 편집에서 새로 그려 주세요.');
    await busy?.();
    // 삽화 → 만화·웹툰: 이 장면 하나를 새 형식으로 다시 씁니다.
    const after=Math.min(base.after??0,target.snapshot.blocks.length);
    notice?.(`그림 형식을 ${formatLabel(want)}(으)로 바꿔, AI가 이 장면을 새 형식으로 다시 씁니다.`);
    const scenes=await writeInFormat({target,config:{...target.config,model:render.model,maxScenes:1,plusFocus:focus(target,scene,slot)},want,existing:[{...linkFrom(slot),...base,...(scene.page?.panels?.length?{page:structuredClone(scene.page)}:{}),after}]/* 고친 칸과 칸 속 인물도 AI에게 보임 */,analyze,notice}); /* 그릴 모델 기준으로 칸을 씁니다 · 이 그림 한 장면만 */
    return{scenes:scenes.slice(0,1),config:{}};
}

// 재생성이 따를 형식: 연필에서 이 그림 자리의 형식을 골랐으면 그것, 아니면 그림 설정의 형식
// 설정이 다른 그림의 연필 때문에 바뀐 것이면, 그 전에 그린 그림은 원래 형식 그대로(format-memory.mjs)
export const pickedFormat=(slot,config,job=null)=>{if(slot?.plusFormat&&PAGE_FORMATS.some(([id])=>id===slot.plusFormat))return slot.plusFormat;const want=wantedFormat(config);return plusBeforePick(job,want)?jobFormat(job):want;};

// 그림 고치기(연필) 창의 '그림 형식' 칸. 처음 값은 이 그림의 형식. 바꿔서 다시 그리면 다음 답변의 형식도 됩니다.
// initial: 처음 고른 값(예전 지시를 불러와 다시 연 경우), onPick(형식): 칸을 바꿀 때
export function formatField({job,config,initial='',onPick=null}){
    const box=el('section','ap2-edit-block'),head=el('header','');
    const v5=pagesAllowed(config);
    head.append(el('h3','','그림 형식'),el('p','ap2-muted',v5?'형식을 바꿔 다시 그리면, 다음 답변의 그림도 그 형식으로 그립니다(그림 설정의 형식이 바뀜). 다른 예전 그림은 그대로입니다. 이 자리에 그 형식으로 그린 예전 그림이 있으면 그 지시를 불러오고, 없으면 AI가 장면을 새 형식으로 다시 씁니다(AI 요청 1번). 흑백 만화와 컬러 만화끼리는 칸을 그대로 씁니다.':'이 그림만 다른 형식으로 다시 그립니다. 만화·웹툰 형식은 V5 모델에서만 되니, 위 그림체 프리셋에서 V5 모델 프리셋을 고르거나 그림 설정에서 모델을 바꿔 주세요.'));
    const start=jobFormat(job);
    const pick=field('형식',initial||start,{choices:PAGE_FORMATS.map(([id,label])=>[id,label])});
    for(const type of ['input','change'])pick.input.addEventListener(type,event=>event.stopPropagation());
    if(onPick)pick.input.addEventListener('change',()=>onPick(pick.read()||start));
    box.append(head,pick.wrap);
    return{wrap:box,read:()=>pick.read()||start,changed:()=>(pick.read()||start)!==start};
}
// 장면 편집 창의 재분석: 편집 중인 장면의 형식을 지킵니다. (전에는 그림 설정의 형식을 따라 만화가 조용히 삽화가 됐음 · 50차)
// own: 이미 그린 그림을 고치는 창이면 삽화는 삽화로 둡니다. 새 장면은 예전처럼 그림 설정의 형식을 따릅니다.
export async function reanalyze({target,old,direction,scope,analyze,notice,own=false,slot=null}){
    // 방금 [추가]한 빈 장면은 형식을 정하지 않습니다(다른 장면의 형식을 따름).
    const blank=s=>!String(s.prompt??'').trim()&&!s.page&&!s.characters?.length;
    const kind=s=>s.page?.panels?.length?(s.cut&&(s.pageFormat??'webtoon')==='webtoon'?'cuts':s.pageFormat??'manga'):'single';
    const kinds=[...new Set(old.filter(s=>!blank(s)).map(kind))];
    const usual=cutMode(target.config)?'cuts':pageFormat(target.config);
    // 새 장면은 그림 설정의 형식을 따르되, 만화 · 웹툰이면 칸이 있는지 확인합니다(51차).
    const want=kinds.length===1&&(kinds[0]!=='single'||own)?kinds[0]:!own&&kinds.length<=1&&usual!=='single'?usual:'';
    if(scope!=='all'||(!want&&kinds.length<=1))return analyze(target,old,direction,scope);
    if(!want)throw new Error('형식이 다른 장면이 섞여 있어 전체를 한 번에 다시 쓸 수 없습니다. 수정 범위를 구도 · 배경 · 인물 중에서 골라 주세요.');
    const before=target.config;
    // 장면 수는 편집 중인 그대로. 이미 그린 그림 하나면 그 그림의 순간만 고칩니다.
    const config={...before,maxScenes:old.length,...(own&&old.length===1?{plusFocus:{...focus(target,old[0],slot),direction:true}}:{})};
    try{return await writeInFormat({target,config,want,existing:old,direction,analyze,notice,persist:true,strict:true});}
    finally{target.config=before;}
}
