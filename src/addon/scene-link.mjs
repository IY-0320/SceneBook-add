// 씬북+ · 같은 장면 자동 이어 그리기 (59차): 규칙과 계산. 화면은 scene-link-ui.mjs.
// - 앞 답변의 마지막 장면(배경 · 날씨 · 소품 · 옷)을 '장면 상태'로 읽어, 원래 보내던 장면 쓰기 요청에 함께 보냅니다(AI 요청을 더 하지 않음).
// - AI는 장면마다 link(same · move · later · newday · past · back · unsure)를 적고, 옷이 바뀌면 change에 본문 문장과 함께 적습니다.
//   장소 · 시간 · 옷 · 배경을 따로 판단하는 일은 scene-state.mjs, 본문 근거는 outfit-proof.mjs, 배경은 place-words.mjs(65차).
// - 기준은 실제로 그려진 그림만. 안 그린 콘티 · 실패 · 대기는 기준이 아닙니다.
// - 기준은 저장하지 않고 채팅 기록에서 매번 찾습니다 → 답변을 고치거나 지우고 넘겨도 그때 보이는 답변을 따릅니다.
// - 사용자가 [변경] · [해제]한 것만 그 답변에 plusBase로 적습니다.
import { sourceKey } from '../../plugin/core.mjs';
import { tagKind, onlyWear, wearBefore, headWord } from './outfit-words.mjs';
import { sceneReader, settingOf, personOf, askedLook, UNCHANGED } from './scene-state.mjs';
import { heldIn } from './place-words.mjs';
import { plusPageShape } from './page-shape.mjs';
export { settingOf };
export { readLink } from './scene-state.mjs';

export const LINK_KEY='autopic2_scene_link';
const KEY='autopic2',LOOK_BACK=60,TALE_MAX=60000;
const stContext=()=>{try{return globalThis.SillyTavern.getContext();}catch{return null;}};
// 이어 그리기 스위치: 실험판(dev)은 true, 배포 준비판(release-prep)은 false. false면 화면과 기능이 모두 숨습니다.
// 저장해 둔 켬/끔 값과 채팅에 적힌 기준(plusBase)은 지우지 않고 읽지만 않습니다.
export const LINK_READY=false;
export const linkOn=()=>LINK_READY&&stContext()?.extensionSettings?.[LINK_KEY]!==false;

const clean=value=>typeof value==='string'?value.trim():'',same=(a,b)=>clean(a).toLowerCase().replace(/\s+/g,' ')===clean(b).toLowerCase().replace(/\s+/g,' ');
const entryOf=(library,ch,known=[])=>personOf(library??[],known,ch)?.entry??null;
export const nameOf=(library,ch,known=[])=>personOf(library??[],known,ch)?.key??clean(ch?.name);

