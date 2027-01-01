// 씬북+ · 같은 장면 자동 이어 그리기 (59차): 규칙과 계산. 화면은 scene-link-ui.mjs.
// - 앞 답변의 마지막 장면(배경 · 날씨 · 소품 · 옷)을 '장면 상태'로 읽어, 원래 보내던 장면 쓰기 요청에 함께 보냅니다(AI 요청을 더 하지 않음).
// - AI는 장면마다 link: same / new 장소 이름 / unsure 를 적습니다.
//   same이면 AI가 옷을 비워 둔 인물에게 앞 장면의 옷을 입힙니다. new · unsure면 앞 장면에서 아무것도 가져오지 않습니다.
// - 기준은 저장하지 않고 채팅 기록에서 매번 찾습니다 → 답변을 고치거나 지우고 넘겨도 그때 보이는 답변을 따릅니다.
// - 사용자가 [변경] · [해제]한 것만 그 답변에 plusBase로 적습니다.
import { sourceKey } from '../../plugin/core.mjs';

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
// 장면 하나 → 장면 상태 {label, place, worn:{이름:{outfit, profileId}}, people:[이름]}
export function stateOf(scene,library=[]){
    if(!scene||scene.finalPrompt)return null;
    const place=settingOf(scene.prompt),cast=castOf(scene),worn={};
    if(scene.plusLink)Object.assign(worn,structuredClone(scene.plusLink.worn??{}));
    else for(const ch of cast){const name=nameOf(library,ch),outfit=clean(ch.plusLook?.outfit);if(name&&outfit&&!same(outfit,entryOf(library,ch)?.outfit))worn[name]={outfit};}
    if(!place&&!Object.keys(worn).length)return null;
    return{label:clean(scene.plusLink?.label)||place.split(', ').slice(0,2).join(', ').slice(0,40)||'앞 장면',place,worn,people:[...new Set([...cast.map(ch=>nameOf(library,ch)),...Object.keys(worn)].filter(Boolean))]};
}
const lastJob=view=>(view?.slots??[]).filter(s=>!s.deleted&&!s.photo&&s.versions?.length).at(-1);
function stateIn(message,library,until=Infinity){
    const own=message.extra?.[KEY];if(!own)return null;
    if(own.plusBase&&until===Infinity)return own.plusBase.off?{off:true}:{...structuredClone(own.plusBase.state),pinned:true};
    const view=own.views?.[sourceKey(String(message.mes??''),message.swipe_id??0)];if(!view)return null;
    const slot=lastJob(view),job=slot?.versions[slot.selected],page=slot?.episode&&view.plusEpisode?.id===slot.episode.id?view.plusEpisode.pages.find(x=>x.plusEp?.no===slot.episode.no):null,draft=(view.draft??[]).filter(scene=>scene.after<until&&!scene.finalPrompt);
    const state=stateOf(draft.at(-1),library)??(until===Infinity&&job?stateOf(page??job.pageScene??job.plainScene??job.scene,library):null);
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
export const upcomingIndex=(chat,type)=>['swipe','regenerate','continue'].includes(type)&&chat.length&&!chat.at(-1).is_user?chat.length-1:chat.length;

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
            close(scene){scene.plusLink={how,label,worn};current={label:label||stateOf(scene,library)?.label||'',place:settingOf(scene.prompt),worn};},
        };
    }};
}
