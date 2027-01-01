// 씬북+ · 저장된 장면 · 콘티를 지금 기준에 맞추기 (65차 후속). AI 요청 없음.
// 저장된 장면은 그때의 기준으로 쓴 것이라, 그 뒤에 사용자가 기준을 직접 정하면 옷이 서로 달라집니다.
// - 바꾸는 것: 앞 그림에서 '이어받기만 한' 옷. 그 장면의 글에서 벗거나 더 입은 것은 새 옷 위에 그대로 얹습니다.
// - 그대로 두는 것: 사람이 고친 인물, 글에서 갈아입은 옷, 회상 · 다음 날, 배경 · 구도 · 동작.
// - 저장된 초안은 바꾸지 않습니다(맞춘 사본을 그림). 사람이 기준을 정하지 않았으면 아무것도 하지 않습니다.
import { compileCharacter } from '../context.mjs';
import { headWord } from './outfit-words.mjs';
import { castOf, nameOf, tagsOf, linkBase } from './scene-link.mjs';
import { personOf } from './scene-state.mjs';

const clean=value=>typeof value==='string'?value.trim():'',low=value=>tagsOf(value).join(', ').toLowerCase(),key=tag=>tag.toLowerCase();
const profileOf=(entry,id)=>entry?.profiles?.find(x=>x.id===id)??null;
// 기준에서 이 사람이 입고 있는 옷. worn에 없으면 등록된 기본 복장
export function wornText(library,name,worn={}){
    const entry=personOf(library??[],[name],{name})?.entry??null,w=worn[name]??{};
    return clean(w.outfit)||(w.outfit===''?'':clean(profileOf(entry,w.profileId)?.outfit)||clean(profileOf(entry,entry?.defaultProfileId)?.outfit)||clean(entry?.outfit));
}
// 예전 옷 was → 지금 cur 로 바뀐 만큼을 새 옷 now에 얹습니다. 통째로 바뀐 옷이면 cur
function carry(was,cur,now){
    if(low(was)===low(cur))return now;
    const a=tagsOf(was),b=tagsOf(cur),had=new Set(a.map(key)),has=new Set(b.map(key)),gone=a.filter(t=>!has.has(key(t))),come=b.filter(t=>!had.has(key(t)));
    if(a.length&&gone.length===a.length)return cur;
    const heads=new Set(gone.map(headWord)),out=tagsOf(now).filter(t=>!heads.has(headWord(t))),own=new Set(out.map(key));
    return[...out,...come.filter(t=>!own.has(key(t)))].join(', ');
}
// link: plusLinked가 만든 {base, pin, chosen}. keep(scene): 손대지 않을 장면(이미 그린 장). 바뀐 것이 없으면 받은 목록 그대로
export function plusRebase(scenes,link,library=[],{chat=null,index=0,playerMode='auto',keep=()=>false}={}){
    if(!link||!scenes?.some(scene=>scene?.plusLink))return scenes;
    const pin=link.pin??'',stale=scene=>!!scene?.plusLink&&!scene.finalPrompt&&(link.chosen?scene.plusLink.pin!==pin:!!scene.plusLink.pin&&scene.plusLink.pin!==pin);
    if(!scenes.some(stale))return scenes;
    const base=link.base,track=new Map();let changed=false;
    // 기준에 나온 사람만. 연결을 끊었으면 등록된 사람은 기본 복장으로
    const target=name=>base?(base.worn?.[name]||base.people?.includes(name)||base.known?.includes(name)?wornText(library,name,base.worn):null):wornText(library,name)||null;
    // 이 업데이트 전에 저장한 장면에는 '들어올 때의 옷'이 없어, 그때의 자동 기준에서 찾습니다.
    let auto;const before=name=>{auto??=(chat?linkBase(chat.map((m,i)=>i===index?null:m),index,library):null)??{};return wornText(library,name,auto.worn);};
    const out=scenes.map(scene=>{
        const old=scene?.plusLink;if(!stale(scene)||old.how==='past')return scene;
        const next=structuredClone(scene),made=next.plusLink,known=old.known??[],anew=old.how==='day'&&!track.size;let touched=false;
        for(const ch of castOf(next)){
            const name=nameOf(library,ch,known),look=clean(ch.plusLook?.look),cur=clean(ch.plusLook?.outfit),said=ch.plusLook?.said??old.said?.[name];
            if(!name||!ch.plusLook)continue;
            if(said===undefined||said!==ch.prompt)continue; /* 사람이 고친 인물 */
            if(!track.has(name)){
                const now=target(name);if(now===null)continue;
                const had=old.had?old.had[name]:before(name),told=anew||old.told?.includes(name)&&!had;
                track.set(name,told?{was:cur,now:cur}:{was:had??cur,now});
            }
            const t=track.get(name),outfit=old.how==='day'&&!anew?cur:carry(t.was,cur,t.now);t.was=cur;t.now=outfit;if(low(outfit)===low(cur))continue;
            const head=[look,cur].filter(Boolean).join(', ');if(!ch.prompt.startsWith(head))continue;
            const action=ch.prompt.slice(head.length).replace(/^[\s,]+/,''),profileId=clean(base?.worn?.[name]?.profileId)||ch.profileId,entry=personOf(library,known,ch)?.entry??null;
            const again=compileCharacter({...(entry?{id:entry.id}:{}),name:ch.name,profileId,outfit,appearance:look,action},library,playerMode);if(!again)continue;
            const prompt=outfit?again.prompt:[look,action].filter(Boolean).join(', ');
            ch.prompt=prompt;ch.plusLook={...ch.plusLook,...(outfit?again.plusLook:{outfit:''}),...(ch.plusLook.said!==undefined?{said:prompt}:{})};if(profileId)ch.profileId=profileId;
            const w={...made.worn?.[name]};if(low(outfit)===low(wornText(library,name)))delete w.outfit;else w.outfit=outfit;made.worn={...made.worn,[name]:w};if(!Object.keys(w).length)delete made.worn[name];
            made.said={...made.said,[name]:prompt};made.wore={...made.wore,[name]:clean(ch.plusLook.outfit)};touched=true;
        }
        if(keep(scene))return scene;
        if(pin)made.pin=pin;else delete made.pin;if(touched)changed=true;return next;
    });
    return Object.assign(out,{plusChanged:changed});
}
