// 씬북+ · 만화 · 웹툰인데 AI가 칸을 제대로 안 썼을 때 (65차)
// 받은 답 안에 재료가 있으면 그걸로 칸을 되살립니다. AI에 다시 묻지 않고, 없는 장면을 지어내지 않습니다.
// - 다른 모양으로 적은 칸: panel_1 · panel1 …, 글 안의 'Panel 1: …', pages 여러 장
// - 삽화처럼 따로 적은 장면 여럿: 이야기 순서대로 칸으로 묶음
// - 1칸짜리만 줄줄이 온 것: 이웃끼리 묶어 2~4칸으로(사용자가 장수를 정했으면 그 장수는 지킴)
// 되살릴 수 없으면 그대로 돌려주고, 부르는 쪽이 그리지 않고 알립니다(뜻하지 않은 삽화에 안라스를 쓰지 않음).
import { settingTags } from './place-words.mjs';
import { plusPageShape } from './page-shape.mjs';
import { pageFormat, cutMode } from '../comic.mjs';
import { exactCount } from './scene-count.mjs';

const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value),clean=value=>typeof value==='string'?value.trim():'';
const panelsOf=raw=>(plusPageShape(raw)?.panels??[]).filter(p=>typeof p==='string'?p.trim():clean(p?.text));
// panel1 · panel_2 · "Panel 1" 열쇠
function keyed(raw){
    const own=Object.keys(raw).map(k=>[k,Number(k.match(/^panel[\s_-]*(\d+)$/i)?.[1]??NaN)]).filter(([,n])=>Number.isFinite(n)).sort((a,b)=>a[1]-b[1]);if(own.length<2)return raw;
    const rest={...raw};for(const [k]of own)delete rest[k];return{...rest,panels:own.map(([k])=>raw[k])};
}
// 'Panel 1: … Panel 2: …' 또는 'First panel: …'처럼 한 글에 적은 칸
const MARK=/(?:^|[\s.,;\n])(?:panel\s*(?:#\s*)?(\d)|(first|second|third|fourth|fifth|sixth)\s+panel|(\d)\s*(?:번째\s*)?칸)\s*(?:\([^)]{0,40}\))?\s*[:：.\-–—]\s*/gi;
const ORDER=['first','second','third','fourth','fifth','sixth'];
function written(raw){
    for(const key of ['prompt','layout','camera']){
        const text=clean(raw[key]),marks=[...text.matchAll(MARK)],no=m=>m[1]?+m[1]:m[3]?+m[3]:ORDER.indexOf(m[2].toLowerCase())+1;
        if(marks.length<2||!marks.every((m,i)=>no(m)===i+1))continue;
        const panels=marks.map((m,i)=>({text:text.slice(m.index+m[0].length,marks[i+1]?.index??text.length).replace(/^[\s,.;]+|[\s,.;]+$/g,'')}));if(!panels.every(p=>p.text))continue;
        // 인물은 이름이 적힌 칸에. 어느 칸에도 이름이 없으면 모든 칸에(같은 사람이 칸마다 나옴)
        const cast=(Array.isArray(raw.characters)?raw.characters:[]).filter(c=>object(c)||clean(c)),nameOf=c=>clean(typeof c==='string'?c:c.name),hit=c=>panels.filter(p=>nameOf(c)&&p.text.toLowerCase().includes(nameOf(c).toLowerCase()));
        for(const p of panels)p.characters=cast.filter(c=>!hit(c).length||hit(c).includes(p)).map(c=>typeof c==='string'?c:{...c});
        const shared=text.slice(0,marks[0].index).replace(/[\s,.;]+$/,'');return{...raw,...(key==='prompt'?{prompt:shared}:{[key]:''}),characters:[],panels};
    }
    return raw;
}
// 삽화 모양의 장면 하나 → 칸 하나
const onePanel=raw=>({text:[clean(raw.camera),clean(raw.prompt)].filter(Boolean).join(', '),characters:Array.isArray(raw.characters)?raw.characters:[],...(raw.evidence?{quote:raw.evidence}:{}),...(raw.blocks?{blocks:raw.blocks}:Number.isInteger(Number(raw.after))&&Number(raw.after)>0?{blocks:[Number(raw.after)]}:{})});
const place=raw=>settingTags(clean(raw.prompt)).join(', ');
// 이웃한 장면들을 한 장으로. 배경이 다른 칸은 칸 글에 자기 배경을 적습니다.
function join(group,lists){
    const [first]=group,home=place(first),from=group.map(r=>Number(r.from)).find(Number.isFinite),to=group.map(r=>Number(r.to)).filter(Number.isFinite).at(-1),last=group.at(-1);
    const panels=group.flatMap((raw,i)=>{const own=place(raw);return lists[i].map(p=>{const panel=typeof p==='string'?{text:p,characters:[]}:{...p};if(i&&own&&own!==home&&!panel.text.includes(own))panel.text=`${own}, ${panel.text}`;return panel;});});
    const {layout:_,grid:__,page:___,pages:____,...rest}=first;
    return{...rest,...(last.evidence?{evidence:last.evidence}:{}),...(last.after!==undefined?{after:last.after}:{}),...(from?{from}:{}),...(to?{to}:{}),prompt:home||clean(first.prompt),camera:'',characters:[],panels};
}
// n개를 2~4개씩(또는 정해진 수로) 이야기 순서대로 나눔
function groups(n,size){
    if(size)return Array.from({length:Math.ceil(n/size)},(_,i)=>Math.min(size,n-i*size));
    const pages=Math.ceil(n/4),base=Math.floor(n/pages),more=n%pages;return Array.from({length:pages},(_,i)=>base+(i<more?1:0));
}
/**
 * AI가 쓴 장면 목록을 만화 · 웹툰으로 읽을 수 있게 다듬습니다. existing이 있으면(고쳐 쓰기) 장면 수는 바꾸지 않습니다.
 */
export function plusRescue(scenes,config,{existing=[]}={}){
    if(pageFormat(config)==='single'||!Array.isArray(scenes))return scenes;
    const keep=!!existing.length||!!config.plusFocus,exact=config.plusEpisode?.count||exactCount(config)||0,size=config.panelCount>=2?Math.min(4,config.panelCount):0;
    let list=scenes.flatMap(raw=>{
        if(!object(raw))return[raw];
        if(!keep&&Array.isArray(raw.pages)&&raw.pages.length>1&&raw.pages.every(p=>object(p)&&panelsOf(p).length)&&!panelsOf({...raw,pages:undefined}).length){const {pages,...rest}=raw;return pages.map((p,i)=>({...rest,...(i?{link:undefined}:{}),...p}));}
        const own=keyed(raw);return[panelsOf(own).length?own:written(own)];
    });
    if(keep||config.maxScenes===1&&list.length<2)return list;
    const count=raw=>object(raw)?panelsOf(raw).length:0,flat=raw=>object(raw)&&!count(raw)&&!!(clean(raw.prompt)||clean(raw.camera))&&(Array.isArray(raw.characters)?raw.characters.length:0)+clean(raw.prompt).length>0;
    // 칸이 하나도 없는 답: 장면 여럿이면 칸으로 묶음. 칸 있는 장과 섞여 왔으면 그 장들은 그대로 두고, 칸 없는 이웃이 둘 이상일 때만.
    const out=[];let run=[];
    const close=(lists)=>{
        if(!run.length)return;const panels=run.map(lists);
        if(run.length===1)out.push(run[0]);
        else{const least=exact?Math.min(run.length,Math.max(1,exact-(list.length-run.length))):0;let plan=groups(run.length,size);if(least&&plan.length<least)plan=Array.from({length:least},(_,i)=>Math.floor(run.length/least)+(i<run.length%least?1:0));let at=0;for(const n of plan){out.push(n>1?join(run.slice(at,at+n),panels.slice(at,at+n)):run[at]);at+=n;}}
        run=[];
    };
    const sift=(test,lists)=>{out.length=0;run=[];for(const raw of list){if(test(raw))run.push(raw);else{close(lists);out.push(raw);}}close(lists);list=[...out];};
    sift(flat,raw=>[onePanel(raw)]);
    // 여러 장이 모두 1칸이면 묶음. 2칸 이상인 장이 하나라도 있으면 AI가 골라 쓴 1칸으로 봅니다.
    if(list.length>1&&list.every(raw=>count(raw)===1))sift(raw=>count(raw)===1,raw=>{const shaped=plusPageShape(raw);return shaped.panels.filter(p=>typeof p==='string'||clean(p?.text));});
    return list;
}
export const NO_PANELS='만화 · 웹툰 칸이 없어 그리지 않았습니다(삽화로 바꿔 그리지 않음)';
// 새로 쓴 장면이 만화 · 웹툰 요청인데 칸이 없으면 쓰지 않습니다.
export function needPanels(page,config){if(!page&&pageFormat(config)!=='single'&&!config.plusFocus)throw new Error(NO_PANELS);}
