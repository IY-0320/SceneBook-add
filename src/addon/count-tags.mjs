// 씬북+ · 공통 프롬프트의 인원수 태그를 인물 성별에 맞추기
// AI 지시의 예시가 "1girl, 1boy, 2girls, no humans"라서, 남자 둘이 나오는 장면에도 AI가 공통 칸에 1girl, 1boy를 적곤 했습니다.
// 인물 프롬프트는 라이브러리(외모)에 적힌 성별로 girl · boy · other가 맨 앞에 정해지므로(compileCharacter),
// 그 성별을 세어 공통 칸의 인원수 태그를 바로잡습니다. 예: boy 둘 → 2boys.
// 손대지 않는 경우: 인물이 없을 때(풍경), 성별을 모르는 인물이 있을 때, 공통 칸 인원이 인물보다 많을 때(군중 · multiple).
import { splitTags } from '../prompt-order.mjs';

const bare=tag=>String(tag).toLowerCase().replace(/^\s*-?[\d.]+::\s*|\s*::\s*$/g,'').replace(/^[\s{[(]+|[\s}\])]+$/g,'').trim();
const COUNT=/^(\d+\+?|multiple)\s*(girl|boy|other)s?$/;
const label=(n,kind)=>n===1?`1${kind}`:n>=6?`6+${kind}s`:`${n}${kind}s`;

export function plusFixCount(prompt,characters){
    const text=String(prompt??''),people=characters??[];if(!people.length)return text;
    const kinds=people.map(c=>String(c?.prompt??'').match(/^\s*(girl|boy|other)\b/i)?.[1]?.toLowerCase());
    if(kinds.some(k=>!k))return text;
    const tags=splitTags(text),found=tags.map(bare).map(t=>t.match(COUNT)).filter(Boolean);
    // 공통 칸에 적힌 인원이 인물보다 많으면(엑스트라 · 군중) 그대로 둡니다.
    const listed=found.reduce((n,m)=>n+(m[1]==='multiple'||m[1].endsWith('+')?99:Number(m[1])),0);
    if(listed>people.length)return text;
    const wanted=['girl','boy','other'].map(k=>[k,kinds.filter(x=>x===k).length]).filter(([,n])=>n).map(([k,n])=>label(n,k));
    const have=found.map(m=>m[0]);
    if(have.length===wanted.length&&wanted.every(w=>have.includes(w)))return text;
    return [...wanted,...tags.filter(t=>!COUNT.test(bare(t)))].join(', ');
}
