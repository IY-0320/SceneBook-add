// 씬북+ · 저장된 장면 · 콘티를 지금 기준에 맞추기 (65차 후속). AI 요청 없음.
// 저장된 장면은 그때의 기준으로 쓴 것이라, 그 뒤에 사용자가 기준을 직접 정하면 옷이 서로 달라집니다.
// AI가 처음 쓴 장 구성과 옷 · 변화(plusLink.raw)를 새 기준 위에서, 장면을 읽는 부품(scene-state)으로 처음부터 다시 읽습니다.
// 그래서 지금 AI로 새로 쓸 때와 옷 규칙이 같습니다(벗기 · 갈아입기 · 젖음 · 회상 · 다음 날 · 프로필 · 안 나온 사람의 옷).
// 콘티에서 칸을 옮기거나 지우고 장을 나누거나 합쳐도, 칸의 인물마다 '처음 어느 장의 어느 칸이었는지'(plusLook.ask)를 적어 두어 제 옷을 찾습니다.
// - 그대로 두는 것: 사람이 고친 인물(대사만 고친 것은 옷을 맞춤), 지시를 적어 바꾼 옷, 기준에 없는 사람, 배경 · 구도 · 동작 · 대사.
// - 저장된 초안은 바꾸지 않습니다(맞춘 사본을 그림). 사람이 기준을 정하지 않았으면 아무것도 하지 않습니다.
import { compileCharacter, illustrationBlocks, matchParagraph } from '../context.mjs';
import { castOf, nameOf, tagsOf, spoken, linkBase, linkReader } from './scene-link.mjs';
import { personOf } from './scene-state.mjs';
import { dressed } from './bath.mjs';

