// 씬북+ · 만화 · 웹툰인데 AI가 칸을 제대로 안 썼을 때 (65차)
// 받은 답 안에 재료가 있으면 그걸로 칸을 되살립니다. AI에 다시 묻지 않고, 없는 장면을 지어내지 않습니다.
// - 다른 모양으로 적은 칸: panel_1 · panel1 …, 글 안의 'Panel 1: …', pages 여러 장
// - 삽화처럼 따로 적은 장면 여럿: 이야기 순서대로 칸으로 묶음
// - 1칸짜리만 줄줄이 온 것: 이웃끼리 묶어 2~4칸으로(사용자가 장수를 정했으면 그 장수는 지킴)
// - 한 장에 7칸 이상 온 것: 여러 장으로 나눔
// 장수 한도 안에서 묶으므로, 모자라면 한 장에 6칸까지 담습니다. 그래도 남는 칸은 빠졌다고 알립니다(조용히 버리지 않음).
// 되살릴 수 없으면 그대로 돌려주고, 부르는 쪽이 그리지 않고 알립니다(뜻하지 않은 삽화에 안라스를 쓰지 않음).
import { settingTags, placesOf, groupOf } from './place-words.mjs';
import { readLink, UNCHANGED } from './scene-state.mjs';
import { plusPageShape } from './page-shape.mjs';
import { splitTags } from '../prompt-order.mjs';
import { pageFormat } from '../comic.mjs';
import { exactCount } from './scene-count.mjs';