// ---- 앞 장면 찾기 ----
export const castOf=scene=>[...(scene?.characters??[]),...(scene?.page?.panels??[]).flatMap(panel=>panel.characters??[])];
export const tagsOf=text=>clean(text).split(',').map(x=>x.trim()).filter(Boolean),bare=tag=>tag.toLowerCase().replace(/^-?\d*\.?\d+::|::$|[{}[\]]/g,'').trim();
// 복장으로 쓴 태그 가운데 프롬프트에 아직 남은 것
const leftOutfit=ch=>{const has=new Set(tagsOf(ch.prompt).map(bare));return tagsOf(ch.plusLook?.outfit).filter(tag=>has.has(bare(tag)));};
// 사람이 글로 옷을 고쳤으면 고친 옷, 안 고쳤으면 null. said: AI가 쓴 그대로의 인물 프롬프트(외형, 복장, 동작 순서)
// 새로 적은 태그는 옷 이름이면 어디에 적었든 옷으로 봅니다. 모르는 낱말은, 원래 옷을 지우고 그 자리(표정 · 동작보다 앞)에 적었을 때만 옷으로 봅니다.
// 함께 고친 자세 · 표정 · 머리색은 다음 그림에 따라가지 않습니다(64차).
export const spoken=text=>clean(text).replace(/,?\s*(?:speech|thought) bubble\b[\s\S]*$/i,'');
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
// was: 고쳐 쓰기 전의 장면. 옷이 그대로면 처음 어느 칸에서 온 옷인지(ask)를 이어받고, 달라졌으면 사람이 시킨 옷(fixed)으로 봅니다(기준을 바꿔도 안 바꿈).
export function plusRedo(link,scene,was=null){
    markPanels(scene);
    if(was){
        const old=was.page?.panels??[],now=scene.page?.panels??[],mate=(ch,i)=>[now.length?old[old.length===now.length?i:Math.floor(i*old.length/now.length)]?.characters:null,was.characters,...old.map(p=>p.characters).reverse()].map(list=>list?.find(x=>clean(x.name)===clean(ch.name))).find(Boolean);
        for(const [ch,i] of [...(scene.characters??[]).map(ch=>[ch,0]),...now.flatMap((panel,i)=>(panel.characters??[]).map(ch=>[ch,i]))]){
            const own=mate(ch,i);if(!ch.plusLook)continue;
            if(!own?.plusLook||own.plusLook.fixed||!same(own.plusLook.outfit,ch.plusLook.outfit))ch.plusLook.fixed=true;else if(link.id)ch.plusLook.ask=own.plusLook.ask??{s:link.id,p:-1};
        }
    }
    return{...link,redo:Object.fromEntries(castOf(scene).filter(ch=>clean(ch.name)).map(ch=>[clean(ch.name),ch.prompt]))};
}
// 그림에는 다시 읽기용 기록(raw · from)을 남기지 않습니다. 초안 · 콘티에서만 쓰고, 그림마다 쌓이면 채팅 파일이 커집니다.
export const plusSlim=link=>{const {raw,from,...rest}=link;return rest;};
// '인물만' 고쳐 쓰기(mergeRevision)는 글만 옮기므로 복장 기록과 위 기록도 맞춥니다.
export function plusRevised(merged,proposed,scope){
    if(scope!=='characters'||merged.page?.panels?.length/* 칸은 안 바뀜 */)return merged;
    merged.characters.forEach((ch,i)=>{const look=proposed.characters[i]?.plusLook;if(look)ch.plusLook=look;});if(merged.plusLink)merged.plusLink=plusRedo(merged.plusLink,merged);return merged;
}
// 장면 하나 → 장면 상태 {label, place, worn:{이름:{outfit, profileId, look, spare, bare, held}}, known:[옷이 정해진 사람], people:[이 장면에 나온 사람], seen:본문 어디까지, hold:회상 밖의 현재}
export function stateOf(scene,library=[]){
    if(!scene||scene.finalPrompt)return null;
    const link=scene.plusLink,known=link?.known??[],place=settingOf(scene.prompt),cast=castOf(scene),worn={};
    const last=new Map(cast.map(ch=>[nameOf(library,ch,known),ch]));
    if(link){
        Object.assign(worn,structuredClone(link.worn??{}));
        for(const [name,ch] of last){
            const said=link.said?.[name];if(!name)continue;if(said===undefined){const own=leftOutfit(ch).join(', ');if(own&&!same(own,entryOf(library,ch,known)?.outfit))worn[name]={...worn[name],outfit:own};continue;} /* 다른 장에서 옮겨 온 칸의 인물 */
            // AI로 고쳐 쓴 인물은 복장 기록 자체가 다르고, 사람이 고친 인물은 글만 다릅니다.
            const again=clean(ch.plusLook?.outfit)!==clean(link.wore?.[name]),redo=ch.plusLook?.said??link.redo?.[clean(ch.name)],entry=entryOf(library,ch,known),fixed=again?(redo===undefined?null:editedOutfit(ch,redo,entry))??leftOutfit(ch).join(', '):editedOutfit(ch,redo??said,entry);if(fixed===null)continue;
            const profileId=clean(ch.profileId)||(said.startsWith(clean(ch.plusLook?.look))?worn[name]?.profileId:''),{outfit:_,profileId:__,...rest}=worn[name]??{};
            const plain=!fixed&&!profileId||!profileId&&same(fixed,entry?.outfit);
            if(plain&&!Object.keys(rest).length)delete worn[name];else worn[name]={...rest,...(fixed&&!plain?{outfit:fixed}:{}),...(profileId?{profileId}:{})};
        }
    }
    else for(const ch of cast.map(c=>({...c,plusLook:{...c.plusLook,outfit:leftOutfit(c).join(', ')}}))){const name=nameOf(library,ch),entry=entryOf(library,ch),outfit=clean(ch.plusLook?.outfit);if(name&&outfit&&!same(outfit,entry?.outfit))worn[name]={outfit};if(name&&!entry&&clean(ch.plusLook?.look))worn[name]={...worn[name],look:clean(ch.plusLook.look)};}
    for(const [name,ch] of last){const held=heldIn(ch.prompt);if(!name)continue;if(held.length)worn[name]={...worn[name],held};else if(worn[name]?.held){delete worn[name].held;if(!Object.keys(worn[name]).length)delete worn[name];}}
    if(!place&&!Object.keys(worn).length&&!last.size)return null;
    // 사람이 배경을 아예 다른 곳으로 고쳤으면 예전 장면 이름을 쓰지 않습니다.
    const was=link?.place===undefined?null:new Set(tagsOf(link.place).map(bare)),moved=!!was?.size&&!!place&&!tagsOf(place).some(tag=>was.has(bare(tag))),people=[...new Set([...last.keys(),...Object.keys(worn)].filter(Boolean))];
    return{label:!moved&&clean(link?.label)||place.split(', ').slice(0,2).join(', ').slice(0,40)||'앞 장면',place,worn,people,known:[...new Set([...known,...people])],...(link?.seen!==undefined?{seen:link.seen}:{}),...(link?.hold?{hold:structuredClone(link.hold)}:{})};
}
// 만화 한 장의 칸마다 누가 무엇을 입었는지: [{이름: {outfit, profileId}}]
const stepsOf=(scene,library)=>(scene.page?.panels??[]).map(panel=>{const own=stateOf({...scene,characters:[],page:{...scene.page,panels:[panel]}},library)?.worn??{};return Object.fromEntries((panel.characters??[]).map(ch=>nameOf(library,ch,scene.plusLink?.known??[])).filter(Boolean).map(name=>[name,{...(own[name]?.outfit!==undefined?{outfit:own[name].outfit}:{}),...(own[name]?.profileId?{profileId:own[name].profileId}:{})}]));});
// 사람이 지운 생김새(black hair → blonde hair)는 처음 정한 것으로 되돌리지 않게 뺍니다. 등록하지 않은 사람만
function ownLook(state,scene,library){
    for(const [name,w] of Object.entries(state?.worn??{})){if(!w.look||library.some(x=>x.name===name))continue;const has=new Set(castOf(scene).filter(ch=>nameOf(library,ch,state.known)===name).flatMap(ch=>tagsOf(ch.prompt).map(bare)));if(has.size)w.look=tagsOf(w.look).filter(tag=>has.has(bare(tag))).join(', ');}
    return state;
}
// 그림 하나 → 장면 상태. 고쳐서 다시 그린 그림은 고친 내용을 따르고, 장면 이름 · 옷은 처음 그릴 때의 기록에서 이어받습니다.
export function slotState(slot,job,library=[],planned=null){
    const scene=job?.pageScene??job?.plainScene??job?.scene;if(!scene)return null;
    const at=slot?.versions?.indexOf(job)??-1,link=job.plusLink??slot?.versions?.slice(0,at+1).findLast(v=>v.plusLink)?.plusLink??planned?.plusLink;
    return stateOf({...scene,...(link?{plusLink:link}:{})},library);
}
// 같은 자리에 다시 그린 그림도 처음 그림의 기록을 이어받습니다(처음 그림을 지워도 남게).
export function keepLink(slot,job){if(job.plusLink||job.photo)return;const from=slot.versions.slice(0,(slot.selected??0)+1).findLast(v=>v.plusLink)??slot.versions.findLast(v=>v.plusLink);if(from)job.plusLink=structuredClone(from.plusLink);}
// 답변 하나에서 이야기로 가장 뒤에 있는, 실제로 그려진 그림. 늦게 그렸어도 앞 장면이면 앞 장면입니다.
// pin: 그 답변에 직접 정한 기준이 있으면, 그 기준으로 그린 그림만 봅니다.
function lastShown(view,until,pin=''){
    const list=(view?.slots??[]).filter(s=>!s.deleted&&!s.photo&&s.versions?.length).map((slot,order)=>{
        const job=slot.versions[slot.selected]??slot.versions.at(-1),link=slot.versions.findLast(v=>v.plusLink)?.plusLink,page=slot.episode&&view.plusEpisode?.id===slot.episode.id?view.plusEpisode.pages.findIndex(x=>x.plusEp?.no===slot.episode.no):-1;
        const draft=(view.draft??[]).findIndex(x=>x.plusLink?.id&&slot.versions.some(v=>v.plusLink?.id===x.plusLink.id)),planned=page>=0?view.plusEpisode.pages[page]:draft>=0?view.draft[draft]:null;
        const blocks=(planned?.plusSpan?.panels??[]).flatMap(p=>[...(p.blocks??[]),...(p.range??[])]),spot=blocks.length?Math.max(...blocks):link?.seen??(slot.anchor?.index||Infinity);
        return{slot,job,planned,spot,turn:slot.episode?slot.episode.no:draft>=0?draft:order,order};
    }).filter(x=>x.job&&!x.job.failed&&x.job.url&&x.spot<until&&(!pin||x.job.plusLink?.pin===pin));
    return list.sort((a,b)=>a.spot-b.spot||a.turn-b.turn||a.order-b.order).at(-1)??null;
}
// 직접 정한 기준(plusBase)은 적힌 답변을 다시 그릴 때와 그다음 답변에 모두 쓰입니다.
// 그 기준으로 제대로 그린 그림(plusLink.pin이 같음)이 생기면 그다음 답변은 그 그림에서 자동으로 이어 갑니다(65차 후속).
const pinOf=message=>{const own=message?.extra?.[KEY]?.plusBase;return own?String(own.id??'old'):'';};
const pinned=message=>{const own=message.extra[KEY].plusBase;return own.off?{off:true}:{...structuredClone(own.state),pinned:true};};
function stateIn(message,library,until=Infinity){
    const own=message.extra?.[KEY];if(!own)return null;
    const pin=pinOf(message),view=own.views?.[sourceKey(String(message.mes??''),message.swipe_id??0)],last=view&&lastShown(view,until,pin);if(!last)return pin?pinned(message):null;
    const state=slotState(last.slot,last.job,library,last.planned);
    return state&&{...state,...(Number.isFinite(last.spot)?{seen:last.spot}:{}),url:last.job.url??'',jobId:last.job.id??''};
}
// before번째 메시지를 그릴 때 이어 갈 장면. 없으면 null, 사용자가 끊었으면 {off:true}. home: 기준이 적힌 답변, pin: 직접 정한 기준의 이름
// 화면 표시(시작 탭 · 수동 생성 · 답변 전체)와 실제 생성이 모두 이 함수 하나를 씁니다.
// until: 고른 문단 그리기에서, 같은 답변의 그 문단보다 앞선 장면까지 봅니다.
// fresh: 그 자리의 답변이 지워지고 새로 오는 재생성이라, 그 답변에 적힌 기준도 보지 않습니다. 스와이프는 기준이 메시지에 남으므로 fresh가 아닙니다.
export function linkBase(chat,before,library=[],until=0,fresh=false){
    const here=fresh?null:chat[before],pin=here&&!here.is_user?pinOf(here):'';
    if(until>0&&here){const own=stateIn(here,library,until);if(own&&!own.pinned&&!own.off)return{...own,at:before,home:before,pin,gap:0};}
    if(pin)return{...pinned(here),at:before-1,home:before,pin,gap:1}; /* 이 답변의 글은 기준 위에 처음부터 얹힘 */
    for(let i=Math.min(before,chat.length)-1;i>=0&&i>=before-LOOK_BACK;i--){
        const m=chat[i];if(!m||m.is_user||m.is_system)continue;
        const state=stateIn(m,library);if(state)return{...state,at:i,home:i,pin:pinOf(m),gap:before-i};
    }
    return null;
}
// 앞 그림 뒤부터 이번 답변까지의 본문. 그림 없이 지나간 답변과 내 메시지도 들어갑니다.
const line=m=>({text:String(m.mes??''),name:String(m.name??''),...(m.is_user?{user:true}:{})});
function taleOf(chat,index,base){
    const own=chat[index]?line(chat[index]):null,tale=[],at=base&&!base.off?base.at:undefined,player=stContext()?.name1??'';
    if(at===index&&own)return{own:{...own,from:base.seen??0},player};
    if(at!==undefined){let size=0;for(let i=index-1;i>=at;i--){const m=chat[i];if(!m||m.is_system&&!m.extra?.[KEY]?.views)continue;size+=String(m.mes??'').length;if(size>TALE_MAX)break;if(i===at&&base.seen===undefined)break;tale.unshift({...line(m),...(i===at?{from:base.seen}:{})});}}
    return{own,tale,player};
}
// chosen: 지금 기준이 사람이 정한 것(직접 정함 · 연결 해제)인지
const pinFor=base=>base?.pin?{pin:base.pin,chosen:!!(base.pinned||base.off)}:{};
// 장면을 쓰는 요청의 설정에 이어 그리기를 싣습니다. 꺼져 있으면 아무것도 싣지 않습니다.
export function plusLinked(config,chat,index,fresh=false){
    const {plusLink:old,...rest}=config;if(!linkOn())return rest;
    const from=config.plusSelection?.blocks?.[0]??0,base=linkBase(chat,index,config.library??[],from,fresh),live=base&&!base.off?base:null;
    return{...rest,plusLink:{base:live,...pinFor(base),...taleOf(chat,index,live)}};
}
// 답변 전체 그리기: 이어 그리기를 꺼도 한 편 안에서는 이어집니다. base를 주면 그 장 뒤에서 이어 갑니다.
export function episodeLink(config,chat,index,base=null){
    const {plusLink}=plusLinked({...config,plusSelection:undefined},chat,index);
    return base?{base:{...base,at:index,gap:0},...(plusLink?.pin?{pin:plusLink.pin}:{}),...taleOf(chat,index,{...base,at:index})}:plusLink??{base:null,...taleOf(chat,index,null)};
}
// 답변이 오기 전에 지시를 넣을 때, 그 답변의 자리. 다시 쓰는 답변은 자기 자신을 앞 장면으로 보지 않습니다.
// 이어쓰기는 자기 글이 남으므로 자기 마지막 장면을 봅니다.
export const upcomingIndex=(chat,type)=>['swipe','regenerate'].includes(type)&&chat.length&&!chat.at(-1).is_user?chat.length-1:chat.length;

