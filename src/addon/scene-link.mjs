// 씬북+ · 같은 장면 자동 이어 그리기 (59차): 규칙과 계산. 화면은 scene-link-ui.mjs.
// - 앞 답변의 마지막 장면(배경 · 날씨 · 소품 · 옷)을 '장면 상태'로 읽어, 원래 보내던 장면 쓰기 요청에 함께 보냅니다(AI 요청을 더 하지 않음).
// - AI는 장면마다 link: same / new 장소 이름 / unsure 를 적습니다.
//   same이면 AI가 옷을 비워 둔 인물에게 앞 장면의 옷을 입힙니다. new · unsure면 앞 장면에서 아무것도 가져오지 않습니다.
// - 기준은 저장하지 않고 채팅 기록에서 매번 찾습니다 → 답변을 고치거나 지우고 넘겨도 그때 보이는 답변을 따릅니다.
// - 사용자가 [변경] · [해제]한 것만 그 답변에 plusBase로 적습니다.
import { sourceKey } from '../../plugin/core.mjs';
import { tagKind, onlyWear, wearBefore, headWord } from './outfit-words.mjs';

export const LINK_KEY='autopic2_scene_link';
const KEY='autopic2',LOOK_BACK=60,MAX_PLACE=600;
const stContext=()=>{try{return globalThis.SillyTavern.getContext();}catch{return null;}};
export const linkOn=()=>stContext()?.extensionSettings?.[LINK_KEY]!==false;

const clean=value=>typeof value==='string'?value.trim():'',same=(a,b)=>clean(a).toLowerCase().replace(/\s+/g,' ')===clean(b).toLowerCase().replace(/\s+/g,' ');
// 원본 context.mjs의 '그대로' 표현과 같은 뜻
const UNCHANGED=/^(?:same(?: as (?:before|usual|default|always))?|unchanged|default|usual|as before|as usual|기본|그대로|평소|원래)$/i;
const COUNT=/^(?:\d+\+?\s*(?:girls?|boys?|others?|people|persons?)|multiple (?:girls|boys|others)|solo|solo focus|couple|group|crowd|no humans)$/i;
export const settingOf=prompt=>clean(prompt).split(',').map(x=>x.trim()).filter(x=>x&&!COUNT.test(x)).join(', ').slice(0,MAX_PLACE);
const entryOf=(library,ch)=>library?.find(x=>x.name&&x.name===ch?.name)??library?.find(x=>x.id&&x.id===ch?.id)??null;
const nameOf=(library,ch)=>entryOf(library,ch)?.name??clean(ch?.name);

