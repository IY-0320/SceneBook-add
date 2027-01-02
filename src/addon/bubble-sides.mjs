// 씬북+ · 말풍선 그림 만들기 · 바꾸기 · 되돌리기 (69차)
// - [적용]: 새 그림을 만들고 → 채팅을 저장하고 → 저장이 확인된 뒤에 옛 그림 파일을 지웁니다. 저장에 실패하면 그림 · 대사 · 보던 쪽을 모두 되돌립니다.
// - [번역]: 번역 그림은 처음 누를 때 한 번만 만들어 채팅에 적어 둡니다. 씬북+ 그림은 건드리지 않습니다. AI 요청도 안라스도 없습니다.
import { letter, pairLines, pictureCanvas, bubbleFont, readyFont, effectFont, EFFECT_FONTS, EFFECT_SIZES } from '../lettering.mjs';
import { pageLines, pageCells } from '../comic.mjs';
import { host } from './host.mjs';
import { plusLangs } from './bubble-translate.mjs';
import { plusTexts, plusKoTexts, plusSides, plusView, plusShow, plusRemembered, plusIsBroken, plusMended, plusTalkReader } from './original-view.mjs';
import { plusEveryJob, plusMade, plusLater, plusDropFile } from './file-sweep.mjs';

plusTalkReader((job,boxes,size)=>{
    const {page,pageFormat}=job.pageScene,lines=pageLines(page);if(!lines.some(line=>line.ko))return null;
    return plusLangs(boxes,lines,pageCells(page,pageFormat),{width:size?.width||job.config?.width||832,height:size?.height||job.config?.height||1216},pairLines);
});
const has=text=>typeof text==='string'&&!!text.trim(),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const box=({x0,y0,x1,y1})=>({x0,y0,x1,y1}),loud=e=>!!(e?.text||e?.erase);
const fontKey=()=>{const s=host.settings();return s.bubbleFont==='custom'?`custom:${s.bubbleFontName??''}`:String(s.bubbleFont??'');};
const cleanEffects=(marks,effects)=>marks.map((_,i)=>{const e=effects[i];
    return e?.text?{text:e.text,face:EFFECT_FONTS.some(([id])=>id===e.face)?e.face:EFFECT_FONTS[0][0],...(e.size&&EFFECT_SIZES.some(([id])=>id===e.size)?{size:e.size}:{}),...(e.face==='custom'&&e.named?{named:String(e.named).slice(0,100)}:{})}:e?.erase?{erase:true}:{};});

// 한쪽 그림을 만들어 저장합니다. {url, kept}. 바뀐 것이 하나도 없으면 url은 ''. back: 번역이 자리에 안 들어가는 말풍선에 대신 넣을 원문
async function draw(job,boxes,texts,marks,effects,back=null){
    const s=host.settings(),font=bubbleFont(s.bubbleFont,s.bubbleFontName);await readyFont(font,[...texts,...(back??[])].join(''));
    for(const e of effects)if(e?.text)await readyFont(effectFont(e.face,e.named),e.text);
    const canvas=await pictureCanvas(job.url),done=letter(canvas,boxes,texts,font,marks,effects),kept=done.flatMap((d,i)=>d?.kept?[i]:[]);
    const again=kept.filter(i=>has(back?.[i])&&back[i]!==texts[i]),more=again.length?letter(canvas,again.map(i=>boxes[i]),again.map(i=>back[i]),font):[];
    if(kept.length===boxes.length&&!more.some(d=>d&&!d.kept)&&!effects.some(loud))return{url:'',kept};
    const url=await host.saveLettered(canvas);plusMade(url);return{url,kept};
}
const drawSide=(job,side,texts,boxes,marks,effects)=>side==='ko'?draw(job,boxes,plusKoTexts(texts),marks,effects,texts.ours):draw(job,boxes,texts.ours,marks,effects);