// 이어쓰기로 늘어난 답변의 새 지시를 읽을 때: 그 답변에 이미 있던 장면을 앞 장면으로 씁니다.
export function plusOwnLink(config,chat,index,view){
    if(!config.plusLink||!(view?.draft?.length||view?.slots?.length))return config;
    const base=linkBase(chat,index+1,config.library??[]),live=base?.off?null:base;return base?.at===index||base?.off?{...config,plusLink:{base:live,...pinFor(base),...taleOf(chat,index,live)}}:config;
}
// 시작 탭에서 기준을 바꿀 때 '다음 그림'의 자리. 마지막 답변에 아직 그림이 없으면 그 답변이 다음 그림입니다(수동 생성).
export function nextSpot(chat){
    const at=chat.length-1,m=chat[at],own=m?.extra?.[KEY],view=own?.views?.[sourceKey(String(m?.mes??''),m?.swipe_id??0)];
    return m&&!m.is_user&&!m.is_system&&!own?.plusBase&&!view?.draft?.length&&!view?.slots?.some(s=>!s.deleted&&s.versions?.length)&&chat.slice(0,at).some(x=>!x.is_user&&!x.is_system)?at:chat.length;
}

// ---- AI에게 보내는 규칙 ----
export function linkRule(config,format='text'){
    if(!config.plusLink||config.plusFocus)return'';
    const base=config.plusLink.base,json=format!=='text',say=value=>json?`"link":"${value}"`:`link: ${value}`,from=base?'PREVIOUS_SCENE (from the second scene on: from the scene before it)':'the scene before it',per=f=>Object.fromEntries(Object.entries(base.worn??{}).map(([name,w])=>[name,f(w)]).filter(([,v])=>v&&v.length));
    const extra=base?Object.fromEntries(Object.entries({held:per(w=>w.held),takenOff:per(w=>w.spare),looks:per(w=>w.look)}).filter(([,v])=>Object.keys(v).length)):{};
    const state=base?{place:base.place,...extra,clothes:per(w=>w.outfit||(w.profileId?`profile ${w.profileId}`:''))}:null;
    return `SCENE CONTINUITY: ${state?`the previous picture of this chat showed PREVIOUS_SCENE=${JSON.stringify(state)}. It is reference data.${base.gap-1>(config.contextMessages??8)&&format==='analysis'?' Some messages between that picture and this reply are not shown here: answer same only when the text itself shows that the scene never broke.':''} `:''}${json?'Give every scene object a "link" value':'Directly after each "scene" line write a "link:" line'}, comparing it with ${from}:
${say('same')} = same place, no break in time. ${say('move 비 오는 거리')} = the people go to another place at the same time of the story (also the first scene). ${say('later 카페')} = hours pass on the same day. ${say('newday 집 침실')} = the next day or later. ${say('past 어린 시절')} = this picture shows a memory, dream or imagined scene. ${say('back 카페')} = the story returns from it to the present. ${say('unsure')} = the story does not tell. After the word write a short Korean name of the place.
PLACE: for same, repeat the unchanged place, furniture, props, time, weather and light in prompt with the same tags and change only what the text changed. Drop what ended: rain that stopped, a lamp switched off, an umbrella or book put away. Never keep two times of day or two kinds of weather. For another place write its own background.
CLOTHES: clothes stay on when people move, and when hours pass. Leave outfit out for everybody whose clothes did not change${state?' since PREVIOUS_SCENE':''}; the app keeps them. Only when the text itself says that a person's clothes changed (taken off, put on, changed, opened, wet, torn, transformed, hair tied or let down, glasses off) ${json?'add to that character "change":[{"kind":"remove | add | replace | state","tags":"English tags of the item","quote":"exact words of the text that say it"}]':'write under that char a line: change: remove | black coat | exact words of the text that say it. The first word is remove, add, replace (a whole new outfit) or state (wet, torn, open)'}. For replace also write the complete new outfit. A plan, wish, order, question, memory, denial, clothes in a shop or on somebody else are no change. Name the person whose clothes changed, not the one who did it: when A takes off B's coat, the change belongs to B; when A puts a coat on B, A has remove and B has add. People who are not listed in clothes wear their saved outfit; before you invent one, use their saved profiles and outfit. For newday write the outfit of everybody as that day would have it. Nobody bathes or showers in street clothes: for a person who is washing in this picture write the outfit as it is in the bath even when the text never says that the clothes came off, and write the outfit again when that person is dressed afterwards.
Pose, expression, action, framing, people count and dialogue always belong to the new moment; do not repeat the earlier composition. Never add a person only because PREVIOUS_SCENE lists them.`;
}

