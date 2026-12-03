// 씬북+ · 문단 나누기 보정
// 원본은 따옴표(“ 「 『 ")가 열린 채 빈 줄을 만나면 대사가 이어진다고 보고 문단을 나누지 않습니다.
// AI 답변은 “…" 처럼 짝이 안 맞는 따옴표가 흔해서, 그 뒤 글 전체가 한 문단으로 묶이고 삽화가 맨 끝에 붙었습니다.
// 그래서 빈 줄에서는 다음 문단에 그 따옴표를 닫는 글자가 있을 때만 대사가 이어진다고 봅니다.
// rest: 빈 줄 다음부터의 글, close: 기다리는 닫는 따옴표.
const OPEN={'”':'“','」':'「','』':'『'};
export function quoteContinues(rest,close){
    const next=String(rest??'').split(/\n[ \t]*\n/)[0];
    if(close==='"')return (next.match(/"/g)??[]).length%2===1;
    const at=next.indexOf(close);if(at<0)return false;
    // 닫기 전에 같은 여는 따옴표가 또 나오면 새 대사입니다.
    return !next.slice(0,at).includes(OPEN[close]);
}