const FIELDS=['lettered','letteredKo','letters'];
const copyOf=job=>Object.fromEntries(FIELDS.map(key=>[key,job[key]]));
function put(job,next){for(const key of FIELDS)if(next[key])job[key]=next[key];else delete job[key];}
function record({boxes,texts,spare,marks,effects,kept,koKept,font}){
    return{boxes:boxes.map(box),texts:texts.ours,...(texts.ko?{ko:texts.ko}:{}),...(kept?.length?{kept}:{}),...(koKept?.length?{koKept}:{}),...(spare?.length?{spare}:{}),scan:2,marks:marks.map(box),effects:cleanEffects(marks,effects),font};
}
// two: 말풍선 창에서 나눠 고친 {side, ours, ko}. 없으면 원문만
const sideOf=two=>two?.side==='ko'&&two.ko?'ko':'ours';

// 아직 채팅에 없는 새 그림에 대사를 써넣습니다(새로 그린 만화 · 손본 그림). 옛 파일은 건드리지 않습니다.
export async function plusWriteBubbles(job,boxes,texts,spare=[],marks=[],effects=[],two=null){
    const side=sideOf(two),own=two?{ours:two.ours,ko:two.ko}:{ours:texts,ko:null},made=await drawSide(job,side,own,boxes,marks,effects);
    put(job,{[side==='ko'?'letteredKo':'lettered']:made.url,letters:record({boxes,texts:own,spare,marks,effects,[side==='ko'?'koKept':'kept']:made.kept,font:fontKey()})});
    if(side==='ko')plusShow(job,'ko');
}

// 말풍선 · 효과음 창에 보여 줄 두 쪽의 대사. 번역이 없는 그림이면 null(원문만)
export function plusEditSides(job,boxes,texts,canvas){
    const l=job.letters,all=plusTexts(job,{...(l??{}),boxes,texts},canvas);if(!all.ko?.some(has))return null;
    return{side:l&&(plusRemembered(job.id)==='ko'||all.old)?'ko':'ours',ours:all.ours,ko:all.ko,kept:all.old?{ours:[],ko:l?.kept??[]}:{ours:l?.kept??[],ko:l?.koKept??[]}};
}
// 말풍선 · 효과음 창의 [적용]. check(): 대상이 바뀌었으면 오류, sync(): 넘긴 답변 사본에도 적기
export async function plusEditBubbles({job,boxes,texts,spare=[],marks=[],effects=[],two=null,check,sync,hidden}){
    const was=copyOf(job),view=plusRemembered(job.id),before=plusSides(job),side=sideOf(two),own=two?{ours:two.ours,ko:two.ko}:{ours:texts,ko:null};
    const made=await drawSide(job,side,own,boxes,marks,effects);
    try{check();}catch(error){plusDropFile(made.url);throw error;}
    const font=fontKey(),next=record({boxes,texts:own,spare,marks,effects,font}),old=was.letters,other=side==='ko'?'ours':'ko';
    // 안 고친 쪽 그림은 그대로 씁니다. 그쪽 대사 · 자리 · 효과음 · 글꼴이 바뀌었으면 다음에 볼 때 새로 만듭니다.
    const keep=!!before[other].url&&same([old?.boxes,old?.marks,old?.effects],[next.boxes,next.marks,next.effects])&&(old?.font??font)===font
        &&(other==='ours'?same(before.texts.ours,own.ours):same(plusKoTexts(before.texts),plusKoTexts(own)));
    const oldKept=before.texts.old?{ours:null,ko:old?.kept}:{ours:old?.kept,ko:old?.koKept};
    const urls={[side]:made.url,[other]:keep?before[other].url:''},kept={[side]:made.kept,[other]:keep?oldKept[other]:null};
    for(const [name,which]of [['kept','ours'],['koKept','ko']])if(kept[which]?.length)next[name]=kept[which];
    const letters=next;put(job,{lettered:urls.ours,letteredKo:urls.ko,letters});plusShow(job,side);sync();
    const chatId=SillyTavern.getContext().getCurrentChatId?.();plusLater([was.lettered,was.letteredKo].filter(url=>url&&url!==job.lettered&&url!==job.letteredKo),chatId);
    const undo=()=>{
        if(job.letters!==letters)return; /* 그사이 다시 고침 */
        put(job,was);plusShow(job,view);plusLater([made.url],chatId);try{check();sync();}catch{}host.scheduleRender();
    };
    const saved=host.persistChat().then(ok=>{if(!ok)undo();return ok;},error=>{undo();throw error;});host.scheduleRender();
    // 화면을 보고 있으면 저장이 확인될 때까지 기다리고, 다른 앱으로 넘어가면 먼저 끝낸 뒤 실패했을 때만 알립니다.
    const ok=await Promise.race([saved,hidden().then(()=>null)]);
    const message='채팅을 저장하지 못해 바꾸기 전 그림과 대사로 되돌렸습니다. 연결을 확인한 뒤 [적용]을 다시 눌러 주세요.';
    if(ok===false)throw new Error(message);
    if(ok===null)saved.then(done=>{if(!done)host.notice(message,true);},error=>host.notice(`${message} (${error.message})`,true));
    return{side,kept:made.kept};
}

