// 씬북+ · 답변 전체를 웹툰 · 만화 한 편으로 (60차): AI 지시, 콘티 검사, 장 · 칸 옮기기, 그림 순서. 화면은 episode-ui.mjs.
// config.plusEpisode={count, from, to}: count 0 = AI 자동(최대 6장), from~to = 이번에 나눌 원문 문단.
// (injection · prompts에서도 불러 쓰므로 화면 쪽은 import하지 않습니다.)
import { plusPageShape } from './page-shape.mjs';
import { splitTalk, joinTalk } from './dialogue.mjs';
import { plusNearest } from './paragraphs.mjs';
import { settingOf } from './scene-link.mjs';
import { refitCount, castOfPanels } from './count-tags.mjs';
import { sourceKey } from '../../plugin/core.mjs';

export const EPISODE_MAX=6,PANELS_MIN=2,PANELS_MAX=4;
const s=n=>n===1?'':'s',clean=value=>typeof value==='string'?value.replace(/\s+/g,' ').trim():'';

// ---- AI에게 보내는 규칙 ----
// 원래 지시의 '골라라 · 줄여라'를 뺍니다. 직접 고친 지시문에 없는 문장은 그대로 지나갑니다.
export function episodeTemplate(template,config){
    if(!config.plusEpisode)return template;
    return[[/Choose 1 to (?:\{\{maxScenes\}\}|\d+) distinct moments from TARGET/,'Turn the whole requested range of TARGET into pages'],['- Pick a concrete turning point, exchange, movement or reaction from the reply.','- Make each panel one concrete exchange, movement or reaction from the reply.'],[' choose another coherent moment instead of deleting the essential partner',' split the moment over two panels instead of deleting the essential partner'],[' Choose fewer scenes when the remaining candidates repeat the same visual information.',''],[' Shorten optional descriptions or choose fewer scenes if needed',' Shorten optional descriptions if needed']]
        .reduce((text,[from,to])=>text.replace(from,()=>to),template);
}
export function episodeRule(config){
    const e=config.plusEpisode;if(!e)return'';
    const range=`TARGET blocks ${e.from} to ${e.to}`,pages=e.count?`Pages: write exactly ${e.count} scene${s(e.count)}. The user chose this number: fit the whole range into ${e.count} page${s(e.count)}, from its first event to its last, however long or short it is.`
        :`Pages: as many scenes as the range needs, 1 to ${EPISODE_MAX}, usually one page for three to six short paragraphs. Never leave the ending out to stay within the limit; put more blocks into each page instead.`;
    return `WHOLE REPLY MODE: turn ${range} into one continuous comic episode that a reader can follow without the text. Every scene is one page of panels as described in PAGE MODE. This replaces every other statement about choosing moments, leaving paragraphs out, how many scenes to write, or paragraph numbers and quotes not being needed.
${pages}
Cover everything: every block from ${e.from} to ${e.to} belongs to at least one panel, in story order, ending with the last event. Repeated description may share a panel. ${config.speechBubbles?'Show talk through the speaker with the line in a bubble and the listener\'s reaction':'Show talk through the speaker and the listener\'s reaction'}, and thought through expression, hands or what the person looks at. Never draw an instant twice, never invent events, and do not draw blocks outside the range.
Start a new page where the place or time changes, or where a turn is worth waiting for. Keep clothes, hair, props, light and place the same from page to page unless the story changes them.
Add to every panel: "blocks" (array of the TARGET block numbers it shows), "quote" (an exact phrase of 3 to 12 words copied from one of those blocks) and "beat" (what the panel shows, in 2 to 6 Korean words, for the storyboard list). Add "from" and "to" (first and last block of the page) to every scene.
Check before answering: the blocks of all panels together contain every number from ${e.from} to ${e.to}.`;
}

