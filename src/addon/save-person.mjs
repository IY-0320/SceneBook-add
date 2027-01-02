// 씬북+ · 삽화에 나온 인물을 인물 탭에 저장 (55차)
// 큰 그림 보기 → 더 보기 → '인물로 저장'. 그릴 때 쓴 인물별 태그만 가져옵니다.
// 그림 분석 · 업로드 · AI 요청은 없고, 원래 그림과 생성 기록은 바꾸지 않습니다.
import { el, button, field, modal, segmented, choiceChips, notice } from '../ui.mjs';
import { splitTags } from '../prompt-order.mjs';
import { tagKind, headWord } from './outfit-words.mjs';
import { host } from './host.mjs';
import { askFolder } from './folder-ui.mjs';
import { savePeople, saveLook, scopeChoices, scopeLabel, defaultScope, hiddenNote } from './people-store.mjs';

export const plusPersonItem=job=>({label:'인물로 저장',icon:'fa-user-plus',run:()=>openSavePerson(job)});

const SPOKEN=/,?\s*(speech bubble|thought bubble|sound effect),?\s*Text:[\s\S]*$/i; /* 대사는 저장하지 않음 */
const bare=tag=>String(tag).trim().toLowerCase().replace(/_/g,' '),join=tags=>tags.join(', ');
const tagsOf=text=>splitTags(String(text??'').replace(SPOKEN,'').replace(/\[ko:[^\]]*\]/gi,'')).map(x=>x.trim()).filter(Boolean);
// 그릴 때 외형 · 복장으로 쓴 값(plusLook)이 남아 있으면 나누고, 나중에 프롬프트에서 지운 태그는 뺍니다.
// 합쳐진 프롬프트만 있는 예전 그림은 낱말로 미리 나눠 채우고(split:false · guessed), 태그를 모두 보여 줘 사용자가 눌러서 고치게 합니다(67차).
// 머리 모양 · 안경은 외형으로, 벗은 상태는 평소 복장이 아니므로 어디에도 넣지 않습니다. 모르는 태그도 넣지 않습니다.
const SEX=/^(?:1?(?:girl|boy|other)|(?:fe)?male|(?:wo)?man)$/,BARE=/\b(?:naked|nude|topless|bottomless|shirtless|undressed|unbuttoned|barefoot|bare (?:feet|shoulders)|towels?|open (?:clothes|shirt))\b/;
function guess(tag){
    const text=bare(tag);if(SEX.test(text))return'appearance';if(BARE.test(text))return'';
    const kind=tagKind(tag);return kind==='body'||kind==='wear'&&headWord(tag).startsWith('#')?'appearance':kind==='wear'?'outfit':'';
}
function readLook(character){
    const all=tagsOf(character.prompt),has=new Set(all.map(bare)),kept=text=>tagsOf(text).filter(tag=>has.has(bare(tag)));
    const look=kept(character.plusLook?.look),outfit=kept(character.plusLook?.outfit);
    const split=!!(look.length||outfit.length);if(!split)for(const tag of all){const at={appearance:look,outfit}[guess(tag)];if(at&&!at.some(x=>bare(x)===bare(tag)))at.push(tag);}
    const used=new Set([...look,...outfit].map(bare));
    return{split,guessed:!split&&!!(look.length||outfit.length),appearance:join(look),outfit:join(outfit),negative:String(character.negative??'').trim(),rest:all.filter((tag,i)=>(!split||!used.has(bare(tag)))&&all.findIndex(x=>bare(x)===bare(tag))===i)};
}
// 그림의 인물 목록: [{name, looks:[{where, ...readLook}]}]. 만화 · 웹툰은 같은 사람을 하나로 묶고 칸마다 다른 모습을 남깁니다.
export function castOf(job){
    const scene=job?.pageScene??job?.plainScene??job?.scene,panels=scene?.page?.panels??[],people=[];
    const add=(character,panel)=>{
        const name=String(character?.name??'').trim(),look=readLook(character??{});if(!name&&!look.appearance&&!look.outfit&&!look.rest.length)return;
        let person=name&&people.find(x=>x.name===name);if(!person)people.push(person={name,looks:[]});
        const key=x=>[x.appearance,x.outfit,x.negative,x.split?'':join(x.rest)].join('|').toLowerCase(),same=person.looks.find(x=>key(x)===key(look));
        if(same){if(panel&&!same.panels.includes(panel))same.panels.push(panel);for(const tag of look.rest)if(!same.rest.some(x=>bare(x)===bare(tag)))same.rest.push(tag);/* 모습이 같아 묶어도 칸마다의 표정 · 동작은 모두 보여 줌 */}else person.looks.push({...look,panels:panel?[panel]:[]});
    };
    panels.forEach((panel,i)=>(panel.characters??[]).forEach(c=>add(c,i+1)));
    if(!people.length)(scene?.characters??[]).forEach(c=>add(c,0));
    return people;
}