const clean=value=>typeof value==='string'?value.trim():'',low=value=>tagsOf(value).join(', ').toLowerCase();
const profileOf=(entry,id)=>entry?.profiles?.find(x=>x.id===id)??null;
// 기준에서 이 사람이 입고 있는 옷. worn에 없으면 등록된 기본 복장
export function wornText(library,name,worn={}){
    const entry=personOf(library??[],[name],{name})?.entry??null,w=worn[name]??{};
    return clean(w.outfit)||(w.outfit===''?'':clean(profileOf(entry,w.profileId)?.outfit)||clean(profileOf(entry,entry?.defaultProfileId)?.outfit)||clean(entry?.outfit));
}
// 외형 · 복장 뒤의 글(표정 · 동작 · 대사)
const headOf=ch=>[clean(ch.plusLook?.look),clean(ch.plusLook?.outfit)].filter(Boolean).join(', '),tailOf=(head,text)=>String(text??'').startsWith(head)?String(text).slice(head.length).replace(/^[\s,]+/,''):null;
const WORD={same:'same',move:'move',later:'later',day:'newday',past:'past',back:'back'},keyOf=(id,panel,name)=>JSON.stringify([id,panel,name]);
// 기록(raw)이 생기기 전에 저장한 장면: 지금 적힌 옷에서 물려받은 태그를 빼고 새로 생긴 것만 AI가 적은 것으로 봅니다.
function guessRaw(scene,hadOf,text=''){
    const old=scene.plusLink,panels=scene.page?.panels??[],lists=panels.length?panels.map(x=>x.characters??[]):[scene.characters??[]],cast=[],had={},now={},swapped=dressed(text);
    for(const [i,list] of lists.entries())for(const ch of list){
        const name=clean(ch.name),wore=clean(ch.plusLook?.outfit),was=now[name]??(had[name]=hadOf(name)||null),own=new Set(tagsOf(was).map(x=>x.toLowerCase())),come=tagsOf(wore).filter(x=>!own.has(x.toLowerCase()));
        cast.push({name,p:panels.length?i:-1,wore,...(come.length?{outfit:old.how==='day'||come.length<tagsOf(wore).length&&swapped?wore:come.length<tagsOf(wore).length?come.join(', '):wore}:{})});now[name]=wore;
    }
    const spans=scene.plusSpan?.panels??[],to=panels.map((_,i)=>Math.max(0,...(spans[i]?.blocks??[]),...(spans[i]?.range??[])));
    return{link:`${WORD[old.how]??''} ${old.label??''}`.trim(),prompt:scene.prompt,n:panels.length,to:panels.length?to.map(n=>[n,'']):[[old.seen??0,'']],had,cast};
}
// link: plusLinked가 만든 {base, pin, chosen, own, tale}. keep(scene): 손대지 않을 장면(이미 그린 장).
// 바뀐 것이 없으면 받은 목록 그대로. plusChanged: 옷이 바뀐 장면이 있는지, plusPinned: 기록만이라도 바뀌었는지
export function plusRebase(scenes,link,library=[],{chat=null,index=0,playerMode='auto',keep=()=>false}={}){
    if(!link||!scenes?.some(scene=>scene?.plusLink))return scenes;
    const pin=link.pin??'',live=scene=>!!scene?.plusLink&&!scene.finalPrompt,stale=scene=>live(scene)&&(link.chosen?scene.plusLink.pin!==pin:!!scene.plusLink.pin&&scene.plusLink.pin!==pin);
    if(!scenes.some(scene=>stale(scene)&&!keep(scene)))return scenes;
    const base=link.base,known=[...new Set([...(base?.known??[]),...(base?.people??[]),...Object.keys(base?.worn??{}),...scenes.flatMap(scene=>scene?.plusLink?.known??[])])],follows=name=>{const key=nameOf(library,{name},known);return base?!!(base.worn?.[key]||base.people?.includes(key)||base.known?.includes(key)):library.some(x=>x.name===key);};
    let auto;const prior={},before=name=>{if(name in prior)return prior[name];auto??=(chat?linkBase(chat.map((m,i)=>i===index?null:m),index,library):null)??{};return wornText(library,nameOf(library,{name},known),auto.worn);};
    // 글을 고쳐 문단이 밀렸으면, 적어 둔 문단 첫머리로 자리를 다시 찾습니다.
    const blocks=link.own?illustrationBlocks(link.own.text):[],lastAt={n:0},whereIs=([n,head],size)=>{if(!head)return n;const at=blocks.filter(b=>clean(b.content).startsWith(head)).sort((a,b)=>Math.abs(a.index-n)-Math.abs(b.index-n))[0]?.index??matchParagraph(head,blocks)?.index;return lastAt.n=at??(size===blocks.length?n:lastAt.n||1);/* 고쳐 쓴 문단이면 그 번호, 지워진 문단이면 바로 앞 칸의 자리 */};
    // 1. 처음 쓴 장들을 차례대로
    const next=scenes.map(scene=>live(scene)?structuredClone(scene):scene),plans=new Map();
    for(const scene of next)if(live(scene)){
        const old=scene.plusLink;old.id??=crypto.randomUUID().slice(0,8);for(const own of old.from??[])if(!plans.has(own.id))plans.set(own.id,{raw:own.raw,scene:null});
        if(!old.raw&&plans.has(old.id))old.id=crypto.randomUUID().slice(0,8); /* 기록이 생기기 전에 둘로 나눈 장 */
        if(plans.has(old.id)){plans.get(old.id).scene??=scene;continue;}
        const raw=old.raw??guessRaw(scene,before,link.own?.text);if(!old.raw)for(const x of raw.cast)prior[x.name]=x.wore;plans.set(old.id,{raw,scene});
    }
    // 2. 지금 칸의 인물이 처음 어느 칸에서 왔는지
    const jobs=new Map(),actions=new Map();
    for(const scene of next)if(live(scene)){
        const old=scene.plusLink,panels=scene.page?.panels??[],own=[];
        for(const [i,list] of [scene.characters??[],...panels.map(x=>x.characters??[])].entries())for(const ch of list){
            const name=clean(ch.name),quiet=panels.length>0&&!i,said=ch.plusLook?.said??old.redo?.[name]??old.said?.[nameOf(library,ch,old.known??[])],twin=list.filter(x=>clean(x.name)===name).length>1;
            const from=ch.plusLook?.ask??(quiet||!old.raw||!panels.length?{s:old.id,p:quiet?-2:panels.length?i-1:-1}:null),key=from&&keyOf(from.s,from.p,name);
            const mine=!ch.plusLook||!!ch.plusLook.fixed||said===undefined||spoken(said)!==spoken(ch.prompt)||twin||!key||!name;
            own.push({ch,name,key,said,mine,quiet});if(key&&!actions.has(key))actions.set(key,tailOf(headOf(ch),ch.prompt)??'');
        }
        jobs.set(scene,own);
    }
    // 3. 새 기준 위에서 다시 읽기
    const reader=linkReader({library,plusLink:link},{total:plans.size}),results=new Map(),ends=new Map();
    for(const [id,{raw,scene}] of plans){
        const had=raw.had??{},rawCh=x=>{
            const stays=!follows(x.name),key=keyOf(id,x.p,x.name),mate=castOf(scene).find(ch=>clean(ch.name)===x.name),entry=personOf(library,known,{name:x.name,id:x.id})?.entry??null;let outfit=stays?clean(x.wore):clean(x.outfit);const was=had[entry?.name??nameOf(library,{name:x.name},known)]??had[x.name];
            if(!stays&&was&&low(outfit)===low(was)&&![x.change].flat().some(c=>c?.kind==='replace'))outfit=''; /* 앞 옷을 그대로 옮겨 적은 것 */
            return{name:x.name,...(entry?{id:entry.id}:{}),outfit,...(x.change?{change:structuredClone(x.change)}:{}),profileId:x.profileId??'',...(x.own?{plusOwn:x.own}:{}),...(x.day?{plusDay:true}:{}),...(x.wash?{plusWash:true}:{}),appearance:clean(mate?.plusLook?.look),action:actions.get(key)??'',plusKey:key};
        };
        const places=raw.to.map(x=>whereIs(x,raw.len)),at=i=>places[i]?{to:places[i]}:{},solo=raw.cast.filter(x=>x.p<0).map(rawCh),quiet=raw.n?(jobs.get(scene)??[]).filter(x=>x.quiet&&x.ch.plusLook).map(x=>({name:x.name,outfit:'',appearance:clean(x.ch.plusLook.look),action:'',plusKey:x.key})):[];
        const input={link:raw.link,prompt:raw.prompt,...(raw.n?{panels:Array.from({length:raw.n},(_,i)=>({text:'panel',...at(i),characters:raw.cast.filter(x=>x.p===i).map(rawCh)}))}:at(0)),characters:raw.n?quiet:solo};
        const pass=reader.open(input);for(const ch of [...(input.panels??[]).flatMap(panel=>panel.characters),...input.characters])results.set(ch.plusKey,pass.wear(ch));
        const dummy={prompt:raw.prompt,characters:[]};pass.close(dummy);ends.set(id,dummy.plusLink);
    }
    // 4. 옮겨 적기
    let changed=false;
    const out=scenes.map((scene,i)=>{
        if(!stale(scene)||keep(scene))return scene;
        const copy=next[i],old=scene.plusLink,end=ends.get(copy.plusLink.id),own=jobs.get(copy);let moved=false;
        for(const job of own){
            const {ch,name,key,said,mine}=job,got=mine?null:results.get(key);if(!got)continue;
            const again=compileCharacter({...got,...(got.plusOwn?{outfit:got.plusOwn}:{}),action:''},library,playerMode),outfit=clean(again?.plusLook.outfit),cur=clean(ch.plusLook.outfit),head=headOf(ch),rest=tailOf(head,ch.prompt),profile=clean(old.worn?.[nameOf(library,ch,known)]?.profileId);
            if(!again||rest===null||low(outfit)===low(cur)&&clean(got.profileId)===profile)continue;
            const put=text=>[again.prompt,text].filter(Boolean).join(', ');ch.prompt=put(rest);ch.plusLook={...ch.plusLook,...again.plusLook,...(ch.plusLook.said!==undefined?{said:put(tailOf(head,said)??rest)}:{})};job.said=ch.plusLook.said??put(tailOf(head,said)??rest);
            if(copy.plusLink.redo&&name in copy.plusLink.redo)copy.plusLink.redo[name]=job.said;
            if('profileId' in ch)ch.profileId=clean(got.profileId);if('outfit' in ch)ch.outfit=outfit;moved=true;
        }
        // 사람이 고친 인물은 기록도 예전 그대로 두어야, 고친 옷으로 읽힙니다.
        const {pin:_,hold:__,...made}=copy.plusLink,stay=new Set(own.filter(x=>x.mine&&!own.some(y=>y.name===x.name&&!y.mine)).map(x=>nameOf(library,x.ch,known)));
        for(const [field,value] of Object.entries({how:end.how,known:end.known,worn:structuredClone(end.worn),...(end.hold?{hold:end.hold}:{}),...(pin?{pin}:{})}))made[field]=value;
        for(const name of stay)if(old.worn?.[name])made.worn[name]=structuredClone(old.worn[name]);else delete made.worn[name];
        made.said={...old.said};made.wore={...old.wore};for(const {ch,said,mine} of own){const name=nameOf(library,ch,known);if(!mine&&name in made.said){made.said[name]=said;made.wore[name]=clean(ch.plusLook.outfit);}}
        copy.plusLink=made;if(moved)changed=true;return copy;
    });
    return Object.assign(out,{plusChanged:changed,plusPinned:true});
}
// 편집 창에서 장면을 지울 때: 그 장면에서 갈아입은 옷을 뒤 장면이 이어받았으므로, 처음 쓴 구성을 다음 장면에 넘깁니다.
export function plusHandOver(list,at){const gone=list[at]?.plusLink,next=list[at+1]?.plusLink;if(gone?.raw&&next&&gone.id!==next.id)next.from=[...(gone.from??[]),{id:gone.id,raw:gone.raw},...(next.from??[])];}