// ---- 크게 보기의 단추 ----
// 파일이 정말 없는지(지워짐), 잠깐 못 받은 것인지
async function alive(url){
    let response;try{response=await fetch(url,{method:'HEAD',cache:'no-store'});}catch{response=null;}
    if(response?.ok)return true;if(response?.status===404)return false;
    throw new Error('그림을 불러오지 못했습니다. 연결을 확인하고 다시 눌러 주세요.');
}
const making=new Map();
// 그 쪽 그림의 주소. 아직 안 만들었거나 파일이 없어졌으면 남아 있는 대사로 만듭니다.
export async function plusSideUrl(job,side){
    if(side==='plain')return job.url;
    const url=plusSides(job)[side].url;
    if(url&&!plusIsBroken(url))return url;
    if(url&&await alive(url)){plusMended(url);return url;}
    const key=`${job.id}|${side}`;if(!making.has(key))making.set(key,make(job,side,url).finally(()=>making.delete(key)));
    return making.get(key);
}
async function make(job,side,lost){
    const was=job.letters;if(!was?.boxes?.length)throw new Error('대사를 써넣은 그림 파일이 없습니다. 더 보기 → 말풍선 · 효과음에서 [적용]을 누르면 다시 만듭니다.');
    const texts=plusTexts(job),{boxes,marks=[],effects=[]}=was,made=await drawSide(job,side,texts,boxes,marks,effects);
    if(!made.url)throw new Error(side==='ko'?'말풍선이 작아 번역을 넣을 자리가 없습니다.':'말풍선이 작아 대사를 넣을 자리가 없습니다.');
    // 그사이 대사를 고쳤거나 채팅을 옮겼으면 이 그림은 쓰지 않습니다.
    const copies=[...plusEveryJob()].filter(one=>one!==job&&one.id===job.id&&same(one.letters,was)&&(one.lettered??'')===(job.lettered??'')&&(one.letteredKo??'')===(job.letteredKo??''));
    if(job.letters!==was||!copies.length&&![...plusEveryJob()].includes(job)){plusDropFile(made.url);throw new Error('대상 그림이 바뀌었습니다. 다시 눌러 주세요.');}
    const urls=texts.old?{ours:'',ko:job.lettered}:{ours:job.lettered,ko:job.letteredKo},kept=texts.old?{ours:null,ko:was.kept}:{ours:was.kept,ko:was.koKept};
    urls[side]=made.url;kept[side]=made.kept;
    const {kept:_,koKept:__,...rest}=was,next={lettered:urls.ours,letteredKo:urls.ko,letters:{...rest,texts:texts.ours,...(texts.ko?{ko:texts.ko}:{}),...(kept.ours?.length?{kept:kept.ours}:{}),...(kept.ko?.length?{koKept:kept.ko}:{})}};
    const seen=plusView(job),choice=plusRemembered(job.id);
    for(const one of [job,...copies])put(one,one===job?next:structuredClone(next));
    if(texts.old&&seen==='ko'&&choice==='ours')plusShow(job,'ko'); /* 번역이 기본이던 예전 그림: 보던 쪽 그대로 */
    if(lost)plusLater([lost]);
    host.persistChat().catch(()=>{}); /* 실패해도 지운 것이 없으니 그대로 둠. 다음 저장에 함께 적힘 */
    return made.url;
}
