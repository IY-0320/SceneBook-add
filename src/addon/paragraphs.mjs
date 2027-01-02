// 씬북+ · 문단 나누기 보정
// 원본은 따옴표(“ 「 『 ")가 열린 채 빈 줄을 만나면 대사가 이어진다고 보고 문단을 나누지 않습니다.
// AI 답변은 “…" 처럼 짝이 안 맞는 따옴표가 흔해서, 그 뒤 글 전체가 한 문단으로 묶이고 삽화가 맨 끝에 붙었습니다.
// 그래서 빈 줄에서는 다음 문단에 그 따옴표를 닫는 글자가 있을 때만 대사가 이어진다고 봅니다.
// rest: 빈 줄 다음부터의 글, close: 기다리는 닫는 따옴표.
const OPEN={'”':'“','」':'「','』':'『'};
let legacy=false;
export function quoteContinues(rest,close){
    if(legacy)return true; /* 1.3.0 방식: 열린 따옴표는 빈 줄을 넘어 이어짐 */
    const next=String(rest??'').split(/\n[ \t]*\n/)[0];
    if(close==='"')return (next.match(/"/g)??[]).length%2===1;
    const at=next.indexOf(close);if(at<0)return false;
    // 닫기 전에 같은 여는 따옴표가 또 나오면 새 대사입니다.
    return !next.slice(0,at).includes(OPEN[close]);
}

// 1.3.0 방식(이 보정 없이)으로 센 값. 1.3.0 때 만든 그림 자리는 그때 방식의 문단 번호를 기억하므로,
// 화면에 붙일 때 문단 순서로 찾는 마지막 단계에서 이 값도 함께 봅니다.
export function legacyCount(count){legacy=true;try{return count();}finally{legacy=false;}}

// 그림 자리(anchor)와 글이 똑같은 문단. 「……」처럼 여럿이면 원래 번호에 가장 가까운 것 (50차)
// before: 고치기 전 문단들. 문단 수가 그대로면, 원래부터 그 글이던 다른 문단은 빼고 봅니다(고친 문단이 바로 그림 자리인 경우).
export function plusNearest(blocks,anchor,before=null){
    let hits=anchor?.quote?blocks.filter(b=>b.content===anchor.quote):[];
    /* 같은 글의 문단 수가 그대로면 몇 번째 것인지로 (70차: 앞에 글을 끼워 넣으면 둘째 「……」의 그림이 첫째로 가던 것) */
    const was=hits.length>1&&before?before.filter(b=>b.content===anchor.quote):[],at=was.findIndex(b=>b.index===anchor.index);if(at>=0&&was.length===hits.length)return hits[at];
    if(before?.length===blocks.length&&before.find(b=>b.index===anchor?.index)?.content===anchor?.quote/* 1.3.0 그림은 번호가 다르므로 글로만 */&&!hits.some(b=>b.index===anchor?.index))hits=hits.filter(b=>before.find(x=>x.index===b.index)?.content!==b.content);
    return hits.length?hits.reduce((a,b)=>Math.abs(b.index-anchor.index)<Math.abs(a.index-anchor.index)?b:a):undefined;
}

// 코드 블록을 여는 줄인지 (51차). 한 줄 상태창 ```🕒 12:00``` 이나 닫는 줄이 없는 ``` 은 화면에서도 코드 블록이 아닌데,
// 예전에는 그 뒤 글 전체를 코드로 보아 삽화 지시를 못 읽고 문단도 세지 못했습니다. rest: 다음 줄부터의 글
export function plusFence(line,rest){
    const m=String(line).match(/^\s*(`{3,}|~{3,})(.*)$/);if(!m)return false;
    if(legacy)return true;
    if(m[1][0]==='`'&&m[2].includes('`'))return false;
    return new RegExp(`(?:^|\\n)[ \\t]*${m[1][0]}{${m[1].length},}`).test(rest);
}

// 51차 전에는 한 줄 상태창 뒤의 글을 세지 못해, 그런 답변의 그림 자리는 '답변 전체'이거나 번호가 어긋나 있습니다.
// 글이 같은 문단을 찾아 번호를 고치고, 답변 전체를 가리키던 것은 예전처럼 답변 아래에 둡니다. 상태창이 없는 답변은 그대로입니다.
// blocks: 지금 방식의 문단들(또는 돌려주는 함수)
export function plusOldAnchor(anchor,source,blocks){
    if(!anchor?.quote||!/^\s*(?:`{3}|~{3})/m.test(source))return anchor;
    const list=typeof blocks==='function'?blocks():blocks;
    if(list.find(b=>b.index===anchor.index)?.content===anchor.quote)return anchor;
    const same=plusNearest(list,anchor);if(same)return{...anchor,index:same.index};
    const flat=t=>String(t).replace(/\r\n?/g,'\n').trim();
    return flat(anchor.quote)===flat(source)&&list.length>1?{index:0,quote:''}:anchor;
}
