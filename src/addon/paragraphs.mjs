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
    if(before?.length===blocks.length&&before.find(b=>b.index===anchor?.index)?.content===anchor?.quote/* 1.3.0 그림은 번호가 다르므로 글로만 */&&!hits.some(b=>b.index===anchor?.index))hits=hits.filter(b=>before.find(x=>x.index===b.index)?.content!==b.content);
    return hits.length?hits.reduce((a,b)=>Math.abs(b.index-anchor.index)<Math.abs(a.index-anchor.index)?b:a):undefined;
}