export function openSavePerson(job){
    const api=host.api,contextKey=api.contextKey(),cast=castOf(job),none=!cast.length;
    if(none)cast.push({name:'',looks:[{split:true,appearance:'',outfit:'',negative:'',rest:[],panels:[]}]});
    const {dialog,body}=modal('인물로 저장','그릴 때 쓴 태그만 가져옵니다. AI 요청은 없습니다.');dialog.classList.add('ap2-plus-person');
    const library=where=>api.visualSettings(where).library??[],choices=scopeChoices(api);
    let where=defaultScope(api),folder='',at=0;
    const forms=cast.map(person=>({name:person.name,mode:'new',title:'새 외형',owner:person.name,look:0,kept:{}/* 칸마다 고치던 값 */,saved:false,...pickLook(person.looks[0])}));
    function pickLook(look){return{appearance:look.appearance,outfit:look.outfit,negative:look.negative};}
    const known=i=>!!cast[i].name&&library(where).some(x=>x.name===cast[i].name); /* 지금 고른 저장 위치에 이미 있는지 */
    at=Math.max(0,cast.findIndex((x,i)=>!known(i))); /* 아직 등록 안 된 인물부터 */

    const top=el('div'),content=el('div','ap2-plus-person-form'),place=el('div','ap2-plus-person-place'),help=el('p','ap2-muted'),save=button('저장',()=>run(),true,'fa-user-plus');help.setAttribute('role','status');
    const names=()=>cast.map((person,i)=>`${person.name||`이름 없는 인물${cast.filter(x=>!x.name).length>1?` ${cast.slice(0,i+1).filter(x=>!x.name).length}`:''}`}${forms[i].saved?' ✓':known(i)?' · 등록됨':''}`);
    function drawTop(){
        top.replaceChildren();if(cast.length<2)return;
        top.append(choiceChips('인물',names().map((name,i)=>[String(i),name]),String(at),value=>{at=Number(value);draw();}).wrap);
    }
    function draw(){
        const person=cast[at],form=forms[at],look=person.looks[form.look];content.replaceChildren();
        if(none)content.append(el('p','ap2-note','이 그림에는 인물 기록이 없습니다(풍경이거나 오래된 그림). 이름과 태그를 직접 적어 저장할 수 있습니다.'));
        if(person.looks.length>1){
            const choice=field('어느 칸의 모습',String(form.look),{choices:person.looks.map((x,i)=>[String(i),x.panels.length?`${x.panels.join(' · ')}칸`:`모습 ${i+1}`])});
            choice.input.addEventListener('change',()=>{form.kept[form.look]=pickLook(form);form.look=Number(choice.read());Object.assign(form,form.kept[form.look]??pickLook(person.looks[form.look]));draw();});content.append(choice.wrap);
        }
        const people=library(where);
        if(!form.picked)form.mode=known(at)?'look':'new';if(!people.length)form.mode='new';
        if(people.length)content.append(segmented('저장 방법',[['new','새 인물'],['look','있는 인물의 다른 외형']],form.mode,value=>{form.mode=value;form.picked=true;draw();}).wrap);
        const input=(key,label,options={})=>{const f=field(label,form[key],options);f.input.dataset.key=key;f.input.addEventListener('input',()=>{form[key]=f.read();if(key==='appearance'||key==='outfit')paintTags?.();});content.append(f.wrap);return f;};
        let paintTags=null;
        if(form.mode==='look'){
            if(!people.some(x=>x.name===form.owner))form.owner=people.some(x=>x.name===form.name)?form.name:people[0].name;
            input('owner','어느 인물',{choices:people.map(x=>[x.name,`${x.name}${(x.profiles??[]).length?` · 외형 ${x.profiles.length}개`:''}`])}).input.addEventListener('change',event=>{form.owner=event.target.value;});
            input('title','프로필 이름',{placeholder:'예: 교복, 어린 시절'});
        }else input('name','이름',{placeholder:'채팅에 나오는 이름'});
        const appearance=input('appearance','고정 외형',{multiline:true,placeholder:'예: girl, blonde hair, brown eyes'}),outfit=input('outfit','기본 복장',{multiline:true,placeholder:'예: white shirt, black apron'});
        if(form.mode!=='look')input('negative','인물 제외 요소 (UC)',{multiline:true,rows:2,placeholder:'예: hat'});
        else content.append(el('p','ap2-muted','다른 외형에는 제외 요소 칸이 없어, 그 인물의 제외 요소를 그대로 씁니다.'));
        if(look.rest.length){
            const box=el('details','ap2-character ap2-plus-person-tags');box.open=!look.split;box.append(el('summary','',look.split?'저장에서 뺀 태그 (표정 · 동작 등)':'이 그림에 쓴 태그에서 고르기'));
            box.append(el('p','ap2-muted',look.split?'외형이나 복장에 넣고 싶은 것이 있으면 누르세요. 다시 누르면 빠집니다.':look.guessed?'외형과 복장이 나뉘어 있지 않은 그림이라, 낱말을 보고 먼저 나눠 채웠습니다. 표시된 태그가 들어간 것입니다. 누르면 빠지고, 다시 누르면 고른 곳에 들어갑니다.':'외형과 복장이 나뉘어 있지 않은 그림입니다. 넣을 곳을 고르고 태그를 누르세요. 표정 · 동작은 빼 두는 게 좋습니다.'));
            const to=segmented('넣을 곳',[['appearance','외형에'],['outfit','복장에']],'appearance');box.append(to.wrap);
            const chips=el('div','ap2-chips'),fields={appearance,outfit};
            const inField=(key,tag)=>splitTags(form[key]).some(x=>bare(x)===bare(tag));
            const write=(key,value)=>{form[key]=value;fields[key].input.value=value;fields[key].input.dispatchEvent(new Event('input'));};
            const nodes=look.rest.map(tag=>{
                const chip=el('button','ap2-chip-button',tag);chip.type='button';
                chip.addEventListener('click',()=>{
                    const held=['appearance','outfit'].filter(key=>inField(key,tag));
                    if(held.length)for(const key of held)write(key,splitTags(form[key]).filter(x=>bare(x)!==bare(tag)).join(', '));
                    else write(to.read(),[form[to.read()].trim().replace(/,\s*$/,''),tag].filter(Boolean).join(', '));
                });chips.append(chip);return[chip,tag];
            });
            paintTags=()=>{for(const [chip,tag]of nodes)chip.setAttribute('aria-pressed',String(inField('appearance',tag)||inField('outfit',tag)));};paintTags();
            box.append(chips);content.append(box);
        }
        drawPlace();
    }
    function drawPlace(){
        place.replaceChildren();const form=forms[at];
        place.append(el('span','ap2-field-label','저장 위치'),segmented('저장 위치',choices,where,value=>{where=value;folder='';drawTop();draw();}).wrap);
        if(form.mode==='new'){
            const folders=[...new Set(library(where).map(x=>x.folder).filter(Boolean))],pick=button(folder?`폴더: ${folder}`:'폴더에 넣기 (선택)',async()=>{const next=await askFolder({title:'저장할 폴더',folders,current:folder||null});if(next!==null){folder=next;drawPlace();}},false,'fa-folder');
            pick.classList.add('ap2-plus-person-folder');place.append(pick);
        }
        const who=where==='character'?`${api.character()?.name??'이 캐릭터'}의 모든 채팅에서 씁니다.`:where==='chat'?'이 채팅에서만 씁니다.':'모든 캐릭터 · 채팅에서 쓰는 목록입니다.';
        help.textContent=[who,hiddenNote(api,where)].filter(Boolean).join(' ');place.append(help);
        save.lastChild.textContent=form.mode==='look'?'다른 외형으로 추가':'새 인물로 저장';
    }
    async function run(){
        const form=forms[at];if(!form.appearance.trim()&&!form.outfit.trim())throw new Error('외형이나 복장 태그를 적어 주세요.');
        const look={appearance:form.appearance.trim(),outfit:form.outfit.trim()};
        const done=form.mode==='look'?await saveLook({api,name:form.owner,look:{...look,name:form.title},where,contextKey})
            :await savePeople({api,people:[{name:form.name,...look,negative:form.negative.trim(),folder}],where,contextKey});
        if(!done||!dialog.open)return;
        form.saved=true;notice(form.mode==='look'?`“${form.owner}”에 외형 “${form.title.trim()}”을 추가했습니다. · ${scopeLabel(done)}`:`“${form.name.trim()}” 저장 · ${scopeLabel(where)}`);
        const next=cast.findIndex((x,i)=>!known(i)&&!forms[i].saved);if(next<0){dialog.close();return;}
        at=next;drawTop();draw(); /* 아직 저장 안 한 인물이 있으면 이어서 */
    }
    body.append(top,content,place);const footer=el('footer','ap2-footer');footer.append(button('닫기',()=>dialog.close()),save);dialog.append(footer);
    drawTop();draw();return dialog;
}
