// 씬북+ · 장면을 차례로 읽으며 '지금 누가 무엇을 입고 어디에 있는지'를 이어 가는 부품 (65차).
// 삽화 · 자동 · 수동 · 웹툰 컷 · 답변 전체가 모두 이 하나를 씁니다. 기준 찾기와 AI 지시문은 scene-link.mjs.
// - 옷: 지금 본문 > 사람이 고친 옷 > 앞 장면의 옷 > 등록된 옷 > AI가 지은 옷. 본문에 근거가 없으면 앞 옷을 조용히 지킵니다.
// - 장소가 바뀌어도 옷은 이어지고, 다음 날이면 새로 정합니다. 회상 · 꿈은 따로 두었다가 현재로 오면 되돌립니다.
// - 사람마다 따로 기억합니다. 같은 사람인지 분명하지 않으면 잇지 않습니다.
import { illustrationBlocks, matchParagraph, cardKinds } from '../context.mjs';
import { splitTags } from '../prompt-order.mjs';
import { tagKind, headWord } from './outfit-words.mjs';
import { usableName, peopleOf, readEvents, readChange, decideOutfit, applyEvents, standing, unseenIn, narration, unknownTongue, confirmsChange, onlyAccessories, plainOutfit, wearsIt, packEvent, unpackEvent } from './outfit-proof.mjs';
import { mergePlace, settingTags, movedPlace, sharePlace, placesOf, clockOf, passed, heldIn, canHold, putDown } from './place-words.mjs';
import { plusPageShape } from './page-shape.mjs';
import { ofSomeone } from './dialogue.mjs';
import { bathScenes, bathOf, bathWear, washing, dressed, BATH_TOWEL } from './bath.mjs';

const clean=value=>typeof value==='string'?value.trim():'',low=value=>clean(value).toLowerCase().replace(/\s+/g,' ');
export const UNCHANGED=/^(?:same(?: as (?:before|usual|default|always))?|unchanged|default|usual|as before|as usual|기본|그대로|평소|원래)$/i;
const MAX_PLACE=600;
export const settingOf=prompt=>settingTags(clean(prompt)).join(', ').slice(0,MAX_PLACE);

