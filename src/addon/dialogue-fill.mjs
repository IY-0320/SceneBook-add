// 씬북+ · 빠진 대사 조용히 채우기 (65차)
// AI가 대사를 하나도 안 넣은 장에, 원문에서 '누가 말했는지'와 '어느 칸인지'가 분명한 대사만 넣습니다. AI 요청도 알림도 없습니다.
// 분명하지 않으면 넣지 않고 그대로 그립니다. 없는 말을 짓거나, 한 사람의 말을 다른 사람에게 주지 않습니다.
import { spokenIn, sayerOf, splitTalk, joinTalk, shortLine, loose, pullTalk, shapeTalk, sameName, turns } from './dialogue.mjs';
import { aliases } from './scene-state.mjs';
import { readSpan } from './episode.mjs';
import { plusPageShape } from './page-shape.mjs';
import { matchParagraph } from '../context.mjs';

// 대사를 빼 달라는 부탁. '빼먹지 말고 · 지우지 말아 · 대사 없는 칸도'는 아닙니다.
const SILENT=/(?:대사|말풍선|글자|텍스트)\s*(?:은|는|을|를|도|이|가)?\s*(?:모두|전부|다|아예|절대|하나도|한 줄도)?\s*(?:없(?!는\s*(?:\S{1,4}\s+)?(?:칸|컷)|으면|어지|애지)|빼(?!먹|지|놓|앗)|말고|지우(?!지)|제거(?!하지)|(?:넣|그리|쓰)지\s*(?:마|말)|안\s*(?:넣|쓰|그리)|필요\s*없|금지)|(?<!(?:\bnot|n['’]t|\bnever)\s+)\b(?:no|without|remove)\s+(?:any\s+)?(?:dialogue|text|speech|bubbles?|words)\b/i;
const lineOf=c=>splitTalk(c?.prompt).line,panelsOf=scene=>scene?.page?.panels??[];
export const hasTalk=scene=>panelsOf(scene).some(p=>(p.characters??[]).some(lineOf));

// AI가 적었지만 칸에 안 들어간 대사를 제자리에: 장면 쪽 인물에 적은 대사, 라이브러리에만 있는 사람의 이름표('민준: ...')
function settle(scene,raw,library){
    const panels=panelsOf(scene),all=panels.flatMap(p=>p.characters??[]),names=library.map(x=>x.name).filter(Boolean);
    if(Array.isArray(raw?.characters))for(const own of shapeTalk({characters:raw.characters},[...names,...all.map(c=>c.name)]).characters){
        if(!own?.line)continue;
        const named=(all.length?all:scene.characters??[]).filter(c=>sameName(c.name,own.name)),c=named[0];if(named.length!==1||lineOf(c))continue; /* 여러 칸에 나오면 어느 칸인지 모름 */
        c.prompt=joinTalk(pullTalk(c.prompt)?.tags??c.prompt,own.line,own.voice);
    }
    for(const c of all){
        const {tags,line,voice}=splitTalk(c.prompt);if(!/[:：]/.test(line))continue;
        const list=turns(line,names);if(!list.some(t=>t.who))continue;
        c.prompt=joinTalk(tags,list.filter(t=>!t.who||sameName(c.name,t.who)).map(t=>t.line).join(' '),voice);
    }
}
// 한 번의 AI 답을 읽는 동안 씁니다. fill(scene, raw): scene은 읽은 장면, raw는 AI가 쓴 그 장면
export function talkFiller(config,blocks,scenes,{existing=[],direction=''}={}){
    const fill=fillFrom(config,blocks,scenes,existing,direction);
    return(scene,raw)=>{if(panelsOf(scene).length){settle(scene,raw,config?.library??[]);fill?.(scene,raw);}};
}
function fillFrom(config,blocks,scenes,existing,direction){
    if(!config?.speechBubbles||!blocks?.length||existing.some(x=>x?.page)||[direction,config.direction].some(x=>SILENT.test(String(x??''))))return;
    // 드래그해서 고른 부분이면 그 문단의 대사만.
    const picked=config.plusSelection?.blocks?.map(Number),items=spokenIn(blocks).filter(x=>x.sure&&(!picked||picked.includes(x.block)));if(!items.length)return;
    // 이 장면이 몇째 문단인지. 그림 위치가 '답변 아래'면 scene.after는 늘 마지막 문단이라 쓰지 않습니다. 모르면 null
    const quoted=x=>{const q=String(x??'').trim();return q?matchParagraph(q,blocks)?.index??null:null;},spotOf=(raw,was)=>{
        if(was)return config.plusFocus?.after||(was.evidence?quoted(was.evidence)??was.after:null)||quoted(raw?.evidence??raw?.quote);
        return quoted(raw?.evidence)??blocks.find(b=>b.index===Number(raw?.after??NaN))?.index??null;};
    const used=new Set(scenes.flatMap(raw=>(plusPageShape(raw)?.panels??[]).flatMap(p=>(p?.characters??[]).map(c=>loose(c?.line)).filter(Boolean))));
    const taken=text=>{const key=loose(text);return[...used].some(x=>x===key||x.length>3&&key.includes(x)||key.length>3&&x.includes(key));};
    return(scene,raw)=>{
        const panels=panelsOf(scene);
        const names=new Set([...(config.library??[]).map(x=>x.name),...panels.flatMap(p=>(p.characters??[]).map(c=>c.name))].filter(Boolean)),people=[...names].map(key=>({key,names:aliases(key)}));
        // 본문에서 부르는 이름이 두 사람에게 겹치면 그 이름으로는 정하지 않습니다.
        for(const p of people)p.names=p.names.filter(n=>!people.some(o=>o!==p&&o.names.includes(n)));
        const said=items.map(x=>({...x,...sayerOf(x,blocks.find(b=>b.index===x.block),people)}));
        const at=(panel,who)=>(panel.characters??[]).filter(c=>c.name===who);
        // 원문과 똑같은 말을 다른 사람에게 준 것: 원문에 '누가 말했다'고 분명히 적혀 있고(told), 말한 사람이 같은 칸에 있고 아직 말이 없으면 돌려줍니다.
        for(const panel of panels)for(const c of panel.characters??[]){
            const {tags,line,voice}=splitTalk(c.prompt),key=loose(line.replace(/[[(（]\s*ko\s*:[\s\S]*$/i,''));if(key.length<3)continue;
            const same=said.filter(x=>loose(x.text)===key),owner=same.length===1&&same[0].told?same[0].who:'';if(!owner||owner===c.name)continue;
            const right=at(panel,owner);if(right.length!==1||lineOf(right[0]))continue;
            right[0].prompt=joinTalk(right[0].prompt,line,voice);c.prompt=tags;
        }
        if(hasTalk(scene))return;
        const was=existing.length?existing[Math.max(0,scenes.indexOf(raw))]??{}:null,spot=picked?null:spotOf(raw,was),span=readSpan(raw,blocks).panels,known=!picked&&!was&&span.some(p=>p.blocks.length||p.range),near=x=>{
            if(known||picked)return true;
            if(was)return spot!==null&&Math.abs(x.block-spot)<=1; /* 있던 그림을 만화로 바꿀 때: 그 그림의 순간만 */
            return spot!==null?Math.abs(x.block-spot)<=2:scenes.length===1;
        },list=said.filter(x=>x.who&&near(x)&&!taken(x.text)&&panels.some(p=>at(p,x.who).length===1));
        let from=0;
        for(const [i,item]of list.entries()){
            const line=shortLine(item.text);if(!line)continue;
            const fits=panels.map((panel,k)=>({panel,k})).filter(({panel,k})=>k>=from&&at(panel,item.who).length===1&&!lineOf(at(panel,item.who)[0])&&(panel.characters??[]).filter(lineOf).length<2&&(!known||span[k]?.blocks.includes(item.block)||span[k]?.range&&item.block>=span[k].range[0]&&item.block<=span[k].range[1]));
            if(!fits.length)continue;
            const aim=Math.floor(i*panels.length/list.length),exact=fits.filter(({k})=>span[k]?.blocks.includes(item.block)),pool=exact.length?exact:fits,hit=pool.reduce((a,b)=>Math.abs(b.k-aim)<Math.abs(a.k-aim)?b:a);
            const person=at(hit.panel,item.who)[0];person.prompt=joinTalk(person.prompt,line);used.add(loose(item.text));from=hit.k;
        }
    };
}
// 콘티 미리보기의 한 줄: 대사가 있는 문단인데 말풍선이 없는 장
export function talkNote(plan,blocks){
    if(!plan?.bubbles)return'';
    const sure=spokenIn(blocks).filter(x=>x.sure),lines=plan.pages.reduce((n,page)=>n+panelsOf(page).reduce((m,p)=>m+(p.characters??[]).filter(lineOf).length,0),0);if(!sure.length)return'';
    const bare=plan.pages.map((page,i)=>{const own=(page.plusSpan?.panels??[]).flatMap(p=>[...p.blocks,...(p.range?Array.from({length:p.range[1]-p.range[0]+1},(_,k)=>p.range[0]+k):[])]);return!hasTalk(page)&&sure.some(x=>own.includes(x.block))?i+1:0;}).filter(Boolean);
    return`말풍선 대사 ${lines}개(원문 대사 약 ${sure.length}개).${bare.length?` ${bare.join(' · ')}장은 원문에 대사가 있지만 말풍선이 없습니다. 장을 펼쳐 대사 칸에 적을 수 있습니다.`:''}`;
}
