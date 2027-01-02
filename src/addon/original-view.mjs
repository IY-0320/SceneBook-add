// 씬북+ · 그림 한 장의 세 가지 보기: 원본(NovelAI가 그린 그대로) · 씬북+(원문 대사) · 번역(한국어 대사) (68 · 69차)
// - 원본 파일 job.url은 늘 그대로이고, 대사를 써넣은 그림은 따로 둡니다: job.lettered(씬북+), job.letteredKo(번역, 처음 볼 때 한 번 만듦).
// - 대사도 따로 둡니다: letters.texts(원문) · letters.ko(번역. null인 말풍선은 번역이 없어 원문을 따름). 아직 ko가 없으면 AI가 적어 둔 [ko: …]에서 찾습니다.
// - 그림마다 어느 쪽을 볼지는 그림 id로 기억합니다(기본은 씬북+). 채팅 · 갤러리 · 크게 보기 · 저장 · 내보내기가 모두 shownUrl로 같은 쪽을 씁니다.
import { safeImagePath } from '../../plugin/core.mjs';

const LISTS={plain:'autopic2_original_view',ko:'autopic2_translated_view'},MOST=1000,HANGUL=/[가-힣]/;
const stContext=()=>globalThis.SillyTavern?.getContext?.(),has=text=>typeof text==='string'&&!!text.trim();
const read={plain:[null,new Set()],ko:[null,new Set()]};
const listed=which=>{const list=stContext()?.extensionSettings?.[LISTS[which]],cache=read[which];if(list!==cache[0]){cache[0]=list;cache[1]=new Set(Array.isArray(list)?list:[]);}return cache[1];};

// ---- 대사 ----
const known=new WeakMap(),NONE={source:[],ko:[]};
// AI가 적은 대사와 번역을 말풍선 순서로. 번역이 없는 말풍선은 null. 읽는 함수는 bubble-sides.mjs가 넣어 줍니다(이 파일은 lettering.mjs가 불러 쓰므로 가볍게 둠).
let reader=null;export const plusTalkReader=f=>{reader=f;};
function written(job,letters,size){
    const page=job?.pageScene?.page,hit=known.get(letters);if(hit&&hit.page===page)return hit;
    let out=NONE;
    try{const langs=letters?.boxes?.length&&page?reader?.(job,letters.boxes,size):null;if(langs)out={source:langs.source,ko:langs.ko.map((text,i)=>has(text)&&text!==langs.source[i]?text:null)};}
    catch(error){console.warn('SceneBook translation',error);}
    out={...out,page};if(letters&&reader)known.set(letters,out);return out;
}
// {ours:[원문], ko:[번역|null]|null, old}. old: 69차 전에 [한국어]로 적용해, 씬북+ 그림 자리에 번역 그림이 들어 있는 것
export function plusTexts(job,letters=job?.letters,size=null){
    const now=letters?.texts??[];if(!letters?.boxes?.length)return{ours:now,ko:null,old:false};
    if(Array.isArray(letters.ko))return{ours:now,ko:letters.ko,old:false};
    const {source,ko}=written(job,letters,size),told=ko.flatMap((text,i)=>text?[i]:[]);if(!told.length)return{ours:now,ko:null,old:false};
    if(told.filter(i=>HANGUL.test(now[i]??'')).length*2<told.length)return{ours:now,ko,old:false};
    return{ours:now.map((text,i)=>HANGUL.test(text)||!has(text)?source[i]??'':text),ko:now.map((text,i)=>text===source[i]&&!ko[i]?null:text),old:true};
}
export const plusKoTexts=({ours,ko})=>ours.map((text,i)=>ko?.[i]??text??'');

// ---- 그림 ----
// 불러오지 못한 파일. 이번에 열려 있는 동안만 기억하고, 단추를 누르거나 연결이 돌아오면 다시 확인합니다.
const broken=new Set();
export const plusIsBroken=url=>broken.has(url);
export function plusBroken(url){if(!safeImagePath(url)||broken.has(url))return;broken.add(url);tell();}
export function plusMended(url){broken.delete(url);}
globalThis.addEventListener?.('online',()=>{if(broken.size){broken.clear();tell();}});
const tell=()=>globalThis.document?.dispatchEvent(new CustomEvent('ap2-plus-shown'));

const filled=(letters,kept)=>!!letters?.boxes?.length&&!(kept?.length>=letters.boxes.length&&!letters.effects?.some(e=>e?.text||e?.erase));
// 쪽마다 {url: 만들어 둔 그림(없으면 ''), can: 볼 수 있는지(대사가 남아 있으면 만들 수 있음)}
export function plusSides(job){
    const texts=plusTexts(job),l=job?.letters,url=name=>safeImagePath(job?.[name])&&job[name]!==job.url?job[name]:'';
    const ours=texts.old?'':url('lettered'),ko=texts.old?url('lettered'):url('letteredKo'),lines=texts.ours.some(has)||l?.effects?.some(e=>e?.text||e?.erase);
    return{texts,ours:{url:ours,can:!!ours||!!lines&&filled(l,texts.old?null:l.kept)},ko:{url:ko,can:!!texts.ko?.some(has)&&(!!ko||filled(l,texts.old?l.kept:l.koKept))}};
}
// 지금 실제로 보이는 쪽: 'plain' | 'ours' | 'ko'. 파일이 없으면 화면에 나오는 것과 똑같이 원본입니다.
function seen(job){
    if(!job?.id||!job.lettered&&!job.letteredKo)return['plain',job?.url];
    if(listed('plain').has(job.id))return['plain',job.url];
    const sides=plusSides(job),want=sides.ko.can&&(listed('ko').has(job.id)||sides.texts.old)?'ko':'ours';
    const side=want==='ko'&&!sides.ko.url?'ours':want,url=sides[side].url;
    return url&&!broken.has(url)?[side,url]:['plain',job.url];
}
export const plusView=job=>seen(job)[0];
export const plusShownUrl=job=>seen(job)[1];
// 단추에 나올 것. 바꿔 볼 것이 없으면(보통 삽화) 빈 목록
export function plusChoices(job){
    if(!safeImagePath(job?.url)||!job.lettered&&!job.letteredKo&&!job.letters)return[];
    const sides=plusSides(job),list=['plain',...(sides.ours.can?['ours']:[]),...(sides.ko.can?['ko']:[])];
    return list.length>1?list:[];
}
export const plusRemembered=id=>listed('plain').has(id)?'plain':listed('ko').has(id)?'ko':'ours';
export function plusShow(job,view){
    const c=stContext();if(!job?.id||!c?.extensionSettings)return;
    let changed=false;
    for(const which of ['plain','ko']){
        const now=listed(which),on=view===which;if(now.has(job.id)===on)continue;
        c.extensionSettings[LISTS[which]]=on?[...now,job.id].slice(-MOST):[...now].filter(id=>id!==job.id);changed=true;
    }
    if(changed)c.saveSettingsDebounced?.();
    tell();
}
// 그림 칸에 보이는 쪽을 넣고, 나중에 바뀌면 따라 바뀌게(갤러리 목록)
export function plusLive(img,job){img.plusJob=job;img.dataset.plusLive='';return img;}
globalThis.document?.addEventListener('ap2-plus-shown',()=>{
    for(const img of document.querySelectorAll('img[data-plus-live]')){const job=img.plusJob,url=job&&plusShownUrl(job);if(!url||img.getAttribute('src')===url)continue;if(url!==job.url)img.dataset.plusPlain=job.url;else delete img.dataset.plusPlain;img.src=url;}
});
