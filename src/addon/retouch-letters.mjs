// 씬북+ · 손보기한 그림에도 말풍선 대사 다시 써넣기
// 손보기는 원래 그림(씬북 글자를 얹기 전)을 바탕으로 새 버전을 그립니다. 그래서 새 버전에는 씬북이 써넣은
// 대사가 없고, NovelAI가 그린 글자만 남았습니다. 손본 그림의 원래 버전에 써넣은 대사가 있으면,
// 같은 말풍선 자리 · 대사 · 효과음으로 새 버전에도 다시 써넣습니다. (손보기는 그림 구도를 그대로 두므로 자리가 같습니다)
import { plusTexts, plusRemembered, plusSides } from './original-view.mjs';

const sources=new Map();
// 손보기 창을 열 때 원래 버전을 기억합니다.
export function plusRememberRetouch(job){if(job?.id&&(job.lettered||job.letteredKo||job.pageScene))sources.set(job.id,job);}
// 손본 새 버전이 도착했을 때(그림을 채팅에 붙이기 전) 부릅니다.
export async function plusRetouchLetters(job,edit,{writeBubbles,setStatus,notice}){
    const source=sources.get(edit?.source);if(!source||!job)return;
    if(source.pageScene&&!job.pageScene)job.pageScene=source.pageScene;
    const letters=source.letters;
    if(!source.lettered&&!source.letteredKo||!letters)return;
    const effects=letters.effects??[],texts=plusTexts(source),ko=!!texts.ko&&(texts.old||plusRemembered(source.id)==='ko')&&plusSides(source).ko.can; /* 보던 쪽(씬북+ · 번역)으로 */
    if(![...texts.ours,...(texts.ko??[])].some(text=>String(text??'').trim())&&!effects.some(e=>e?.text||e?.erase))return;
    setStatus?.('말풍선에 대사 넣는 중');
    try{await writeBubbles(job,letters.boxes??[],texts.ours,letters.spare??[],letters.marks??[],effects,{side:ko?'ko':'ours',...texts});}
    catch(error){console.warn('SceneBook retouch lettering',error);notice?.(`손본 그림에 대사를 넣지 못했습니다 · ${error.message}. 더 보기 → 말풍선 · 효과음에서 다시 넣을 수 있습니다.`,true);}
}