const MOST=6; /* readPage가 한 장에서 읽는 칸 수 */
const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value),clean=value=>typeof value==='string'?value.trim():'',low=value=>clean(value).toLowerCase(),castOf=raw=>Array.isArray(raw.characters)?raw.characters:[];
const panelsOf=raw=>{const list=plusPageShape(raw)?.panels;return(Array.isArray(list)?list:[]).filter(p=>typeof p==='string'?p.trim():clean(p?.text)).map(p=>typeof p==='string'?{text:p,characters:[]}:p);};
// panel1 · panel_2 · "Panel 1" 열쇠, frames · cuts 목록
function keyed(raw){
    const own=Object.keys(raw).map(k=>[k,Number(k.match(/^panel[\s_-]*(\d+)$/i)?.[1]??NaN)]).filter(([k,n])=>Number.isFinite(n)&&(object(raw[k])||clean(raw[k]))).sort((a,b)=>a[1]-b[1]);
    if(!own.length){const list=[raw.frames,raw.cuts].find(x=>Array.isArray(x)&&x.length);return list?{...raw,panels:list}:raw;}
    const rest={...raw};for(const [k]of own)delete rest[k];return{...rest,panels:own.map(([k])=>raw[k])};
}
// 'Panel 1: … Panel 2: …', '[Panel 1] …', 'First panel, …', 'Top panel: …', '1컷: …', '1コマ目：…'처럼 한 글에 적은 칸
const MARK=/(^|[\s.,;。、，[(*【])[[(*【]{0,3}(?:panel\s?#?\s?(\d{1,2})|(first|second|third|fourth|fifth|sixth)\s+panel|(\d{1,2})\s?(?:번째\s?)?[칸컷]|[칸컷]\s?(\d{1,2})|(\d{1,2})\s?コマ目?|(?:(?:wide|tall)\s+)?((?:top|upper|middle|center|centre|bottom|lower)(?:\s+(?:left|right))?|left|right)\s+panel)(?![\d'’])\s*(\([^)]{0,40}\))?\s*([\])】*]{0,3})\s*([:：.,\-–—]?)[\])】*]{0,3}\s*/gi;
const ORDER=['first','second','third','fourth','fifth','sixth'],SPOTS=['top','upper','left','middle','center','centre','bottom','lower','right'];
function marksIn(text){
    const all=[...text.matchAll(MARK)].map(m=>({at:m.index,end:m.index+m[0].length,no:m[3]?ORDER.indexOf(low(m[3]))+1:Number(m[2]??m[4]??m[5]??m[6]??0),spot:low(m[7]),sep:m[10],shut:m[9],start:!/\s/.test(m[1])||/[.,;。、，\n\])】]\s*$/.test(text.slice(Math.max(0,m.index-4),m.index+1)),english:!!m[2]}));
    // 자리 이름은 쌍점이 있을 때만, 구분 기호가 없는 'Panel 1 …'은 문장이 시작하는 자리에서만 칸으로 봅니다.
    const spots=all.filter(m=>m.spot&&/[:：\-–—]/.test(m.sep)),marks=all.filter(m=>m.no&&(m.sep&&(m.sep!==','||m.start)||m.shut||m.english&&m.start));
    const turn=m=>SPOTS.indexOf(m.spot.split(/\s+/)[0])+(/ right$/.test(m.spot)?.5:0);
    if(marks.length>1&&marks.every((m,i)=>m.no===i+1))return marks;
    return spots.length>1&&spots.every((m,i)=>!i||turn(m)>turn(spots[i-1]))?spots:[];
}
function written(raw){
    for(const key of ['panels','prompt','layout','camera']){
        const text=clean(raw[key]),marks=marksIn(text);if(marks.length<2)continue;
        const panels=marks.map((m,i)=>({text:text.slice(m.end,marks[i+1]?.at??text.length).replace(/^[\s,.;]+|[\s,.;[(*【]+$/g,'')}));if(!panels.every(p=>p.text))continue;
        // 인물은 이름이 적힌 칸에. 어느 칸에도 이름이 없으면 모든 칸에(같은 사람이 칸마다 나옴)
        const cast=castOf(raw).filter(c=>object(c)||clean(c)),nameOf=c=>clean(typeof c==='string'?c:c.name),hit=c=>panels.filter(p=>nameOf(c)&&p.text.toLowerCase().includes(nameOf(c).toLowerCase()));
        for(const p of panels)p.characters=cast.filter(c=>!hit(c).length||hit(c).includes(p)).map(c=>typeof c==='string'?c:{...c});
        const shared=text.slice(0,marks[0].at).replace(/[\s,.;[(*【]+$/,'');return{...raw,...(key==='panels'?{}:{[key]:key==='prompt'?shared:''}),characters:[],panels};
    }
    return raw;
}

// ---- 장면 하나 → 칸 하나 ----
const COUNT=/^(?:\d+\+?\s*(?:girls?|boys?|others?)|multiple (?:girls|boys|others)|solo)$/i,RATING=/^(?:nsfw|explicit|sex)$/i,bare=tag=>low(tag).replace(/^-?\d*\.?\d+::|::$|[{}[\]]/g,'').trim(),
    worded=value=>` ${low(value).replace(/[^\p{L}\p{N}]+/gu,' ').trim()} `,says=(text,tag)=>worded(text).includes(worded(tag)); /* 낱말째로 견줌(rain ≠ training) */
const num=value=>Number(value)>0&&Number.isInteger(Number(value))?Number(value):0,through=(a,b)=>Array.from({length:Math.min(200,b-a+1)},(_,i)=>a+i);
// 장면 쪽에 적은 근거 · 문단 번호 · 대사도 칸으로
const carried=(raw,p={})=>({...(!p.quote&&!p.evidence&&raw.evidence?{quote:raw.evidence}:{}),...(p.blocks??p.block??p.paragraphs?{}:raw.blocks?{blocks:raw.blocks}:num(raw.from)&&num(raw.to)>=num(raw.from)?{blocks:through(num(raw.from),num(raw.to))}:num(raw.after)?{blocks:[num(raw.after)]}:{}),...Object.fromEntries(['dialogue','dialogues','lines','speech','bubbles'].filter(k=>raw[k]!==undefined&&p[k]===undefined).map(k=>[k,raw[k]]))});
// 배경 태그. 문장으로만 적었으면 그 안의 장소 이름
const place=raw=>{const tags=splitTags(clean(raw.prompt));return settingTags(clean(raw.prompt)).join(', ')||placesOf(tags.filter(t=>t.split(/\s+/).length>5).join(', '))[0]||'';};
const time=raw=>settingTags(clean(raw.prompt)).map(groupOf).find(x=>x?.[0]==='time')?.[1];
// 회상 · 다음 날 장면이 앞 장면과 한 장이 되면, 그 칸의 옷은 AI가 따로 적은 옷(다음 날은 없으면 등록된 옷)으로 둡니다.
function apartOutfits(group,library=[]){
    let mode='',own={};
    return group.map((raw,i)=>{
        const how=i?readLink(raw.link).how:'';if(how==='past'){mode='past';own={};}else if(how==='day'&&time(raw)!==time(group[i-1])){mode='day';own={};}else if(how==='back')mode='';
        const on=mode,worn=own;return c=>{
            if(!on||!object(c)||!clean(c.name))return c;const wrote=clean(c.outfit),entry=library.find(x=>x.name===c.name);
            if(wrote&&!UNCHANGED.test(wrote))worn[c.name]=wrote;const outfit=worn[c.name]||(on==='day'&&entry?clean(entry.profiles?.find(x=>x.id===entry.defaultProfileId)?.outfit)||clean(entry.outfit):'');return outfit?{...c,plusOwn:outfit,...(on==='day'?{plusDay:true}:{})}:c;
        };
    });
}
// 이웃한 장면들을 한 장으로. 공통 글에는 배경과 모두가 함께 쓴 태그만 두고, 나머지 태그는 그 칸에 적습니다.
function join(group,library){
    const [first]=group,last=group.at(-1),own=group.map(place),stay=group.findIndex((raw,i)=>i&&['move','past','back','day','new'].includes(readLink(raw.link).how)),home=own[0]||own.slice(1,Math.max(1,stay<0?own.length:stay)).map(x=>placesOf(x)[0]).find(Boolean)||''/* 첫 장면에 배경이 없으면 같은 자리인 뒤 장면의 장소만 */,lists=group.map(panelsOf),flats=lists.some(x=>!x.length),wear=apartOutfits(group,library);
    const tags=group.map(raw=>splitTags(clean(raw.prompt))),sets=tags.map(list=>new Set(list.map(bare))),common=tags[0].filter(t=>sets.every(s=>s.has(bare(t)))&&!COUNT.test(bare(t))&&(RATING.test(bare(t))||!flats&&!settingTags(t).length)),shared=new Set(common.map(bare));
    const panels=group.map((raw,i)=>{
        const p=lists[i][0]??{text:''},whole=!lists[i].length,rest=tags[i].filter(t=>whole||!settingTags(t).length&&!shared.has(bare(t))&&!says(p.text,t));
        const text=[...(whole||own[i]===home?[]:splitTags(own[i]).filter(t=>!says(p.text,t))),clean(raw.camera),...rest,p.text].filter(Boolean).join(', ');
        return{...p,...carried(raw,p),text,characters:(p.characters?.length?p.characters:castOf(raw)).map(wear[i])};
    });
    // 인원 태그: 배경이 전혀 없을 때만 씀(한 장면의 동작을 모든 칸의 공통 글로 쓰지 않게)
    const people=()=>['girl','boy','other'].map(k=>[k,Math.max(0,...tags.flat().map(t=>Number(bare(t).match(new RegExp(`^(\\d)\\s*${k}s?$`))?.[1]??0)))]).filter(([,n])=>n).map(([k,n])=>`${n}${k}${n>1?'s':''}`).join(', ');
    // 제외 글은 모으되, 다른 칸에 나오는 것 · 그 장면만의 인원 제한은 뺍니다.
    const refuse=group.map(raw=>splitTags(clean(raw.negative))),seen=panels.flatMap(p=>[p.text,...p.characters.map(c=>c?.action??c?.prompt)]).join(', '),negative=[...new Map(refuse.flat().filter(t=>refuse.every(list=>list.some(x=>low(x)===low(t)))||!says(seen,t)&&!/\b(?:\d*(?:girls?|boys?)|m[ae]n|wom[ae]n|people|persons?|solo)\b/i.test(t)).map(t=>[low(t),t])).values()].join(', ');
    const from=group.map(r=>num(r.from)).find(Boolean),to=group.map(r=>num(r.to)).filter(Boolean).at(-1),rest={...first};for(const k of ['layout','grid','page','pages','blocks','dialogue','dialogues','lines','speech','bubbles'])delete rest[k];
    return{...rest,...(last.evidence?{evidence:last.evidence}:{}),...(last.after!==undefined?{after:last.after}:{}),...(from?{from}:{}),...(to?{to}:{}),prompt:[...common,home].filter(Boolean).join(', ')||people()||'best quality',negative,camera:'',characters:[],panels};
}

// ---- 몇 칸씩 묶을지 ----
// 회상 · 다음 날 · 새 이야기 앞에서는 되도록 장을 나눕니다(옷과 배경이 섞이지 않게). 한 칸만 남으면 이웃과 묶습니다.
function stretches(run){
    const out=[];for(const raw of run){const {how}=readLink(raw.link);if(!out.length||['past','back','day','new'].includes(how))out.push({how,n:1});else out.at(-1).n++;}
    return out.reduce((list,x)=>{const a=list.at(-1);if(a&&(a.n<2||x.n<2&&!(x.how==='back'&&a.how==='past')))a.n+=x.n;else list.push({...x});return list;},[]).map(x=>x.n);
}
// parts: 나눌 묶음들의 칸 수. size: 정한 칸 수(0이면 2~4), least: 꼭 채울 장수, room: 쓸 수 있는 장수, thin: 한 장에 적어도 몇 칸
function share(parts,{size,least=0,room,thin=2}){
    if(parts.length>room)parts=[parts.reduce((a,b)=>a+b,0)];
    const pages=parts.map(n=>Math.ceil(n/(size||4))),sum=()=>pages.reduce((a,b)=>a+b,0),pick=(ok,sign)=>parts.map((n,i)=>i).filter(ok).sort((a,b)=>sign*(parts[b]/pages[b]-parts[a]/pages[a]))[0];
    while(sum()<least){const i=pick(i=>parts[i]>=thin*(pages[i]+1),1);if(i===undefined)break;pages[i]++;}
    while(sum()>room){const i=pick(i=>pages[i]>1,-1);if(i===undefined)break;pages[i]--;}
    return parts.flatMap((n,i)=>Array.from({length:pages[i]},(_,k)=>size&&pages[i]===Math.ceil(n/size)?Math.min(size,n-k*size):Math.floor(n/pages[i])+(k<n%pages[i]?1:0)));
}
// 장의 문단 범위를 칸 수대로 나눈 자리. 칸마다 번호가 있으면 범위는 필요 없습니다.
function spanPart(raw,panels,at,of){
    const from=num(raw.from),to=num(raw.to);if(!from||to<from)return{};if(panels.every(p=>p.blocks??p.block??p.paragraphs))return{from:undefined,to:undefined};
    const size=to-from+1,low_=from+Math.floor(at*size/of);return{from:low_,to:Math.max(low_,from+Math.ceil((at+panels.length)*size/of)-1)};
}
// 한 장을 여러 장으로: 배경은 함께 쓰고 칸만 나눕니다.
function part(raw,panels,plan){
    const {grid:_,layout:__,page:___,pages:____,...rest}=raw;let at=0;
    return plan.map((n,i)=>{const own=panels.slice(at,at+n),quote=i<plan.length-1?own.map(p=>clean(p.quote??p.evidence)).findLast(Boolean):'',made={...rest,...(i?{link:'same'}:{}),...(quote?{evidence:quote}:{}),...spanPart(raw,own,at,panels.length),panels:own};at+=n;return made;});
}
/**
 * AI가 쓴 장면 목록을 만화 · 웹툰으로 읽을 수 있게 다듬습니다. existing이 있으면(고쳐 쓰기) 장면 수는 바꾸지 않습니다.
 * onCut(글): 한도 때문에 빠지는 칸이 있을 때
 */
export function plusRescue(scenes,config,{existing=[],onCut=null}={}){
    if(pageFormat(config)==='single'||!Array.isArray(scenes))return scenes;
    const keep=!!existing.length||!!config.plusFocus,exact=config.plusEpisode?.count||exactCount(config)||0,most=exact||(config.plusEpisode?6:Math.max(1,config.maxScenes||1)),size=config.panelCount>=2?Math.min(4,config.panelCount):0;
    let list=scenes.flatMap(raw=>{
        if(!object(raw))return[raw];
        if(!keep&&Array.isArray(raw.pages)&&raw.pages.length>1&&raw.pages.every(p=>object(p)&&panelsOf(p).length)&&!panelsOf({...raw,pages:undefined}).length){
            const {pages,...rest}=raw,all=pages.map(panelsOf),of=all.flat().length;let at=0;return pages.map((p,i)=>{const made={...rest,...(i?{link:'same'}:{}),...spanPart(raw,all[i],at,of),...p};at+=all[i].length;return made;});
        }
        if(panelsOf(raw).length)return[raw];const own=keyed(raw);return[panelsOf(own).length?own:written(own)];
    });
    const count=raw=>object(raw)?panelsOf(raw).length:0,flat=raw=>object(raw)&&!count(raw)&&!!(clean(raw.prompt)||clean(raw.camera))&&castOf(raw).length+clean(raw.prompt).length>0;
    if(!keep){
        // 모두 한 순간짜리(삽화 모양 · 1칸)면 함께 묶고, 2칸 이상인 장이 하나라도 있으면 1칸은 AI가 골라 쓴 것으로 보고 삽화 모양만 이웃끼리 묶습니다.
        const usable=list.filter(raw=>count(raw)||flat(raw)),take=usable.every(raw=>count(raw)<2)?raw=>usable.includes(raw):flat,seq=[],runs=new Set();let run=null;
        for(const raw of list)if(take(raw)){if(!run)seq.push(run=[]);runs.add(run);run.push(raw);}else if(usable.includes(raw)){seq.push(raw);run=null;}else seq.splice(run?seq.length-1:seq.length,0,raw); /* 못 읽는 장면은 묶음을 끊지 않음 */
        const broken=seq.filter(x=>!runs.has(x)&&!usable.includes(x)).length;
        list=seq.flatMap(x=>{
            if(!runs.has(x))return[x];const group=x;if(group.length<2)return group; /* 하나뿐인 삽화 모양은 그대로 → 그리지 않고 알림 */
            const others=seq.length-1-(exact?broken:0);let at=0;
            return share(stretches(group),{size,least:exact-others,room:Math.max(1,most-others),thin:group.some(flat)?2:1}).map(n=>{const own=group.slice(at,at+n);at+=n;return n===1&&!flat(own[0])?own[0]:join(own,config.library);});
        });
        // 너무 긴 장(7칸부터), 정한 칸 수의 꼭 몇 배인 장은 여러 장으로
        let total=list.length;
        list=list.flatMap(raw=>{
            const n=count(raw);if(n<=MOST&&!(size&&n>size&&n%size===0))return[raw];
            const room=Math.max(1,most-total+1);if(n<=MOST&&n/size>room)return[raw];
            const plan=share([n],{size,least:exact-total+1,room});if(plan.length<2)return[raw];total+=plan.length-1;return part(raw,panelsOf(raw),plan);
        });
    }
    if(!config.plusEpisode)list.forEach((raw,i)=>{const n=count(raw);if(n>MOST)onCut?.(`장면 ${i+1}: 한 장에 ${MOST}칸까지라 뒤의 ${n-MOST}칸은 빠졌습니다.`);}); /* 콘티는 미리보기가 알림 */
    return list;
}
// 앞 장면과 한 장이 된 회상 · 다음 날 칸의 옷(apartOutfits). 이어 그리기가 앞 옷으로 바꾼 글을 그 칸에서만 되돌립니다. 회상 칸은 이어지는 옷 기록을 바꾸지 않고, 다음 날 칸(plusDay)은 scene-state가 기록까지 바꿉니다.
export function apartWear(page){
    for(const c of page?.panels?.flatMap(p=>p.characters??[])??[]){
        const {plusOwn:own}=c;if(!own)continue;delete c.plusOwn;const look=c.plusLook?.look??'',was=c.plusLook?.outfit??'',head=[look,was].filter(Boolean).join(', ');if(!c.plusLook||own===was||!c.prompt?.startsWith(head))continue;
        c.prompt=[look,own,c.prompt.slice(head.length).replace(/^[\s,]+/,'')].filter(Boolean).join(', ');c.outfit=c.plusLook.outfit=own;
    }
    return page;
}
export const NO_PANELS='만화 · 웹툰 칸이 없어 그리지 않았습니다(삽화로 바꿔 그리지 않음)';
// 새로 쓴 장면이 만화 · 웹툰 요청인데 칸이 없으면 쓰지 않습니다.
export function needPanels(page,config){if(!page&&pageFormat(config)!=='single'&&!config.plusFocus)throw new Error(NO_PANELS);}