// ---- 앞 장면 찾기 ----
const castOf=scene=>[...(scene?.characters??[]),...(scene?.page?.panels??[]).flatMap(panel=>panel.characters??[])];
const tagsOf=text=>clean(text).split(',').map(x=>x.trim()).filter(Boolean),bare=tag=>tag.toLowerCase().replace(/^-?\d*\.?\d+::|::$|[{}[\]]/g,'').trim();
// 복장으로 쓴 태그 가운데 프롬프트에 아직 남은 것
const leftOutfit=ch=>{const has=new Set(tagsOf(ch.prompt).map(bare));return tagsOf(ch.plusLook?.outfit).filter(tag=>has.has(bare(tag)));};
// 사람이 글로 옷을 고쳤으면 고친 옷, 안 고쳤으면 null. said: AI가 쓴 그대로의 인물 프롬프트(외형, 복장, 동작 순서)
// 새로 적은 태그는 옷 이름이면 어디에 적었든 옷으로 봅니다. 모르는 낱말은, 원래 옷을 지우고 그 자리(표정 · 동작보다 앞)에 적었을 때만 옷으로 봅니다.
// 함께 고친 자세 · 표정 · 머리색은 다음 그림에 따라가지 않습니다(64차).
const spoken=text=>clean(text).replace(/,?\s*speech bubble\b[\s\S]*$/i,'');
// entry: 등록된 인물. 저장해 둔 복장에 있는 태그는 낱말을 몰라도 옷입니다.
function editedOutfit(ch,said,entry=null){
    if(said===ch.prompt)return null;
    const outfit=tagsOf(ch.plusLook?.outfit),left=leftOutfit(ch),worn=new Set(outfit.map(bare)),lookTags=tagsOf(ch.plusLook?.look),look=new Set(lookTags.map(bare));
    const own0=new Set([entry?.outfit,...(entry?.profiles??[]).map(x=>x.outfit)].flatMap(tagsOf).map(bare)),now=tagsOf(spoken(ch.prompt)).map(tag=>({tag,key:bare(tag),kind:own0.has(bare(tag))?'wear':tagKind(tag)})),first=tagsOf(spoken(said)).map(bare),known=new Set([...first,...look,...worn]),has=new Set(now.map(x=>x.key));
    const replaced=left.length<outfit.length;if(replaced)for(const x of now){const tag=known.has(x.key)||x.kind!=='pose'?'':wearBefore(x.tag);if(tag)Object.assign(x,{tag,kind:'wear'});} /* 옷을 바꾸며 'red dress fluttering'처럼 적은 것은 옷만 */
    const act=new Set(first.slice(first.findLastIndex(key=>worn.size?worn.has(key):look.has(key))+1)),start=now.findLastIndex(x=>look.has(x.key)&&!worn.has(x.key))+1,wear=x=>worn.has(x.key)||x.kind==='wear'&&!known.has(x.key);
    // 외형에 적힌 장신구의 색만 바꾼 것(red ribbon → blue ribbon)은 외형을 고친 것
    const swapped=lookTags.filter(tag=>!has.has(bare(tag))),heads=swapped.filter(tag=>tagKind(tag)==='wear').map(headWord),own=new Set();
    for(const x of now)if(!known.has(x.key)&&x.kind==='wear'){const at=heads.indexOf(headWord(x.key));if(at>=0){heads.splice(at,1);own.add(x);}}
    const put=now.findIndex(x=>worn.has(x.key));for(const [i,x] of now.entries())if(heads.length&&i<put&&!own.has(x)&&!known.has(x.key)&&x.kind==='wear'){heads.shift();own.add(x);} /* 남은 옷보다 앞, 외형 자리에서 바꾼 것 */
    const from=Math.max(start,swapped.length?now.findIndex(x=>wear(x)&&!own.has(x)):0),end=now.findIndex((x,i)=>i>=start&&!wear(x)&&(act.has(x.key)||x.kind==='pose'));
    const kept=now.filter((x,i)=>!own.has(x)&&(wear(x)||replaced&&!x.kind&&!known.has(x.key)&&i>=from&&(end<0?now.some((y,k)=>k>i&&wear(y)):i<end)));
    return replaced||kept.some(x=>!worn.has(x.key))?kept.map(x=>worn.has(x.key)||own0.has(x.key)?x.tag:onlyWear(x.tag)).join(', '):null;
}
// AI가 고쳐 쓴 글을 적어 둡니다. 그 뒤에 사람이 또 고쳤는지 알아보려고.
// 칸 속 인물은 칸마다 적어 둡니다(뒤 칸을 지워도 남은 칸과 견줄 수 있게).
const markPanels=scene=>{for(const panel of scene.page?.panels??[])for(const ch of panel.characters??[])if(ch.plusLook)ch.plusLook.said=ch.prompt;};
export const plusRedo=(link,scene)=>(markPanels(scene),{...link,redo:Object.fromEntries(castOf(scene).filter(ch=>clean(ch.name)).map(ch=>[clean(ch.name),ch.prompt]))});
// '인물만' 고쳐 쓰기(mergeRevision)는 글만 옮기므로 복장 기록과 위 기록도 맞춥니다.
export function plusRevised(merged,proposed,scope){
    if(scope!=='characters'||!merged.plusLink||merged.page?.panels?.length/* 칸은 안 바뀜 */)return merged;
    merged.characters.forEach((ch,i)=>{const look=proposed.characters[i]?.plusLook;if(look)ch.plusLook=look;});merged.plusLink=plusRedo(merged.plusLink,merged);return merged;
}
// 장면 하나 → 장면 상태 {label, place, worn:{이름:{outfit, profileId}}, people:[이름]}
export function stateOf(scene,library=[]){
    if(!scene||scene.finalPrompt)return null;
    const place=settingOf(scene.prompt),cast=castOf(scene),worn={};
    const last=new Map(cast.map(ch=>[nameOf(library,ch),ch]));
    if(scene.plusLink){
        Object.assign(worn,structuredClone(scene.plusLink.worn??{}));
        for(const [name,ch] of last){
            const said=scene.plusLink.said?.[name];if(!name||said===undefined)continue;
            // AI로 고쳐 쓴 인물은 복장 기록 자체가 다르고, 사람이 고친 인물은 글만 다릅니다.
            const again=clean(ch.plusLook?.outfit)!==clean(scene.plusLink.wore?.[name]),redo=ch.plusLook?.said??scene.plusLink.redo?.[clean(ch.name)],entry=entryOf(library,ch),fixed=again?(redo===undefined?null:editedOutfit(ch,redo,entry))??leftOutfit(ch).join(', '):editedOutfit(ch,redo??said,entry);if(fixed===null)continue;
            const profileId=clean(ch.profileId)||(said.startsWith(clean(ch.plusLook?.look))?worn[name]?.profileId:'');
            if(!fixed&&!profileId||!profileId&&same(fixed,entryOf(library,ch)?.outfit))delete worn[name];else worn[name]={...(fixed?{outfit:fixed}:{}),...(profileId?{profileId}:{})};
        }
    }
    else for(const ch of cast.map(c=>({...c,plusLook:{...c.plusLook,outfit:leftOutfit(c).join(', ')}}))){const name=nameOf(library,ch),outfit=clean(ch.plusLook?.outfit);if(name&&outfit&&!same(outfit,entryOf(library,ch)?.outfit))worn[name]={outfit};}
    if(!place&&!Object.keys(worn).length)return null;
    // 사람이 배경을 아예 다른 곳으로 고쳤으면 예전 장면 이름을 쓰지 않습니다.
    const was=scene.plusLink?.place===undefined?null:new Set(tagsOf(scene.plusLink.place).map(bare)),moved=!!was?.size&&!!place&&!tagsOf(place).some(tag=>was.has(bare(tag)));
    return{label:!moved&&clean(scene.plusLink?.label)||place.split(', ').slice(0,2).join(', ').slice(0,40)||'앞 장면',place,worn,people:[...new Set([...cast.map(ch=>nameOf(library,ch)),...Object.keys(worn)].filter(Boolean))]};
}
// 그림 하나 → 장면 상태. 고쳐서 다시 그린 그림은 고친 내용을 따르고, 장면 이름 · 옷은 처음 그릴 때의 기록에서 이어받습니다.
export function slotState(slot,job,library=[],planned=null){
    const scene=job?.pageScene??job?.plainScene??job?.scene;if(!scene)return null;
    const at=slot?.versions?.indexOf(job)??-1,link=job.plusLink??slot?.versions?.slice(0,at+1).findLast(v=>v.plusLink)?.plusLink??planned?.plusLink;
    return stateOf({...scene,...(link?{plusLink:link}:{})},library);
}
// 같은 자리에 다시 그린 그림도 처음 그림의 기록을 이어받습니다(처음 그림을 지워도 남게).
export function keepLink(slot,job){if(job.plusLink||job.photo)return;const from=slot.versions.slice(0,(slot.selected??0)+1).findLast(v=>v.plusLink)??slot.versions.findLast(v=>v.plusLink);if(from)job.plusLink=structuredClone(from.plusLink);}
const lastJob=view=>(view?.slots??[]).filter(s=>!s.deleted&&!s.photo&&s.versions?.length).at(-1);
function stateIn(message,library,until=Infinity){
    const own=message.extra?.[KEY];if(!own)return null;
    if(own.plusBase&&until===Infinity)return own.plusBase.off?{off:true}:{...structuredClone(own.plusBase.state),pinned:true};
    const view=own.views?.[sourceKey(String(message.mes??''),message.swipe_id??0)];if(!view)return null;
    const slots=(view.slots??[]).filter(s=>!s.deleted&&!s.photo&&s.versions?.length),whole=until===Infinity,shown=s=>s?.versions[s.selected]??s?.versions.at(-1);
    let slot=null,state=null;
    // 답변 전체 그리기를 했으면 그 편의 마지막 장이 이 답변의 끝 장면
    const episode=whole&&slots.findLast(s=>s.episode)?.episode.id;
    if(episode){
        const plan=view.plusEpisode?.id===episode?view.plusEpisode:null,page=plan?.pages.at(-1);
        slot=page?slots.find(s=>s.episode?.id===episode&&s.episode.no===page.plusEp?.no)??null:slots.filter(s=>s.episode?.id===episode).at(-1);
        state=(slot&&slotState(slot,shown(slot),library,page))??stateOf(page,library);slot??=slots.findLast(s=>s.episode?.id===episode);
    }
    // 마지막 장면 지시. 그 지시로 그린 그림이 있으면 그림을 봅니다(사람이 고쳐 그렸을 수 있음).
    if(!state){
        const scene=(view.draft??[]).filter(x=>x.after<until&&!x.finalPrompt).at(-1),id=scene?.plusLink?.id;
        slot=id?slots.findLast(s=>s.versions.some(v=>v.plusLink?.id===id))??null:null;
        state=(slot&&slotState(slot,shown(slot),library,scene))??stateOf(scene,library);
    }
    if(!state&&whole){slot=lastJob(view);state=slot?slotState(slot,shown(slot),library):null;}
    const job=shown(slot??lastJob(view));
    return state&&{...state,url:job?.url??'',jobId:job?.id??''};
}
// before번째 메시지를 그릴 때 이어 갈 장면. 없으면 null, 사용자가 끊었으면 {off:true}.
// until: 고른 문단 그리기에서, 같은 답변의 그 문단보다 앞선 장면까지 봅니다.
export function linkBase(chat,before,library=[],until=0){
    if(until>0&&chat[before]){const own=stateIn(chat[before],library,until);if(own)return{...own,gap:0};}
    for(let i=Math.min(before,chat.length)-1;i>=0&&i>=before-LOOK_BACK;i--){
        const m=chat[i];if(!m||m.is_user||m.is_system)continue;
        const state=stateIn(m,library);if(state)return{...state,at:i,gap:before-i};
    }
    return null;
}
// 장면을 쓰는 요청의 설정에 이어 그리기를 싣습니다. 꺼져 있으면 설정을 그대로 돌려줍니다.
export function plusLinked(config,chat,index){
    const {plusLink:old,...rest}=config;if(!linkOn())return rest;
    const from=config.plusSelection?.blocks?.[0]??0,base=linkBase(chat,index,config.library??[],from);
    return{...rest,plusLink:{base:base&&!base.off?base:null}};
}
// 답변이 오기 전에 지시를 넣을 때, 그 답변의 자리. 다시 쓰는 답변은 자기 자신을 앞 장면으로 보지 않습니다.
// 이어쓰기는 자기 글이 남으므로 자기 마지막 장면을 봅니다.
export const upcomingIndex=(chat,type)=>['swipe','regenerate'].includes(type)&&chat.length&&!chat.at(-1).is_user?chat.length-1:chat.length;

