// 씬북+ · 빠진 대사 조용히 채우기 (65차)
// AI가 대사를 하나도 안 넣은 장에, 원문에서 '누가 말했는지'와 '어느 칸인지'가 분명한 대사만 넣습니다. AI 요청도 알림도 없습니다.
// 분명하지 않으면 넣지 않고 그대로 그립니다. 없는 말을 짓거나, 한 사람의 말을 다른 사람에게 주지 않습니다.
import { spokenIn, speakerOf, splitTalk, joinTalk, shortLine, loose } from './dialogue.mjs';
import { aliases } from './scene-state.mjs';
import { readSpan } from './episode.mjs';
import { plusPageShape } from './page-shape.mjs';

const SILENT=/(?:대사|말풍선|글자|텍스트)\s*(?:은|는|을|를|도)?\s*(?:모두|전부|다)?\s*(?:없|빼|빼고|말고|지우|제거|넣지)|\b(?:no|without|remove)\s+(?:any\s+)?(?:dialogue|text|speech|bubbles?|words)\b/i;
const lineOf=c=>splitTalk(c?.prompt).line,panelsOf=scene=>scene?.page?.panels??[];
export const hasTalk=scene=>panelsOf(scene).some(p=>(p.characters??[]).some(lineOf));

// 한 번의 AI 답을 읽는 동안 씁니다. fill(scene, raw): scene은 읽은 장면, raw는 AI가 쓴 그 장면
export function talkFiller(config,blocks,scenes,{existing=[],direction=''}={}){
    if(!config?.speechBubbles||!blocks?.length||existing.some(x=>x?.page)||SILENT.test(String(direction??'')))return()=>{};
    const items=spokenIn(blocks).filter(x=>x.sure);if(!items.length)return()=>{};
    const used=new Set(scenes.flatMap(raw=>(plusPageShape(raw)?.panels??[]).flatMap(p=>(p?.characters??[]).map(c=>loose(c?.line)).filter(Boolean))));
    const taken=text=>{const key=loose(text);return[...used].some(x=>x===key||x.length>3&&key.includes(x)||key.length>3&&x.includes(key));};
    return(scene,raw)=>{
        const panels=panelsOf(scene);if(!panels.length)return;
        const names=new Set([...(config.library??[]).map(x=>x.name),...panels.flatMap(p=>(p.characters??[]).map(c=>c.name))].filter(Boolean)),people=[...names].map(key=>({key,names:aliases(key)}));
        // 본문에서 부르는 이름이 두 사람에게 겹치면 그 이름으로는 정하지 않습니다.
        for(const p of people)p.names=p.names.filter(n=>!people.some(o=>o!==p&&o.names.includes(n)));
        const said=items.map(x=>({...x,who:speakerOf(x,blocks.find(b=>b.index===x.block),people)}));
        const at=(panel,who)=>(panel.characters??[]).filter(c=>c.name===who);
        // 원문과 똑같은 말을 다른 사람에게 준 것: 말한 사람이 같은 칸에 있고 아직 말이 없으면 돌려줍니다.
        for(const panel of panels)for(const c of panel.characters??[]){
            const {tags,line,voice}=splitTalk(c.prompt),key=loose(line.replace(/[[(（]\s*ko\s*:[\s\S]*$/i,''));if(key.length<3)continue;
            const same=said.filter(x=>loose(x.text)===key),owner=same.length===1?same[0].who:'';if(!owner||owner===c.name)continue;
            const right=at(panel,owner);if(right.length!==1||lineOf(right[0]))continue;
            right[0].prompt=joinTalk(right[0].prompt,line,voice);c.prompt=tags;
        }
        if(hasTalk(scene))return;
        const span=readSpan(raw,blocks).panels,known=span.some(p=>p.blocks.length||p.range),near=x=>{
            if(known)return true;
            if(raw?.evidence||Number.isFinite(Number(raw?.after??NaN)))return Math.abs(x.block-(scene.after??0))<=2;
            return scenes.length===1;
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
