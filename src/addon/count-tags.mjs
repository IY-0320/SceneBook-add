// 씬북+ · 공통 프롬프트의 인원수 태그를 인물 성별에 맞추기
// AI 지시의 예시가 "1girl, 1boy, 2girls, no humans"라서, 남자 둘이 나오는 장면에도 AI가 공통 칸에 1girl, 1boy를 적곤 했습니다.
// 인물 프롬프트는 라이브러리(외모)에 적힌 성별로 girl · boy · other가 맨 앞에 정해지므로(compileCharacter),
// 그 성별을 세어 공통 칸의 인원수 태그를 바로잡습니다. 예: boy 둘 → 2boys.
// 만화 · 웹툰 형식은 칸마다 그 칸 인물로 칸 글도 바로잡습니다(plusFixPanels).
// 손대지 않는 경우: 인물이 없을 때(풍경), 성별을 모르는 인물이 있을 때, 군중(multiple · 6+), 같은 성별 엑스트라(남자 둘에 3boys).
import { splitTags } from '../prompt-order.mjs';

const bare=tag=>String(tag).toLowerCase().replace(/^\s*-?[\d.]+::\s*|\s*::\s*$/g,'').replace(/^[\s{[(]+|[\s}\])]+$/g,'').trim();
const COUNT=/^(\d+\+?|multiple)\s*(girl|boy|other)s?$/;
const label=(n,kind)=>n===1?`1${kind}`:n>=6?`6+${kind}s`:`${n}${kind}s`;

export function plusFixCount(prompt,characters){
    const text=String(prompt??''),people=characters??[];if(!people.length)return text;
    const kinds=people.map(c=>String(c?.prompt??'').match(/^\s*(girl|boy|other)\b/i)?.[1]?.toLowerCase());
    if(kinds.some(k=>!k))return text;
    const tags=splitTags(text),found=tags.map(bare).map(t=>t.match(COUNT)).filter(Boolean);
    // 군중(multiple · 6+)이 적혀 있거나, 인물에 있는 성별을 인물보다 많이 적었으면(같은 성별 엑스트라) 그대로 둡니다.
    // 인물에 없는 성별만 적힌 경우(남자 둘인데 1girl)는 AI 예시를 따라 쓴 것으로 보고 바로잡습니다.
    if(found.some(m=>m[1]==='multiple'||m[1].endsWith('+')))return text;
    if(found.some(m=>{const n=kinds.filter(k=>k===m[2]).length;return n>0&&Number(m[1])>n;}))return text;
    const wanted=['girl','boy','other'].map(k=>[k,kinds.filter(x=>x===k).length]).filter(([,n])=>n).map(([k,n])=>label(n,k));
    const have=found.map(m=>m[0]);
    if(have.length===wanted.length&&wanted.every(w=>have.includes(w)))return text;
    return [...wanted,...tags.filter(t=>!COUNT.test(bare(t)))].join(', ');
}

// 답변 전체 그리기 콘티에서 칸 · 인물을 빼거나 옮긴 뒤: 고치기 전 인원수 태그가 그때 인물(before)과 딱 맞았으면 지금 인물(after) 수로 바꿉니다.
// 엑스트라를 적어 수가 달랐거나, 사람이 고쳐 안 맞거나, 성별을 모르면 손대지 않습니다.
const wants=people=>{const kinds=people.map(c=>String(c?.prompt??'').match(/^\s*(girl|boy|other)\b/i)?.[1]?.toLowerCase());return kinds.some(k=>!k)?null:['girl','boy','other'].map(k=>[k,kinds.filter(x=>x===k).length]).filter(([,n])=>n).map(([k,n])=>label(n,k));};
export const castOfPanels=panels=>[...new Map((panels??[]).flatMap(panel=>panel.characters??[]).map(c=>[c?.name||c?.prompt,c])).values()];
export function refitCount(prompt,before,after){
    const text=String(prompt??''),was=wants(before),now=wants(after);if(!was?.length||!now||was.join()===now.join())return text;
    const tags=splitTags(text),have=tags.map(bare).filter(t=>COUNT.test(t)).map(t=>t.replace(/\s+/g,''));
    if(have.length!==was.length||!was.every(w=>have.includes(w)))return text;
    return[...now,...tags.filter(t=>!COUNT.test(bare(t)))].join(', ');
}

// 만화 · 웹툰 페이지: 칸마다 그 칸에 나오는 인물로 칸 글의 인원수 태그를 바로잡습니다.
// 페이지는 인물이 칸 안에만 있고 장면 인물 목록이 비어 있곤 해서, '모든 칸에 공통'(scene.prompt)은
// 모든 칸의 인물을 이름으로 한 번씩만 세어 바로잡습니다.
export function plusFixPanels(page,scene){
    const panels=page?.panels??[];
    for(const panel of panels)panel.text=plusFixCount(panel.text,panel.characters);
    if(scene&&!scene.characters?.length){
        scene.prompt=plusFixCount(scene.prompt,castOfPanels(panels));
    }
    return page;
}