// ---- AI가 쓴 장면 읽기 ----
// AI가 적은 차림 그대로. 빠뜨린 것만 채웁니다: 앞 칸에 적은 옷 → 그림에 남아 있는 기록(plusLook). 글에서 옷을 어림하지 않습니다.
function asWritten(raw,scene,library,directed){
    const worn=new Map(),looks=new Map(),cast=castOf(scene),by=name=>cast.filter(ch=>clean(ch.name)===name),shaped=plusPageShape(raw),twins=new Set([shaped?.panels??[{characters:shaped?.characters??raw?.characters}]].flat().flatMap(p=>{const names=(Array.isArray(p?.characters)?p.characters:[]).map(c=>clean(c?.name));return names.filter((x,i)=>names.indexOf(x)!==i);}));
    // 그 사람의 기록이 모든 칸에서 같고, 글에도 그대로 남아 있을 때만
    const drawn=name=>{const own=by(name),all=new Set(own.map(ch=>{const out=clean(ch.plusLook?.outfit);return leftOutfit(ch).length===tagsOf(out).length?out:'';}));return all.size===1?[...all][0]:'';};
    const looked=name=>{const own=by(name),was=own.find(ch=>clean(ch.plusLook?.look)),has=new Set(own.flatMap(ch=>tagsOf(ch.prompt).map(bare)));return was?tagsOf(was.plusLook.look).filter(tag=>has.has(bare(tag))).join(', '):'';};
    return{close(){},wear(ch){
        const name=clean(ch?.name);if(!name||twins.has(name))return ch;
        const said=UNCHANGED.test(clean(ch.outfit))?'':clean(ch.outfit),profileId=clean(ch.profileId),now=said||profileId?{outfit:said,profileId}:worn.get(name)??{outfit:directed?'':drawn(name),profileId:''};
        if(!clean(ch.plusOwn)||ch.plusDay)worn.set(name,now);/* 회상 칸의 옷은 다음 칸으로 잇지 않음 */const look=entryOf(library,ch)?'':askedLook(looks.get(name)??looked(name),ch.appearance);if(look)looks.set(name,look);
        return{...ch,outfit:now.outfit,...(now.profileId?{profileId:now.profileId}:{}),...(look?{appearance:look}:{})};
    }};
}
// 장면을 차례로 읽는 동안의 상태. open(raw) → wear(인물), 다 읽은 장면은 close(scene)
// existing: 이미 있는 장면을 고쳐 쓰는 요청이면 그 장면들(지금 옷이 기본), direction: 사람이 적은 지시, total: 이번에 읽을 장면 수
export function linkReader(config,{existing=[],direction='',total=1}={}){
    const library=config.library??[];
    const note=(scene,own)=>{const cast=castOf(scene).filter(ch=>nameOf(library,ch,own.known)),by=f=>Object.fromEntries(cast.map(ch=>[nameOf(library,ch,own.known),f(ch)]));return{id:crypto.randomUUID().slice(0,8),...own,...(config.plusLink?.pin?{pin:config.plusLink.pin}:{}),said:by(ch=>ch.prompt),wore:by(ch=>clean(ch.plusLook?.outfit))};}; /* said · wore · place: 나중에 사람이 고쳤는지 알아보려고 */
    if(existing.length){
        // 이어 그리기로 그린 그림만 앞 옷을 지키며 읽습니다. 꺼져 있거나 기록이 없는 그림(1.6.3 등)의 형식을 바꿀 때는 AI가 적은 차림을 그대로 씁니다.
        // (AI에게 지금 그림의 글을 보내므로 손으로 고친 옷도 AI가 압니다. 글에서 옷을 어림해 되살리면 소품 · 외형 태그까지 옷이 되었습니다, 73차)
        const kept=scene=>!!config.plusLink&&(!!scene?.plusLink||!config.plusFocus),own=existing.filter(kept),directed=!!clean(direction)||!!config.plusFocus?.direction;let n=0;
        const reader=own.length?sceneReader({library,link:{own:config.plusLink.own,player:config.plusLink.player},existing:own.map(scene=>({...ownLook(stateOf(scene,library),scene,library),steps:stepsOf(scene,library)})),directed,mark:markPanels,stateOf}):null;
        return{open(raw){const scene=existing[n++];return kept(scene)?reader.open(raw):asWritten(raw,scene,library,directed);}};
    }
    if(config.plusLink&&!config.plusFocus)return sceneReader({library,link:config.plusLink,total,stateOf,mark:markPanels,note});
    // 이어 그리기를 껐을 때: AI가 적은 차림 그대로. 본문에서 옷을 짚어 고치지 않습니다(자리를 모르는 장에서 맞게 적은 옷까지 바꿨습니다, 73차).
    return{open:raw=>asWritten(raw,null,library,false)};
}
