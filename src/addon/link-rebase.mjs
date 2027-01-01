// 씬북+ · 저장된 장면 · 콘티를 지금 기준에 맞추기 (65차 후속). AI 요청 없음.
// 저장된 장면은 그때의 기준으로 쓴 것이라, 그 뒤에 사용자가 기준을 직접 정하면 옷이 서로 달라집니다.
// AI가 처음 적은 옷 · 변화(ask)와 그 답변의 본문을, 새 기준 위에서 장면을 읽는 부품(scene-state)으로 처음부터 다시 읽습니다.
// 그래서 지금 AI로 새로 쓸 때와 옷 규칙이 같습니다(벗기 · 갈아입기 · 젖음 · 회상 · 다음 날 · 프로필 · 안 나온 사람의 옷).
// - 그대로 두는 것: 사람이 고친 인물, 기준에 없는 사람, 배경 · 구도 · 동작 · 대사.
// - 저장된 초안은 바꾸지 않습니다(맞춘 사본을 그림). 사람이 기준을 정하지 않았으면 아무것도 하지 않습니다.
import { compileCharacter } from '../context.mjs';
import { castOf, nameOf, tagsOf, linkBase, linkReader } from './scene-link.mjs';
import { personOf } from './scene-state.mjs';

const clean=value=>typeof value==='string'?value.trim():'',low=value=>tagsOf(value).join(', ').toLowerCase();
const profileOf=(entry,id)=>entry?.profiles?.find(x=>x.id===id)??null;
// 기준에서 이 사람이 입고 있는 옷. worn에 없으면 등록된 기본 복장
export function wornText(library,name,worn={}){
    const entry=personOf(library??[],[name],{name})?.entry??null,w=worn[name]??{};
    return clean(w.outfit)||(w.outfit===''?'':clean(profileOf(entry,w.profileId)?.outfit)||clean(profileOf(entry,entry?.defaultProfileId)?.outfit)||clean(entry?.outfit));
}
// 외형 · 복장 뒤의 글(표정 · 동작 · 대사)
const headOf=ch=>[clean(ch.plusLook?.look),clean(ch.plusLook?.outfit)].filter(Boolean).join(', '),restOf=ch=>String(ch.prompt??'').startsWith(headOf(ch))?ch.prompt.slice(headOf(ch).length).replace(/^[\s,]+/,''):'';
// 이 업데이트 전에 저장한 장면에는 AI가 적은 link가 없어, 읽은 결과를 씁니다.
const WORD={same:'same',move:'move',later:'later',day:'newday',past:'past',back:'back'};
// link: plusLinked가 만든 {base, pin, chosen, own, tale}. keep(scene): 손대지 않을 장면(이미 그린 장).
// 바뀐 것이 없으면 받은 목록 그대로. plusChanged: 옷이 바뀐 장면이 있는지, plusPinned: 기록만이라도 바뀌었는지
export function plusRebase(scenes,link,library=[],{chat=null,index=0,playerMode='auto',keep=()=>false}={}){
    if(!link||!scenes?.some(scene=>scene?.plusLink))return scenes;
    const pin=link.pin??'',stale=scene=>!!scene?.plusLink&&!scene.finalPrompt&&(link.chosen?scene.plusLink.pin!==pin:!!scene.plusLink.pin&&scene.plusLink.pin!==pin);
    if(!scenes.some(scene=>stale(scene)&&!keep(scene)))return scenes;
    const base=link.base,inBase=name=>!!base&&!!(base.worn?.[name]||base.people?.includes(name)||base.known?.includes(name));
    // '들어올 때의 옷'이 없는 예전 기록은 그때의 자동 기준에서 찾습니다.
    let auto;const prior=new Map(),before=name=>{auto??=(chat?linkBase(chat.map((m,i)=>i===index?null:m),index,library):null)??{};return wornText(library,name,auto.worn);};
    const reader=linkReader({library,plusLink:link},{total:scenes.length});let changed=false;
    const out=scenes.map(scene=>{
        const old=scene?.plusLink;if(!old||scene.finalPrompt)return scene;
        const next=structuredClone(scene),panels=next.page?.panels??[],paged=panels.length>0,jobs=[];
        const names=[...(old.known??[]),...(base?.known??[])];
        // AI가 처음 적은 그대로의 인물. 물려받은 옷은 비워 두어 새 기준의 옷을 입게 합니다.
        const rawOf=(ch,twin)=>{
            const name=nameOf(library,ch,names),cur=clean(ch.plusLook?.outfit),said=ch.plusLook?.said??old.redo?.[clean(ch.name)]??old.said?.[name];
            const entry=personOf(library,names,ch)?.entry??null,known=base?inBase(name):!!entry;
            // 사람이 고친 인물: 글을 고쳤거나, 지시를 적어 옷까지 다시 쓴 것
            const mine=!ch.plusLook||said===undefined||said!==ch.prompt||!paged&&old.redo&&low(cur)!==low(old.wore?.[name]);
            const ask=(paged?ch.plusLook?.ask:old.ask?.[clean(ch.name)])??null,had=old.had?old.had[name]:prior.has(name)?prior.get(name):before(name);let outfit=ask?clean(ask.outfit):cur;prior.set(name,cur);
            if(had&&low(outfit)===low(had))outfit='';
            else if(had&&!ask){const was=new Set(tagsOf(had).map(x=>x.toLowerCase())),come=tagsOf(cur).filter(x=>!was.has(x.toLowerCase()));if(come.length<tagsOf(cur).length)outfit=come.join(', ');} /* 예전 기록: 물려받은 태그는 빼고 새로 생긴 것만 */if(!known)outfit=cur; /* 새 기준에 없는 사람은 적혀 있던 옷 */
            const raw={name:ch.name,...(entry?{id:entry.id}:{}),outfit,...(ask?.change?{change:structuredClone(ask.change)}:{}),profileId:ask?.profileId??'',...(ask?.own?{plusOwn:ask.own}:{}),...(ask?.day?{plusDay:true}:{}),appearance:clean(ch.plusLook?.look),action:restOf(ch)};
            jobs.push({ch,name,cur,mine:mine||twin});return raw;
        };
        const cast=list=>{const all=(list??[]).map(ch=>clean(ch.name));return(list??[]).map(ch=>rawOf(ch,all.filter(x=>x===clean(ch.name)).length>1));};
        const spans=scene.plusSpan?.panels??[],far=list=>Math.max(0,...list.filter(Number.isFinite));
        const raw={link:old.asked??`${WORD[old.how]??''} ${old.label??''}`.trim(),prompt:scene.prompt,...(paged?{panels:panels.map((panel,i)=>{const blocks=[...(spans[i]?.blocks??[]),...(spans[i]?.range??[]),far((panel.characters??[]).map(ch=>ch.plusLook?.ask?.to))].filter(n=>n>0);return{text:panel.text,...(blocks.length?{blocks}:{}),characters:cast(panel.characters)};})}:{}),
            ...(()=>{const to=paged?0:far(Object.values(old.ask??{}).map(x=>x?.to))||old.seen;return to?{to}:{};})(),characters:cast(next.characters)};
        const pass=reader.open(raw),wore=[...(raw.panels??[]).flatMap(panel=>panel.characters),...raw.characters].map(ch=>pass.wear(ch));
        for(const [i,job] of jobs.entries()){
            const {ch,name,cur,mine}=job,got=wore[i];if(mine)continue;
            const again=compileCharacter({...got,...(got.plusOwn?{outfit:got.plusOwn}:{}),action:''},library,playerMode),outfit=clean(again?.plusLook.outfit),head=headOf(ch),rest=restOf(ch);
            if(!again||low(outfit)===low(cur)&&clean(got.profileId)===clean(old.worn?.[name]?.profileId)||!ch.prompt.startsWith(head))continue;
            ch.prompt=[again.prompt,rest].filter(Boolean).join(', ');ch.plusLook={...ch.plusLook,...again.plusLook,...(ch.plusLook.said!==undefined?{said:ch.prompt}:{})};
            if('profileId' in ch)ch.profileId=clean(got.profileId);if('outfit' in ch)ch.outfit=outfit;job.moved=true;
        }
        const was=next.prompt,held=jobs.map(({ch})=>({said:ch.plusLook?.said,ask:ch.plusLook?.ask}));pass.close(next);next.prompt=was;
        if(keep(scene)||!stale(scene))return scene;
        // 사람이 고친 인물은 기록도 예전 그대로 두어야, 고친 옷으로 읽힙니다.
        const made=Object.assign(next.plusLink,{id:old.id,label:old.label,place:old.place,seen:old.seen,...(old.asked!==undefined?{asked:old.asked}:{}),...(old.ask?{ask:old.ask}:{})});
        for(const [i,{ch,name,mine}] of jobs.entries()){
            if(ch.plusLook){if(mine){if(held[i].said===undefined)delete ch.plusLook.said;else ch.plusLook.said=held[i].said;}if(held[i].ask)ch.plusLook.ask=held[i].ask;else delete ch.plusLook.ask;}
            if(!mine||jobs.some(x=>x.name===name&&!x.mine))continue;
            for(const key of ['said','wore','worn'])if(old[key]&&name in old[key])made[key][name]=structuredClone(old[key][name]);else delete made[key]?.[name];
        }
        if(old.redo)made.redo=Object.fromEntries(Object.entries(old.redo).map(([name,text])=>[name,castOf(next).find((ch,i)=>clean(ch.name)===name&&jobs.some(x=>x.ch===ch&&x.moved))?.prompt??text]));
        if(jobs.some(x=>x.moved))changed=true;return next;
    });
    return Object.assign(out,{plusChanged:changed,plusPinned:true});
}