// ---- 같은 사람 찾기 ----
const TITLE=/^(?:선배|후배|대리|과장|부장|차장|팀장|사장|회장|실장|선생|선생님|교수|교수님|공작|백작|후작|남작|왕|왕자|공주|여왕|황제|황녀|황자|경|씨|님|양|군|형|누나|언니|오빠|동생|아저씨|아줌마|할머니|할아버지|의사|간호사|기사|단장|대장|mr|mrs|ms|miss|lord|lady|sir|dr|prof|king|queen|prince|princess|captain|the|of|de|van|von)\.?$/i;
const words=value=>clean(value).toLowerCase().split(/[\s,.·:;()\[\]{}"'“”‘’!?~/|-]+/).filter(Boolean);
const HANGUL=/^[가-힣]+$/;
// 본문에서 그 사람을 부를 만한 이름들: 이서연 → 서연, Kael Vance → Kael
export function aliases(name){
    const whole=clean(name),parts=whole.split(/[\s()\[\]/|·,]+/).filter(x=>x.length>1&&!TITLE.test(x)),out=new Set([whole.replace(/\s*[([].*$/,''),...parts]);
    for(const x of [...out])if(HANGUL.test(x)&&x.length===3)out.add(x.slice(1));
    return[...out].filter(usableName);
}
const one=list=>list.length===1?list[0]:null;
// 적힌 이름이 아는 사람 가운데 누구인지. 둘 이상이 맞으면 묶지 않습니다.
function match(names,given){
    const wanted=words(given);if(!wanted.length)return null;
    const exact=names.filter(n=>low(n)===low(given));if(exact.length)return one(exact);if(ofSomeone(given))return null;
    const held=names.filter(n=>{const own=words(n).filter(w=>!TITLE.test(w));return own.length&&own.every(w=>wanted.includes(w));});if(held.length)return one(held);
    // 서연 ↔ 이서연, 서연이, 김민준 대리 ↔ 민준
    const near=(a,b)=>HANGUL.test(a)&&HANGUL.test(b)&&a.length>1&&b.length>1&&(a===b||a===`${b}이`||b===`${a}이`||a.length===b.length+1&&a.endsWith(b)&&b.length===2||b.length===a.length+1&&b.endsWith(a)&&a.length===2);
    const core=wanted.filter(w=>!TITLE.test(w));
    return one(names.filter(n=>{const own=words(n).filter(w=>!TITLE.test(w));return own.some(a=>core.some(b=>near(a,b)||a===b&&a.length>1));}));
}
export function personOf(library,known,ch){
    const name=clean(ch?.name),twins=name?library.filter(x=>x.name===name):[];
    if(twins.length>1){const own=twins.find(x=>x.id===ch.id);return own?{entry:own,key:own===twins[0]?name:`${name} #${twins.indexOf(own)+1}`}:null;}
    const entry=twins[0]??(name?null:library.find(x=>x.id&&x.id===ch?.id))??library.find(x=>x.id&&x.id===ch?.id&&match([x.name],name))??(()=>{const hit=match(library.map(x=>x.name).filter(Boolean),name);return hit?library.find(x=>x.name===hit):null;})()??(name?null:null);
    if(entry)return{entry,key:entry.name};
    if(!name)return null;
    return{entry:null,key:match(known,name)??name};
}
const ownOutfit=entry=>entry?clean(entry.profiles?.find(x=>x.id===entry.defaultProfileId)?.outfit)||clean(entry.outfit):'';
const profileOf=(entry,id)=>entry?.profiles?.find(x=>x.id===id||x.name===id)??null;
const kindOf=(entry,look,name)=>low(entry?.appearance||look).match(/(?:^|[\s,])1?(girl|boy|woman|man|female|male)(?:[\s,]|$)/)?.[1]?.replace(/^woman$|^female$/,'girl').replace(/^man$|^male$/,'boy')??cardKinds.of(name)??'';

// ---- 본문 모으기 ----
// link: {tale:[{text,name,user,from}], own:{text,name,user}, player} → 차례대로 {pos, text, events}
function readStory(link,library,known,looks){
    const keyOf=name=>personOf(library,known,{name})?.key??clean(name),player=library.find(x=>x.player)?.name??(link.player?keyOf(link.player):null),rows=[...(link.tale??[]),...(link.own?[{...link.own,own:true}]:[])];
    const list=new Map(library.filter(x=>x.name).map(x=>[x.name,{key:x.name,names:aliases(x.name),kind:kindOf(x,'',x.name)}]));
    for(const name of [...known,...rows.map(x=>keyOf(x.name)),player].filter(Boolean))if(!list.has(name))list.set(name,{key:name,names:aliases(name),kind:kindOf(null,looks[name],name)});
    const people=peopleOf([...list.values()]),all=rows.map(x=>x.text).join('\n'),unseen=new Set(people.filter(p=>(library.some(x=>x.name===p.key)||known.includes(p.key))&&unseenIn(all,[p])).map(p=>p.key)),ctx={people,me:null,you:null,carry:null,main:null,last:[],unseen:!!unseen.size,garment:null},out=[];out.unseen=unseen;out.people=people;
    for(const row of rows){
        const me=row.user?player:keyOf(row.name)||null;Object.assign(ctx,{me,you:row.user?undefined:player,garment:null,alien:null,off:null,recall:false});
        for(const block of illustrationBlocks(row.text)){if(row.from!==undefined&&block.index<=row.from)continue;ctx.carry=row.user?me:null;const proofs=[];out.push({pos:row.own?block.index:0,text:block.content,events:readEvents(block.content,{ctx,proofs}),proofs});}
    }
    return out;
}

// ---- AI가 적은 link ----
const LINKS=[['same',/^(?:same|continue[sd]?|unchanged)\b/i],['back',/^(?:back|present|return(?:ed)? to (?:the )?present)\b/i],['past',/^(?:past|memory|flashback|dream|imagin\w*)\b/i],['day',/^(?:new ?day|next ?day|nextday|day|skip)\b/i],['later',/^(?:later|hours?)\b/i],['move',/^(?:move[sd]?|place|elsewhere)\b/i],['new',/^new\b/i],['unsure',/^(?:unsure|uncertain|unknown)\b/i]];
export function readLink(value){
    const text=clean(value).replace(/^[\s"'(\[]+/,''),how=LINKS.find(([,re])=>re.test(text))?.[0]??'';
    return{how,label:how&&!['same','unsure'].includes(how)?text.replace(LINKS.find(x=>x[0]===how)[1],'').replace(/^[\s:·,\-–—|("'\[]+|[\s)"'\]]+$/g,'').slice(0,40):''};
}
const SLEPT=/(?:입은|입고 있던|걸친)\s?채[^.]{0,14}(?:잠|누웠|쓰러)|(?:옷|차림|교복|정장|드레스|코트)[^.]{0,14}(?:채|그대로)[^.]{0,14}(?:잠|눈을|쓰러|누웠)|服のまま[^。]{0,10}(?:寝|眠)|(?:fell asleep|slept|passed out) in (?:her|his|their|my|your) (?:clothes|uniform|dress|suit)/i;
// 이번 장면이 앞 장면과 어떤 사이인지: first · same · move · later · day · past · back
const HOURS=['dawn','day','dusk','night'];
function relation(asked,now,story,prompt){
    if(!now)return'first';
    const t=passed(story),how=asked.how,day=t.day||t.years,here=placesOf(prompt).length>0,near=()=>here&&sharePlace(now.place,prompt),moved=()=>movedPlace(now.place,prompt);
    // 회상 · 꿈 속. AI가 돌아왔다는 표시를 빠뜨려도, 적은 장소가 두고 온 현재와만 같으면 현재입니다. 꿈에서 눈만 뜬 것은 깬 것이 아닙니다.
    if(now.hold){
        const stay=()=>!here||near()?'same':'move',home=here&&sharePlace(now.hold.place,prompt)&&!near();
        if(how==='back')return'back';if(how==='past'||t.dream)return stay();
        if(['move','later','day','new'].includes(how)||home||t.awake&&!(t.eyes&&near()))return'back';
        return how==='same'||near()?stay():'move';
    }
    if(how==='past')return'past';
    // 하루나 몇 년이 지났다고 본문이 분명히 말하면, AI가 move나 later로 적었어도 날이 바뀐 것입니다.
    if(how==='same')return!moved()?'same':day?'day':'move';
    if(day&&how!=='back')return t.memory&&how==='new'&&!t.day?'past':'day';
    if(how==='back')return'move';
    if(how==='later')return'later';
    if(how==='day'){const a=HOURS.indexOf(clockOf(now.place)),b=HOURS.indexOf(clockOf(prompt));return t.woke||unknownTongue(story)||a>=0&&b>=0&&b<a?'day':b>=0?'later':moved()?'move':'same';} /* 밤 → 아침처럼 시간이 앞으로 돌아가면 다음 날 */
    if(how==='move')return'move';
    if(t.memory&&how==='new')return'past';
    return how!=='new'&&how!=='unsure'&&near()?'same':'move';
}

// ---- 등록하지 않은 사람의 생김새 ----
const lookHead=tag=>{const t=low(tag),kind=tagKind(t);return/\bhair\b|blonde|brunette/.test(t)||kind==='wear'&&headWord(t)==='#hair'?'hair':/\beyes?\b/.test(t)?'eyes':/^(?:1?(?:girl|boy|other)|(?:\w+ )?(?:man|woman))$/.test(t)?'kind':headWord(t);};
export function keepLook(was,now){
    if(!clean(was))return clean(now);const own=splitTags(was),heads=new Set(own.map(lookHead));
    return[...own,...splitTags(clean(now)).filter(x=>!heads.has(lookHead(x)))].join(', ').slice(0,600);
}

// 지시를 적어 고쳐 쓴 생김새: AI가 쓴 대로. 바뀐 것만 적었으면(blonde hair) 나머지는 그대로 둡니다.
export const askedLook=(was,now)=>splitTags(clean(now)).some(x=>lookHead(x)==='kind')?clean(now):keepLook(now,was);

// 장면을 차례로 읽는 동안의 상태. open(raw) → wear(인물), 다 읽은 장면은 close(scene)
// existing: 이미 있는 그림을 고쳐 쓸 때 그 장면들의 상태. directed: 사람이 지시를 적음 → 옷도 AI가 쓴 대로
export function sceneReader({library=[],link,existing=null,directed=false,total=1,stateOf,mark,note}){
    let steps=[],now=existing?null:link.base?structuredClone({label:link.base.label??'',place:link.base.place??'',worn:link.base.worn??{},known:link.base.known??link.base.people??[],hold:link.base.hold??null}):null,story=null,at=0,index=0,turn=0;const spent=new Map(),pool=[];
    // 글에는 나왔는데 아직 그림에 못 쓴 일(w.due): 그때 입고 있던 옷(at)이 그대로일 때만 이어받습니다. 사람이 옷을 고쳤으면 버립니다.
    const ownBy=(key,state=now)=>{const w=state?.worn?.[key],entry=library.find(x=>x.name===key)??null;return clean(w?.outfit)||clean(profileOf(entry,w?.profileId)?.outfit)||(w?.outfit===''?'':ownOutfit(entry));};
    const recallDue=()=>{pool.length=0;for(const [key,w] of Object.entries(now?.worn??{}))if(w?.due)if(low(w.due.at)===low(ownBy(key))&&Array.isArray(w.due.list))pool.push(...w.due.list.slice(0,3).map(d=>unpackEvent(d,key)).filter(Boolean));};
    const saveDue=names=>{for(const key of names){const all=pool.filter(e=>!e.far&&(e.who??e.guess)===key),from=all.findLastIndex(e=>e.kind==='all'),left=standing(all.slice(Math.max(0,from))),list=left.filter((e,i)=>!spent.get(e)?.has(key)&&(e.kind==='all'||e.kind==='on'&&(e.items.length||e.clothes)&&!wearsIt(ownBy(key),e)||e.kind==='off'&&e.clothes&&!left.slice(i+1).some(x=>x.kind==='on'&&wearsIt(ownBy(key),x)))).slice(-3);if(list.length)now.worn[key]={...now.worn[key],due:{at:ownBy(key),list:list.map(packEvent)}};else if(now.worn[key]?.due){delete now.worn[key].due;if(!Object.keys(now.worn[key]).length)delete now.worn[key];}}};
    recallDue();
    const looks=()=>Object.fromEntries(Object.entries(now?.worn??{}).map(([k,w])=>[k,w.look??'']));
    return{open(raw){
        if(!raw||typeof raw!=='object')return{wear:ch=>ch,close(){}};
        if(existing){const own=existing[index++]??existing.at(-1);now={label:'',place:'',worn:structuredClone(own?.worn??{}),known:own?.known??own?.people??[],hold:null};story=null;at=0;pool.length=0;steps=own?.steps??[];}
        story??=readStory(link,library,now?.known??[],looks());
        const blocks=link.own?illustrationBlocks(link.own.text):[],end=blocks.at(-1)?.index??0,known=new Set(blocks.map(b=>b.index));
        const locate=x=>{const q=clean(x?.quote??x?.evidence),hit=q?matchParagraph(q,blocks)?.index:null,list=[x?.blocks??x?.block??[]].flat().map(Number).filter(n=>known.has(n)),n=Number(x?.to??x?.after);return hit??(list.length?Math.max(...list):known.has(n)?n:null);};
        // 칸마다 어느 문단까지 일어난 일인지 알아 둡니다.
        const shaped=plusPageShape(raw),panels=Array.isArray(shaped?.panels)?shaped.panels:[];
        if(panels.length){raw.panels=panels.map((p,i)=>p&&typeof p==='object'?{...p,characters:(p.characters??[]).map(c=>c&&typeof c==='object'?{...c,plusAt:i}:c)}:p);}
        const places=panels.map(locate),here=locate(raw),claims=list=>Math.max(0,...(Array.isArray(list)?list:[]).flatMap(c=>readChange(c?.change)).map(c=>matchParagraph(c.quote,blocks)?.index??0)),
            // 자리를 안 적었으면 장면 · 칸 순서로 어림하고, 옷이 바뀌었다고 적은 문장까지는 봅니다.
            share=turn++,low_=Math.floor(end*share/total),high=here??Math.ceil(end*(share+1)/total),spot=panels.length?places.map((n,i)=>Math.max(n??(places.some(Boolean)?Math.max(0,...places.slice(0,i).filter(Boolean)):low_+Math.ceil((high-low_)*(i+1)/panels.length)),claims(panels[i]?.characters))):[Math.max(here??high,claims(raw.characters))],upto=i=>spot[i]??end;
        let window='';const proofs=[];
        const twins=new Set();for(const cast of panels.length?panels.map(p=>p?.characters??[]):[raw.characters??[]]){const seen=new Set();for(const c of Array.isArray(cast)?cast:[]){const n=low(c?.name);if(n&&seen.has(n))twins.add(n);seen.add(n);}}
        const walk=to=>{const rows=story.filter((x,i)=>i>=at&&x.pos<=to);if(!rows.length)return[];at+=rows.length;for(const row of rows)proofs.push(...row.proofs);window+=`${rows.map(x=>x.text).join('\n')}\n`;return rows.flatMap(x=>x.events);};
        let fresh=walk(upto(0));const asked=readLink(raw.link),prompt=clean(raw.prompt)||clean(raw.layout),said=narration(window),how=existing?'same':relation(asked,now,said,prompt);
        const slept=SLEPT.test(said),before=now;let label=asked.label;
        if(how==='first')now={label,place:'',worn:{},known:[],hold:null};
        else if(how==='past')now={label,place:'',worn:Object.fromEntries(Object.entries(now.worn).filter(([,w])=>w.look).map(([k,w])=>[k,{look:w.look}])),known:[],hold:{label:now.label,place:now.place,worn:now.worn,known:now.known}};
        else if(how==='back')now={...now.hold,hold:null};
        if(how==='past')pool.length=0;else if(how==='back')recallDue();
        const from=how==='same'||how==='later'?now.place:'',anew=how==='day'&&!slept;if(anew)pool.length=0;if(how==='same'||how==='later')label=label||now.label;
        const entryOf=key=>library.find(x=>x.name===key)??null,worn=now.worn,knownList=new Set(now.known);
        const wornBy=key=>ownBy(key);
        // 주어가 없는 '코트를 벗어 걸었다': 그 옷을 입은 사람이 하나뿐이면 그 사람
        const settle=events=>{pool.push(...events);if(anew||existing)return;for(const e of events){if(!e.who&&!e.far&&e.kind==='off'&&e.items.length){const own=[...knownList].filter(k=>{const s={[k]:{outfit:wornBy(k)}};return applyEvents(s,[{...e,who:k}]).has(k)&&s[k].outfit!==wornBy(k);});if(own.length===1)e.guess=own[0];}}
            const list=standingOnly(events).map(e=>({...e,who:e.who??e.guess??null})).filter(e=>e.who&&knownList.has(e.who)||e.give);
            for(const key of applyEvents(worn,list,key=>wornBy(key)))knownList.add(key);};
        const start=note?Object.fromEntries([...knownList].map(k=>[k,ownBy(k)])):{},had={},asks=[],turned=new Set();settle(fresh);let panelAt=0; /* had: 이 장면에 들어올 때의 옷, asks: AI가 처음 적은 옷 · 변화. 나중에 기준을 바꾸면 이것으로 본문을 다시 읽음(link-rebase) */
        const mine=key=>standing(pool.filter(e=>(e.who?e.who===key:e.not!==key&&(e.far!=='named'||story.unseen.has(key)&&script(key)!==script(e.src)))&&!spent.get(e)?.has(key)));
        let bathText='',baths=[];const bathing=key=>{if(bathText!==window){bathText=window;baths=bathScenes(window,story.people);}return bathOf(baths,key);};
        const opened=new Set();
        return{
            wear(ch){
                if(!ch||typeof ch!=='object')return ch;
                const {plusAt,change,plusDay,plusWash,...rest}=ch;let out=rest;
                if(panels.length&&plusAt!==undefined&&plusAt>panelAt){for(let i=panelAt+1;i<=plusAt;i++)settle(walk(upto(i)));panelAt=plusAt;}
                if(twins.has(low(ch.name)))return out;
                const who=personOf(library,[...knownList],out);if(!who)return out;const {entry,key}=who,quiet=panels.length>0&&plusAt===undefined;
                if(entry&&clean(out.name)!==entry.name)out={...out,name:entry.name};if(entry)out={...out,id:entry.id};else if(key!==clean(out.name))out={...out,name:key};
                // 이미 있는 만화를 고쳐 쓸 때는 칸마다 그 칸의 옷에서 시작합니다(뒤 칸에서 갈아입은 옷이 첫 칸에 오지 않게). 앞 칸에서 옷을 바꿨으면 바꾼 옷을 잇습니다.
                const step=existing&&!quiet&&plusAt!==undefined&&steps.length&&!turned.has(key)?steps[steps.length===panels.length?plusAt:Math.floor(plusAt*steps.length/panels.length)]?.[key]:null;
                if(step){const {outfit:_,profileId:__,...keep}=worn[key]??{};worn[key]={...keep,...structuredClone(step)};knownList.add(key);}
                const w=worn[key]??{},first=anew&&!opened.has(key)||!knownList.has(key),outfit=UNCHANGED.test(clean(out.outfit))?'':clean(out.outfit),events=mine(key);
                const changed=events.some(e=>e.kind==='all');
                // 다른 외형(프로필)
                const bath=quiet?'':bathing(key);let profileId=clean(out.profileId);const wanted=profileOf(entry,profileId),wearing=clean(w.profileId)||clean(entry?.defaultProfileId);
                if(wanted&&wanted.id!==wearing&&!first&&!directed&&!quiet&&!(changed||bath||w.bath!==undefined||clean(wanted.name).length>1&&narration(window).toLowerCase().includes(low(wanted.name))||decideOutfit(wornBy(key),{outfit:wanted.outfit},events).outfit===clean(wanted.outfit)))profileId='';
                if(!wanted)profileId='';
                const swap=!!profileId&&(profileId=wanted.id)!==wearing,prev=swap||first&&!(anew&&knownList.has(key)&&!outfit&&!ownOutfit(entry))?null:(anew&&w.bath||wornBy(key))||null;/* 다음 날인데 정해 둔 옷도 적힌 옷도 없으면 입던 옷 */
                const ask={outfit,change:readChange(change)};if(note&&!quiet){if(!(key in had))had[key]=first?null:start[key]??null;const own=clean(out.plusOwn);asks.push({name:clean(out.name),...(out.id?{id:out.id}:{}),p:plusAt??-1,...(outfit?{outfit}:{}),...(change?{change:structuredClone(change)}:{}),...(clean(ch.profileId)?{profileId:clean(ch.profileId)}:{}),...(own?{own}:{}),...(plusDay?{day:true}:{})});}
                const initial=first&&!swap&&ownOutfit(entry)&&onlyAccessories(ask)?ownOutfit(entry):prev;
                let r=quiet&&!first?{outfit:prev}:directed&&outfit?{outfit}:decideOutfit(initial,ask,events,{confirm:ch=>confirmsChange(ch,proofs,key)});
                // '잠옷으로 갈아입었다'가 분명한데 AI가 옷을 빠뜨림(또는 앞 옷을 그대로 적음): 그 옷으로. 자세한 옷은 AI가 적을 때 받습니다.
                if(!quiet&&!first&&!directed&&!existing&&r.by!=='all'&&prev!==null&&low(r.outfit)===low(prev)){const e=events.findLast(x=>x.kind==='all'&&x.who===key),plainly=e&&!wearsIt(prev,e)&&!(e.weak&&/모습|차림/.test(e.src))?plainOutfit(e,[ownOutfit(entry),...(entry?.profiles??[]).map(x=>clean(x.outfit))]):'';if(plainly)r.outfit=plainly;}
                // 씻는 장면: '옷을 벗었다'가 없어도 AI가 적은 씻을 때 차림을, 그 뒤에는 AI가 적은 새 옷을 받습니다(bath.mjs).
                const shown=clean(r.outfit)||(first||swap?clean(wanted?.outfit)||ownOutfit(entry):'');let wash=false;
                if(!quiet&&!directed&&(bath||w.bath!==undefined)){
                    const wrote=outfit||ask.change.filter(c=>c.kind==='replace'||c.kind==='add').map(c=>c.tags).join(', '),was=w.bath,take=x=>{r={outfit:x,use:new Set(events)};};
                    if(bathWear(wrote))take(wrote);
                    else if(bath==='in'&&!existing&&shown&&!bathWear(shown)&&(!outfit||low(outfit)===low(prev))&&(ch.plusWash||washing(ch.action??ch.prompt)||events.some(e=>e.kind==='off'&&e.clothes&&e.who===key)/* 옷을 벗고 욕조에 */)){take(BATH_TOWEL);wash=true;}
                    else if(outfit&&prev!==null&&!(how==='same'&&!bath&&low(outfit)===low(was)))take(outfit);
                    else if(was&&!outfit&&!swap&&bathWear(shown)&&(how!=='same'||dressed(window)))r={outfit:was}; /* 씻고 다른 곳으로 갔거나 옷을 입었는데 AI가 옷을 안 적음: 씻기 전 옷 */
                }
                if(wash&&asks.length)asks.at(-1).wash=true;
                if((first||swap)&&outfit&&!quiet)r.use=new Set(events); /* 첫 그림의 옷에는 그때까지의 일이 이미 들어 있음 */
                if(r.use)for(const e of r.use)spent.set(e,(spent.get(e)??new Set()).add(key));
                const next={...w};if(first){delete next.outfit;delete next.profileId;delete next.spare;if(anew){delete next.bare;delete next.held;}}
                if(swap){next.profileId=profileId;delete next.outfit;}
                let now_=r.outfit??(first?ask.change.filter(c=>c.kind!=='remove').map(c=>c.tags).filter(Boolean).at(-1)??null:null),day_=plusDay&&!quiet&&!existing&&!directed?clean(out.plusOwn):'';if(day_){now_=day_;delete next.spare;delete next.held;delete next.bare;}/* 앞 장면과 한 장이 된 다음 날 칸(page-rescue): 그 옷이 뒤로도 이어짐 */
                if(now_!==null&&now_!==undefined){const base=clean(profileOf(entry,next.profileId)?.outfit)||ownOutfit(entry);if(low(now_)===low(base)&&now_)delete next.outfit;else next.outfit=now_;out={...out,outfit:now_||out.outfit};}
                else delete out.outfit;
                if(!quiet){if(!bathWear(now_||(swap?wanted?.outfit:'')||''))delete next.bath;else if(next.bath===undefined&&bath)next.bath=first||swap?wornBy(key)||ownOutfit(entry):prev??'';}
                if(next.profileId)out={...out,profileId:next.profileId};else if(out.profileId)out={...out,profileId:''};
                // 등록하지 않은 사람의 생김새는 처음 정한 대로
                if(!entry){const look=first&&how==='day'&&passed(said).years?clean(out.appearance)||w.look:changed||events.some(e=>e.kind==='hair')?clean(out.appearance)||w.look:directed&&clean(out.appearance)?askedLook(w.look,out.appearance)/* 사람이 지시를 적음 */:keepLook(w.look,out.appearance);if(look){next.look=look;out={...out,appearance:look};}}
                // 벗은 안경은 외형에서도 뺍니다.
                if(next.bare?.length)out={...out,plusBare:next.bare};
                // 들고 있던 우산 · 가방: 내려놓지 않았으면 계속 듭니다.
                const action=clean(out.action??out.prompt),held=putDown(next.held??[],window),holds=heldIn(action);
                if(!holds.length&&held.length&&!quiet&&!existing&&how!=='day'&&canHold(action)){out={...out,[out.action!==undefined?'action':'prompt']:`${action}${action?', ':''}holding ${held[0]}`};next.held=held;}
                else if(holds.length)next.held=holds;else if(held.length&&!/\bempty hands\b/i.test(action)&&how!=='day')next.held=held;else delete next.held;
                if(step&&low(ownBy(key))!==low(clean(next.outfit)||clean(profileOf(entry,next.profileId)?.outfit)||(next.outfit===''?'':ownOutfit(entry))))turned.add(key);
                if(!quiet){knownList.add(key);opened.add(key);if(Object.keys(next).length)worn[key]=next;else delete worn[key];}
                return out;
            },
            close(scene){
                mark?.(scene);for(let i=panelAt+1;i<panels.length;i++)settle(walk(upto(i)));
                if(existing||!note)return;saveDue(knownList);
                // raw: AI가 처음 쓴 장 구성 그대로. 그 뒤에 콘티의 칸을 옮기거나 지워도 이 구성으로 다시 읽습니다. 칸의 인물에는 어느 칸이었는지(ask)만 적습니다.
                const cast=[],find=(ch,i)=>{const at=asks.findIndex(x=>!x.used&&x.name===clean(ch.name)&&x.p>=i);if(at<0)return null;asks[at].used=true;asks[at].wore=clean(ch.plusLook?.outfit);return asks[at];};
                if(scene.page?.panels?.length)for(const [i,panel] of scene.page.panels.entries())for(const ch of panel.characters??[]){const own=ch.plusLook&&find(ch,i);if(own)cast.push([ch,own.p]);}else for(const ch of scene.characters??[])find(ch,-1);
                const head=n=>clean(blocks.find(b=>b.index===n)?.content).slice(0,40),rawLink={link:clean(raw.link).slice(0,80),prompt:settingOf(prompt),n:panels.length,len:blocks.length,to:(panels.length?panels.map((_,i)=>i):[0]).map(i=>[upto(i),head(upto(i))]),had,cast:asks.map(({used,...x})=>x)};
                const was=how==='back'?before?.hold?.place:from||how==='move'&&before?.place;/* 회상에서 돌아오면 두고 온 현재의 배경 */
                if(was)scene.prompt=mergePlace(was,scene.prompt,window,{how})||scene.prompt;
                const place=settingOf(scene.prompt),seen=Math.max(...spot);
                now={label,place,worn,known:[...knownList].slice(-40),hold:now.hold};
                scene.plusLink=note(scene,{how,label,worn:structuredClone(worn),place,known:now.known,seen,...(now.hold?{hold:structuredClone(now.hold)}:{})});
                if(!now.label)now.label=stateOf(scene,library)?.label||'';
                scene.plusLink.raw=rawLink;for(const [ch,p] of cast)ch.plusLook.ask={s:scene.plusLink.id,p};
            },
        };
    }};
}
// 모르는 이름은 글자가 다를 때만(등록은 Kael, 본문은 카엘) 그 사람일 수 있습니다.
const script=value=>/[가-힣]/.test(value)?'ko':/[\u3040-\u30ff\u4e00-\u9fff]/.test(value)?'ja':'en';
const standingOnly=events=>standing(events.map(e=>e));