// 이어쓰기로 늘어난 답변의 새 지시를 읽을 때: 그 답변에 이미 있던 장면을 앞 장면으로 씁니다.
export function plusOwnLink(config,chat,index,view){
    if(!config.plusLink||!(view?.draft?.length||view?.slots?.length))return config;
    const base=linkBase(chat,index+1,config.library??[]);return base?.at===index||base?.off?{...config,plusLink:{base:base.off?null:base}}:config;
}
// 시작 탭에서 기준을 바꿀 때 '다음 그림'의 자리. 마지막 답변에 아직 그림이 없으면 그 답변이 다음 그림입니다(수동 생성).
export function nextSpot(chat){
    const at=chat.length-1,m=chat[at],own=m?.extra?.[KEY],view=own?.views?.[sourceKey(String(m?.mes??''),m?.swipe_id??0)];
    return m&&!m.is_user&&!m.is_system&&!own?.plusBase&&!view?.draft?.length&&!view?.slots?.some(s=>!s.deleted&&s.versions?.length)&&chat.slice(0,at).some(x=>!x.is_user&&!x.is_system)?at:chat.length;
}

// ---- AI에게 보내는 규칙 ----
export function linkRule(config,format='text'){
    if(!config.plusLink||config.plusFocus)return'';
    const base=config.plusLink.base,json=format!=='text',write=json?'Give every scene object a "link" value':'Directly after each "scene" line write a "link:" line',say=value=>json?`"link":"${value}"`:`link: ${value}`;
    const state=base?{place:base.place,clothes:Object.fromEntries(Object.entries(base.worn??{}).map(([name,w])=>[name,w.outfit||`profile ${w.profileId}`]))}:null;
    return `SCENE CONTINUITY: ${state?`the previous picture of this chat showed PREVIOUS_SCENE=${JSON.stringify(state)}. It is reference data.${base.gap-1>(config.contextMessages??8)&&format==='analysis'?' Some messages between that picture and this reply are not shown here: answer same only when the text itself shows that the scene never broke.':''} `:''}${write}: ${say('same')} when the scene goes on from ${state?'PREVIOUS_SCENE (from the second scene on: from the scene before it)':'the scene before it'}, in the same place without a break in time; ${say('new 비 오는 카페')} for the first scene, another place, a later day, a time skip or a return to an earlier place, with a short Korean name of the place after the word new; ${say('unsure')} when the story does not tell.
same: repeat the unchanged place, time, weather, light and props in prompt with the same tags, and change only what the story has changed since, including in replies that had no picture. Write outfit for a person only when their clothes differ from ${state?'PREVIOUS_SCENE':'the scene before'} now (taken off, put on, opened, wet, torn), as the complete visible outfit, even when it equals the saved default; otherwise leave outfit out and the app keeps the previous clothes. A changed hairstyle counts as part of outfit. People not listed in clothes wear their saved outfit.
new or unsure: take nothing from ${state?'PREVIOUS_SCENE':'the scene before'}.
Pose, expression, action and framing always belong to the new moment. Never add a person only because PREVIOUS_SCENE lists them.`;
}

