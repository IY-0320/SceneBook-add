// 씬북+ · AI가 쓴 만화 · 웹툰 칸을 알아보기
// 원본 readPage는 panels:[{text}] 모양만 읽습니다. AI가 칸 글을 다른 이름으로 쓰거나 page 안에 넣으면
// '칸 없음'으로 보고 아무 말 없이 삽화로 그렸습니다(49차). 읽기 전에 모양만 맞춥니다. 내용은 바꾸지 않습니다.
// (comic.mjs에서 불러 쓰므로 import가 없는 dialogue.mjs만 씁니다.)
import { shapeTalk } from './dialogue.mjs';
const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const list=value=>Array.isArray(value)?value:object(value)?Object.values(value).filter(x=>object(x)||typeof x==='string'):[];
const TEXT=['text','description','prompt','scene','content','visual','action'];
const said=(holder,keys)=>{for(const key of keys){const v=holder[key];if(typeof v==='string'&&v.trim())return v;if(Array.isArray(v)&&v.length&&v.every(x=>typeof x==='string'))return v.join(', ');}return'';};
// 0~1 자리값. 백분율(35)로 쓴 것은 0.35로, 못 읽는 값은 가운데로.
const place=value=>{const n=typeof value==='string'&&!value.trim()?NaN:Number(value??NaN);return!Number.isFinite(n)||n<0||n>100?.5:n>1?n/100:n;};
export function plusCast(characters){
    return list(characters).filter(c=>object(c)||String(c).trim()).map(c=>typeof c==='string'?{name:c.trim(),x:.5,y:.5}:{...c,x:place(c.x),y:place(c.y)});
}
export function plusPageShape(raw){
    if(!object(raw))return raw;
    const from=[raw.panels,raw.page?.panels,raw.page,raw.pages?.[0]?.panels].map(value=>value===raw.page&&!Array.isArray(value)?[]:list(value)).find(x=>x.length);
    if(!from)return raw.panels===undefined||Array.isArray(raw.panels)?raw:{...raw,panels:[]}; /* 'panels: 3'처럼 못 읽는 값은 칸 없음으로(65차) */
    const names=[...from.flatMap(p=>plusCast(p?.characters??p?.people??[])),...list(raw.characters)].map(c=>c?.name); /* 다른 칸에 나오는 이름(대사의 이름표를 알아보려고) */
    const panels=from.map(panel=>{
        if(!object(panel))return panel;
        const {characters,...own}=shapeTalk({...panel,...(typeof panel.text==='string'&&panel.text.trim()?{}:{text:said(panel,TEXT)}),characters:plusCast(panel.characters??panel.people??[])},names); /* 대사는 인물의 line으로(65차) */
        const text=own.text||[said(panel,['camera','shot']),...characters.map(c=>said(c,['action','prompt']))].filter(Boolean).join(', ');
        return{...own,text,characters};
    });
    return{...raw,...(typeof raw.grid==='string'?{}:typeof raw.page?.grid==='string'?{grid:raw.page.grid}:{}),panels};
}