// ---- AI가 쓴 콘티 읽기 ----
const numbers=value=>(Array.isArray(value)?value:typeof value==='string'?value.split(/[,\s]+/):[value]).flatMap(x=>{const range=String(x??'').match(/^(\d+)\s*[-~–]\s*(\d+)$/);if(range){const [a,b]=[+range[1],+range[2]];return b>=a&&b-a<200?Array.from({length:b-a+1},(_,i)=>a+i):[];}const n=Number(x);return x!==null&&x!==''&&Number.isInteger(n)?[n]:[];});
const loose=value=>clean(value).normalize('NFC').toLowerCase().replace(/[\s"'“”‘’「」『』*_~`.,!?…:;()\-—–]+/g,'');
// 칸마다 원문 문단 번호 · 근거 · 짧은 설명. readPage가 남기는 칸과 같은 칸만(순서도 같음) 셉니다.
export function readSpan(raw,blocks){
    const shaped=plusPageShape(raw),all=(Array.isArray(shaped?.panels)?shaped.panels:[]).map(p=>typeof p==='string'?{text:p}:p).filter(p=>p&&typeof p.text==='string'&&p.text.trim()),known=new Set(blocks.map(b=>b.index));
    const panels=all.slice(0,6).map(panel=>{
        const quote=clean(panel.quote??panel.evidence).slice(0,200),key=loose(quote);
        let list=[...new Set(numbers(panel.blocks??panel.block??panel.paragraphs??[]))].filter(n=>known.has(n)).sort((a,b)=>a-b);
        const held=key.length>1?blocks.filter(b=>loose(b.content).includes(key)):[];
        if(!list.length&&held.length===1)list=[held[0].index];
        return{blocks:list,quote,sure:!!key&&held.some(b=>list.includes(b.index)),beat:clean(panel.beat).slice(0,40)};
    });
    const part=(list,[a,b])=>{const id=crypto.randomUUID().slice(0,8);list.forEach((p,i)=>{p.blocks=[];p.range=[a,b];p.part={id,at:i,of:list.length};});};
    // 모든 칸에 똑같은 문단 여러 개를 적었으면 어느 칸이 어느 문단인지 모르는 것과 같습니다(칸을 지워도 '다 들어감'으로 세지 않게, 65차).
    if(panels.length>1&&all.length<=6&&panels[0].blocks.length>1&&panels.every(p=>String(p.blocks)===String(panels[0].blocks))){const list=panels[0].blocks;if(list.at(-1)-list[0]===list.length-1)part(panels,[list[0],list.at(-1)]);}
    // 몇 칸만 번호를 적었으면, 장의 범위에서 남는 문단은 번호 없는 칸에 있는 것으로 봅니다(없다고 단정하지 않음, 65차).
    const rest=panels.filter(p=>!p.blocks.length&&!p.range);
    if(rest.length&&rest.length<panels.length&&panels.some(p=>p.blocks.length)){
        const from=Number(raw?.from),to=Number(raw?.to),own=new Set(panels.flatMap(p=>p.blocks)),left=known.has(from)&&known.has(to)?blocks.map(b=>b.index).filter(n=>n>=from&&n<=to&&!own.has(n)):[];
        if(left.length){part(rest,[left[0],left.at(-1)]);const held=blocks.map(b=>b.index).filter(n=>n>left[0]&&n<left.at(-1)&&own.has(n));if(held.length)for(const p of rest)p.fresh=[...held];} /* 사이에 낀 번호는 번호를 적은 칸의 것 → 그 칸을 지우면 빠진 문단으로 */
    }
    // 칸마다 번호를 안 적었으면 장의 범위라도 씁니다. 어느 칸이 어느 문단인지는 모르므로, 칸마다 '이 범위의 칸 몇 개 중 하나'라고만 적어 둡니다(64차).
    // 그 칸이 콘티에 모두 남아 있는 동안만 범위 전체가 들어간 것으로 셉니다.
    if(panels.length&&panels.every(p=>!p.blocks.length&&!p.range)){
        const from=Number(raw?.from),to=Number(raw?.to);
        if(known.has(from)&&known.has(to)&&to>=from){
            const list=blocks.map(b=>b.index).filter(n=>n>=from&&n<=to),id=crypto.randomUUID().slice(0,8);
            if(from===to||all.length===1)for(const p of panels)p.blocks=[...list];else panels.forEach((p,i)=>{p.range=[from,to];p.part={id,at:i,of:all.length};});
        }
    }
    return{panels,...(all.length>6?{cut:all.length-6}:{})};
}
const through=([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i),ends=list=>list.length?[Math.min(...list),Math.max(...list)]:null;
const partsOf=pages=>{const map=new Map();for(const page of pages)for(const p of page.plusSpan?.panels??[])if(p.range){const key=p.part?.id??p,own=map.get(key)??{range:p.range,fresh:p.fresh??[],of:p.part?.of??Infinity/* 예전 기록은 확인할 수 없음 */,panels:[]};own.panels.push(p);map.set(key,own);}return[...map.values()];};
export function spanOf(page){return ends((page.plusSpan?.panels??[]).flatMap(p=>[...p.blocks,...(p.range??[])]));}
// 순서와 그림 자리에 쓰는 어림 번호: 범위를 칸 수로 고르게 나눈 자리
const nearOf=page=>ends((page.plusSpan?.panels??[]).flatMap(p=>{if(!p.range||!p.part)return[...p.blocks,...(p.range??[])];const [a,b]=p.range,size=b-a+1,{at,of}=p.part,low=a+Math.floor(at*size/of);return[...p.blocks,low,Math.max(low,a+Math.ceil((at+1)*size/of)-1)];}));
export const placeOf=page=>nearOf(page)?.[1]??null;
// page를 주면, 그 범위의 칸이 다른 장에도 있거나 지워졌을 때 '중 일부'를 붙입니다.
export const spanText=(span,page=null)=>spanName(span)+(page&&partsOf([page]).some(x=>x.of!==Infinity&&x.panels.length<x.of)?' 중 일부':'');
export const panelSpan=info=>info?.blocks.length?runs(info.blocks).map(x=>spanName(x)).join(', '):info?.range?`${spanName(info.range)} 중 일부`:'문단 모름';
const spanName=span=>!span?'문단 모름':span[0]===span[1]?`${span[0]}문단`:`${span[0]}~${span[1]}문단`;
export const beatsOf=page=>page.page.panels.map((panel,i)=>page.plusSpan?.panels[i]?.beat||clean(panel.text).slice(0,24)).join(' → ');

// ---- 검사 ----
// 번호가 다 있다고 뜻까지 담겼다는 말은 아니므로, 화면에서 원문과 나란히 보게 합니다.
export function checkEpisode(plan,blocks,limit=6){
    const parts=partsOf(plan.pages),inside=x=>through(x.range).filter(n=>!x.fresh.includes(n)),seen=new Set([...plan.pages.flatMap(page=>(page.plusSpan?.panels??[]).flatMap(p=>p.blocks)),...parts.filter(x=>x.panels.length>=x.of).flatMap(inside)]);
    const doubt=new Set(parts.filter(x=>x.panels.length<x.of).flatMap(inside)),unsure=blocks.map(b=>b.index).filter(n=>!seen.has(n)&&doubt.has(n)),missing=blocks.map(b=>b.index).filter(n=>!seen.has(n)&&!doubt.has(n)),notes=[];
    let last=0;plan.pages.forEach((page,i)=>{
        const span=nearOf(page),panels=page.page.panels.length;
        if(span){if(span[0]<last)notes.push(`${i+1}장이 앞 장보다 이른 문단(${span[0]}문단)부터 시작합니다.`);last=Math.max(last,span[1]);}
        else notes.push(`${i+1}장이 어느 문단인지 AI가 적지 않았습니다.`);
        if(page.plusSpan?.cut)notes.push(`${i+1}장의 칸이 너무 많아 뒤의 ${page.plusSpan.cut}칸은 빠졌습니다.`);
        if(plan.panelCount&&panels!==plan.panelCount)notes.push(`${i+1}장이 ${panels}칸입니다(고른 칸 수 ${plan.panelCount}칸).`);
        else if(panels<PANELS_MIN||panels>PANELS_MAX)notes.push(`${i+1}장이 ${panels}칸입니다(권장 ${PANELS_MIN}~${PANELS_MAX}칸).`);
        const people=page.page.panels.reduce((sum,p)=>sum+(p.characters?.length??0),0);if(people>limit)notes.push(`${i+1}장은 칸마다 나오는 인물이 모두 ${people}번이라, 인물 자리를 정하지 않고 칸 설명으로만 그립니다.`);
    });
    return{missing,unsure,notes,total:blocks.length,covered:blocks.length-missing.length-unsure.length,panels:plan.pages.reduce((n,p)=>n+p.page.panels.length,0),short:plan.count&&plan.pages.length!==plan.count?plan.count-plan.pages.length:0};
}
// 원문과 견줘 보고 확인했을 때: 지금 남은 칸을 그 범위의 전부로 봅니다. 또 지우면 다시 확인이 필요합니다.
export function settleSpans(plan){
    // 예전 콘티는 첫 칸에만 범위가 있습니다 → 그 장의 번호 없는 칸에 나눠 적습니다.
    for(const page of plan.pages){const list=page.plusSpan?.panels??[],old=list.find(p=>p.range&&!p.part);if(!old)continue;const [a,b]=old.range,own=list.filter(p=>p===old||!p.range&&p.blocks.every(n=>n>=a&&n<=b)),id=crypto.randomUUID().slice(0,8);own.forEach((p,i)=>{p.blocks=[];p.range=[a,b];p.part={id,at:i,of:own.length};});}
    for(const own of partsOf(plan.pages))if(own.panels.length<own.of){const id=crypto.randomUUID().slice(0,8);own.panels.forEach((p,i)=>{p.part={id,at:i,of:own.panels.length};});}
}
// 이어진 번호끼리 [처음, 끝]
export function runs(list){const out=[];for(const n of list)if(out.length&&n===out.at(-1)[1]+1)out.at(-1)[1]=n;else out.push([n,n]);return out;}

// ---- 장 · 칸 고치기 ----
export const episodeScene=(page,span)=>({...page,plusSpan:span});
const spans=page=>{const list=page.plusSpan?.panels??[];return page.page.panels.map((_,i)=>list[i]??{blocks:[],quote:'',sure:false,beat:''});};
// cast: 칸을 바꾸기 전 이 장의 인물. 공통 칸의 인원수(2girls, 3boys)를 남은 인물에 맞춥니다(67차).
function set(page,panels,list,cast=castOfPanels(page.page.panels)){page.prompt=refitCount(page.prompt,cast,castOfPanels(panels));page.page.panels=panels;page.plusSpan={panels:list};delete page.page.grid;page.page.layout='';}
// 다른 배경의 장으로 옮긴 칸은 원래 배경을 칸 글에 적어 둡니다(되돌아오면 뺌).
// plusHome: 칸 글 앞에 이미 적어 둔 배경. 두 번 옮겨도 배경이 겹치지 않습니다.
function carry(panel,from,to){
    const home=settingOf(to.prompt),was=settingOf(from.prompt);if(home.toLowerCase()===was.toLowerCase())return panel;
    const {plusHome,...rest}=panel,text=String(panel.text??''),held=plusHome&&text.startsWith(`${plusHome}, `)?plusHome:'',own=held||was,line=held?text.slice(held.length+2):text;
    if(!own||own.toLowerCase()===home.toLowerCase())return{...rest,text:line};
    return{...rest,text:`${own}, ${line}`.slice(0,1500),plusHome:own};
}
// 첫 칸을 앞 장으로(-1), 마지막 칸을 뒤 장으로(+1)
export const canMove=(plan,at,delta)=>{const to=plan.pages[at+delta];return!!to&&plan.pages[at].page.panels.length>PANELS_MIN&&to.page.panels.length<PANELS_MAX;};
export function movePanel(plan,at,delta){
    if(!canMove(plan,at,delta))return false;const a=plan.pages[at],b=plan.pages[at+delta],la=spans(a),lb=spans(b),pa=[...a.page.panels],pb=[...b.page.panels];
    if(delta<0){pb.push(carry(pa.shift(),a,b));lb.push(la.shift());}else{pb.unshift(carry(pa.pop(),a,b));lb.unshift(la.pop());}
    set(a,pa,la);set(b,pb,lb);return true;
}
export function dropPanel(page,i){if(page.page.panels.length<=1)return false;const list=spans(page),panels=[...page.page.panels];panels.splice(i,1);list.splice(i,1);set(page,panels,list);return true;}
// 한 칸에서 인물 하나 빼기: 그 칸과 공통 칸의 인원수도 맞춥니다.
export function dropPerson(page,i,k){
    const panel=page.page.panels[i],cast=castOfPanels(page.page.panels),was=[...panel.characters];panel.characters.splice(k,1);
    panel.text=refitCount(panel.text,was,panel.characters);page.prompt=refitCount(page.prompt,cast,castOfPanels(page.page.panels));
}
export const canSplit=page=>page.page.panels.length>=PANELS_MIN*2;
export function splitPage(plan,at){
    const page=plan.pages[at];if(!canSplit(page))return false;
    const list=spans(page),panels=page.page.panels,half=Math.ceil(panels.length/2),next=structuredClone(page);set(next,structuredClone(panels.slice(half)),structuredClone(list.slice(half)));next.plusEp={...page.plusEp,no:newNo(plan,at)};
    set(page,panels.slice(0,half),list.slice(0,half));plan.pages.splice(at+1,0,next);return true;
}
export const canJoin=(plan,at)=>at>0&&plan.pages[at].page.panels.length+plan.pages[at-1].page.panels.length<=PANELS_MAX;
export function joinPage(plan,at){
    if(!canJoin(plan,at))return false;const a=plan.pages[at-1],b=plan.pages[at];
    plan.used=usedNos(plan);a.negative=[...new Set([...tagList(a.negative),...tagList(b.negative)])].join(', ');
    if(a.plusLink&&b.plusLink)a.plusLink={...b.plusLink,from:[...(a.plusLink.from??[]),...(a.plusLink.raw&&a.plusLink.id!==b.plusLink.id?[{id:a.plusLink.id,raw:a.plusLink.raw}]:[]),...(b.plusLink.from??[])]/* 처음 쓴 두 장의 구성(link-rebase) */,label:a.plusLink.label,place:a.plusLink.place,known:[...new Set([...(a.plusLink.known??[]),...(b.plusLink.known??[])])],said:{...a.plusLink.said,...b.plusLink.said},wore:{...a.plusLink.wore,...b.plusLink.wore}}; /* 합친 장의 끝은 뒤 장의 끝 */
    set(a,[...a.page.panels,...b.page.panels.map(panel=>carry(panel,b,a))],[...spans(a),...spans(b)]);plan.pages.splice(at,1);return true;
}
// 장 번호: 그린 그림과 짝을 잃지 않게 바꾸지 않고, 사이에 넣을 때는 두 번호의 가운데를 씁니다. 한 번 쓴 번호는 다시 쓰지 않습니다.
const usedNos=plan=>[...new Set([...(plan.used??[]),...plan.pages.map(page=>page.plusEp?.no).filter(Number.isFinite)])];
export function newNo(plan,after){
    const used=usedNos(plan),b=plan.pages[after+1]?.plusEp?.no;let no=b===undefined?Math.floor(Math.max(0,...used))+1:((plan.pages[after]?.plusEp?.no??0)+b)/2;
    while(used.includes(no))no=(no+b)/2;
    plan.used=[...used,no];return no;
}
// n문단부터 그린 장을 넣을 때 바로 앞 장
export const pageBefore=(plan,n)=>plan.pages.findLast(x=>(nearOf(x)?.[0]??0)<=n);
export function insertPages(plan,pages){
    for(const page of pages){
        const from=nearOf(page)?.[0]??Infinity;let at=plan.pages.findLastIndex(x=>(nearOf(x)?.[0]??0)<=from);
        page.plusEp={id:plan.id,no:newNo(plan,at)};plan.pages.splice(at+1,0,page);
    }
}
// 대사: "…, speech bubble, Text: 대사"
export const splitLine=splitTalk;
export const joinLine=joinTalk;
// 태그를 바꿨을 때 뒤에 같은 태그가 남은 곳
const tagList=text=>String(text??'').split(',').map(x=>x.trim()).filter(Boolean);
export function tagChange(before,after){const a=tagList(before),b=tagList(after),low=list=>new Set(list.map(x=>x.toLowerCase())),sa=low(a),sb=low(b),gone=a.filter(x=>!sb.has(x.toLowerCase())),come=b.filter(x=>!sa.has(x.toLowerCase()));return gone.length&&come.length?{gone,come}:null;}
export const hasTags=(text,change)=>{const have=new Set(tagList(text).map(x=>x.toLowerCase()));return change.gone.every(x=>have.has(x.toLowerCase()));};
export function swapTags(text,change){const gone=new Set(change.gone.map(x=>x.toLowerCase()));let put=false;return tagList(text).flatMap(x=>{if(!gone.has(x.toLowerCase()))return[x];if(put)return[];put=true;return change.come;}).join(', ');}

// 답변을 고쳐 문단 번호가 밀렸을 때 콘티의 번호도 옮깁니다. 지워진 문단은 뺍니다.
export function moveEpisode(plan,before,after){
    if(!plan?.pages?.length)return;
    // 글이 그대로인 문단끼리 순서를 지켜 먼저 짝짓고(같은 글이 여러 번 있어도 안 헷갈림), 남은 문단만 비슷한 글로 찾습니다.
    const text=b=>String(b.content??'').trim(),long=Array.from({length:before.length+1},()=>new Uint16Array(after.length+1)),to=new Map(before.map(b=>[b.index,null])),taken=new Set(),pair=(b,n)=>{to.set(b.index,n);taken.add(n);};
    for(let i=before.length-1;i>=0;i--)for(let k=after.length-1;k>=0;k--)long[i][k]=text(before[i])===text(after[k])?long[i+1][k+1]+1:Math.max(long[i+1][k],long[i][k+1]);
    for(let i=0,k=0;i<before.length&&k<after.length;)if(text(before[i])===text(after[k]))pair(before[i++],after[k++].index);else if(long[i+1][k]>=long[i][k+1])i++;else k++;
    for(const b of before)if(to.get(b.index)===null){const n=plusNearest(after.filter(x=>!taken.has(x.index)),{index:b.index,quote:b.content},before)?.index??(before.length===after.length&&!taken.has(b.index)?b.index:null);if(n!==null)pair(b,n);}
    for(const b of before)if(to.get(b.index)===null){const n=to.get(b.index-1)??(b.index===before[0].index?after[0]?.index-1:null);if(Number.isInteger(n)&&after.some(x=>x.index===n+1)&&![...to.values()].includes(n+1))to.set(b.index,n+1);}
    // 범위는 이어진 번호 묶음으로. 같은 글('……')이 먼 곳에 또 있어 혼자 멀리 간 번호는 뺍니다. 사이에 새로 생긴 문단(fresh)은 들어간 것으로 세지 않습니다.
    const used=new Set(to.values()),free=(a,b)=>{for(let n=a+1;n<b;n++)if(used.has(n))return false;return true;},rangeOf=list=>{const groups=[];for(const n of [...new Set(list)].sort((a,b)=>a-b))if(groups.length&&free(groups.at(-1).at(-1),n))groups.at(-1).push(n);else groups.push([n]);return ends(groups.reduce((a,b)=>b.length>a.length?b:a,[]));};
    for(const page of plan.pages)for(const panel of page.plusSpan?.panels??[]){
        panel.blocks=[...new Set((panel.blocks??[]).map(n=>to.get(n)).filter(Number.isInteger))].sort((a,b)=>a-b);
        if(panel.range){const move=list=>list.map(n=>to.get(n)).filter(Number.isInteger),range=rangeOf(move(through(panel.range)));if(range){const fresh=[...new Set([...move(panel.fresh??[]),...through(range).filter(n=>!used.has(n))])];panel.range=range;if(fresh.length)panel.fresh=fresh;else delete panel.fresh;}else{delete panel.range;delete panel.part;delete panel.fresh;}}
    }
    if(before.map(b=>b.content).join('\n\n')!==after.map(b=>b.content).join('\n\n'))plan.textChanged=true;
}

// ---- 그림 자리와 순서 ----
// 장의 그릴 내용. 그린 뒤 콘티를 고쳤는지 알아봅니다.
export const pageSig=(plan,page)=>sourceKey(JSON.stringify([plan.format,!!plan.bubbles,page.prompt??'',page.negative??'',page.page.grid??'',page.page.panels.map(p=>[p.text,p.height??'',(p.characters??[]).map(c=>[c.prompt,c.negative??'',c.x,c.y])])]));
export function changedSince(plan,page,slot){const at=slot.versions.slice(0,(slot.selected??0)+1).findLast(v=>v.episode?.sig);return!!at&&at.episode.sig!==pageSig(plan,page);}
export const slotOfPage=(view,plan,page)=>(view?.slots??[]).find(x=>x.episode?.id===plan.id&&x.episode.no===page.plusEp?.no&&!x.deleted&&x.versions?.length)??null;
// 새 그림 칸에 붙는 표시. 답변 아래 세로 웹툰은 이음매 없이 이어 보입니다.
export const episodeSlot=(job,placement)=>job.episode?{episode:{id:job.episode.id,no:job.episode.no,...(job.pageScene?.pageFormat==='webtoon'&&placement==='end'?{strip:true}:{})},placement,...(job.pageScene?.pageFormat?{plusFormat:job.pageScene.pageFormat}:{})/* 재생성해도 만화 · 웹툰 그대로 */}:{};
// 늦게 완성된 장도 같은 편 안에서는 번호 순서로
export function orderEpisode(slots,slot){
    if(!slot.episode)return;const at=slots.indexOf(slot);if(at<0)return;
    const same=x=>x!==slot&&x.episode?.id===slot.episode.id;if(!slots.some(same))return;
    slots.splice(at,1);const next=slots.findIndex(x=>same(x)&&x.episode.no>slot.episode.no);
    slots.splice(next<0?slots.findLastIndex(same)+1:next,0,slot); /* 다른 그림의 자리는 그대로 */
}
export function markFigure(figure,episode,anchor){if(episode){figure.dataset.ep=episode.id;figure.dataset.epNo=String(episode.no);figure.dataset.epAt=String(anchor?.index??0);}return figure;}
// 그리는 중 · 실패한 장도 화면에서 제 순서에
export function sortFigures(nodes){
    const groups=new Map();for(const figure of nodes)if(figure.dataset?.ep){const key=`${figure.dataset.ep}|${figure.dataset.epAt}`;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(figure);}
    for(const list of groups.values()){
        const sorted=[...list].sort((a,b)=>a.dataset.epNo-b.dataset.epNo);if(list.length<2||sorted.every((x,i)=>x===list[i]))continue;
        const first=list.reduce((a,b)=>a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_PRECEDING?b:a);if(sorted[0]!==first)first.before(sorted[0]);
        sorted.reduce((a,b)=>{a.after(b);return b;});
    }
}