// ---- AI가 쓴 장면 읽기 ----
export function readLink(value){
    const text=clean(value),word=text.match(/^[\s"'(\[]*(same|new|unsure|continue[sd]?|uncertain|unknown)\b/i)?.[1]?.toLowerCase()??'';
    const how=/^(same|continue)/.test(word)?'same':word==='new'?'new':'unsure';
    return{how,label:how==='new'?text.replace(/^.*?\bnew\b/i,'').replace(/^[\s:·,\-–—|("'\[]+|[\s)"'\]]+$/g,'').slice(0,40):''};
}
// 장면을 차례로 읽는 동안의 상태. open(raw) → wear(인물), 다 읽은 장면은 close(scene)
export function linkReader(config){
    const library=config.library??[];let current=config.plusLink?.base??null;
    return{open(raw){
        if(!config.plusLink||config.plusFocus)return{wear:ch=>ch,close(){}};
        let {how,label}=readLink(raw?.link);if(how==='same'&&!current)how='new';
        const worn=how==='same'?structuredClone(current.worn??{}):{};if(how==='same')label=current.label;
        return{
            wear(ch){
                if(!ch||typeof ch!=='object')return ch;
                const name=nameOf(library,ch),entry=entryOf(library,ch);if(!name)return ch;
                const outfit=UNCHANGED.test(clean(ch.outfit))?'':clean(ch.outfit),profileId=clean(ch.profileId);
                if(!outfit&&!profileId){const was=worn[name];return was?{...ch,...(was.outfit?{outfit:was.outfit}:{}),...(was.profileId?{profileId:was.profileId}:{})}:ch;}
                if(outfit&&!profileId&&same(outfit,entry?.outfit))delete worn[name];else worn[name]={...(outfit?{outfit}:{}),...(profileId?{profileId}:{})};
                return ch;
            },
            close(scene){markPanels(scene);
                const place=settingOf(scene.prompt),cast=castOf(scene).filter(ch=>nameOf(library,ch)),said=Object.fromEntries(cast.map(ch=>[nameOf(library,ch),ch.prompt])),wore=Object.fromEntries(cast.map(ch=>[nameOf(library,ch),clean(ch.plusLook?.outfit)]));
                scene.plusLink={id:crypto.randomUUID().slice(0,8),how,label,worn,place,said,wore}; /* said · wore · place: 나중에 사람이 고쳤는지 알아보려고 */
                current={label:label||stateOf(scene,library)?.label||'',place,worn};
            },
        };
    }};
}
