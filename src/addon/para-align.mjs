// 씬북+ · 원문 문단 ↔ 화면 문단 짝 맞추기
// 번역 확장 등으로 화면 글이 원문과 달라지면 문단 수도 달라질 수 있습니다(번역기가 문단을 합치거나 나눔).
// 그럴 때 문단 길이(전체에서 차지하는 비율) · 대사 수 · 물음표/느낌표로 1:1 · 2:1 · 1:2 … 짝을 찾습니다.
// (사용자 저장소 Tap-Original '문단 터치: 원문/번역문 보기'의 방식을 씬북+에 맞게 다시 씀)

const plain=text=>String(text??'').normalize('NFC').replace(/\s+/g,'');
const count=(text,re)=>(String(text??'').match(re)||[]).length;
// 대사 수: 여는 따옴표(「 『 “ «) + 곧은 따옴표 쌍.
const quotes=text=>count(text,/[「『“«]/g)+Math.floor(count(text,/"/g)/2);
const marks=text=>count(text,/[?？!！]/g);

function features(texts){
    const lengths=texts.map(t=>Math.max(1,plain(t).length)),total=lengths.reduce((a,b)=>a+b,0)||1;
    return texts.map((t,i)=>({share:lengths[i]/total,quotes:quotes(t),marks:marks(t)}));
}
// 앞에서부터 더한 값: 묶음의 합을 뺄셈 한 번으로 구합니다(문단이 많은 답변도 빠르게).
const running=(list,key)=>{const out=new Float64Array(list.length+1);for(let i=0;i<list.length;i++)out[i+1]=out[i]+list[i][key];return out;};
const totals=list=>({share:running(list,'share'),quotes:running(list,'quotes'),marks:running(list,'marks')});
// 두 묶음이 같은 내용일수록 0에 가깝습니다.
function groupCost(src,i,a,dst,j,b){
    const ps=src.share[i+a]-src.share[i],pd=dst.share[j+b]-dst.share[j];
    const qs=src.quotes[i+a]-src.quotes[i],qd=dst.quotes[j+b]-dst.quotes[j],ms=src.marks[i+a]-src.marks[i],md=dst.marks[j+b]-dst.marks[j];
    return Math.abs(Math.log((ps+.004)/(pd+.004)))+.5*Math.abs(qs-qd)/(qs+qd+1)+.25*Math.abs(ms-md)/(ms+md+1);
}
// [원문 몇 개, 화면 몇 개, 덧붙는 값]. 1:1이 가장 흔하고, 합치기 · 나누기는 조금 비쌉니다.
const MOVES=[[1,1,0],[2,1,.3],[1,2,.3],[3,1,.55],[1,3,.55],[2,2,.45]];
// 한쪽에만 있는 문단(번역기가 붙인 안내 줄, 빠진 문단 등): 길수록 비쌉니다.
const SKIP=share=>1.4+25*share;

// src · dst: 문단 글 목록. 돌려주는 값:
//   toShown[i]: 원문 i번째(0부터)가 들어간 화면 문단 중 마지막 것(그림은 그 뒤), 화면에 짝이 없으면 바로 앞 화면 문단, 없으면 -1
//   toSource[j]: 화면 j번째와 짝인 원문 문단 번호 목록(0부터). 짝이 없으면 바로 앞 짝의 원문.
//   cost: 묶음 하나당 평균 비용(작을수록 잘 맞음)
export function alignParagraphs(src,dst){
    const n=src.length,m=dst.length;if(!n||!m)return null;
    const S=features(src),D=features(dst),ST=totals(S),DT=totals(D),INF=1e9;
    const best=Array.from({length:n+1},()=>new Float64Array(m+1).fill(INF)),from=Array.from({length:n+1},()=>new Array(m+1));
    best[0][0]=0;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
        const here=best[i][j];if(here>=INF)continue;
        for(const [a,b,extra] of MOVES){
            if(i+a>n||j+b>m)continue;
            const c=here+groupCost(ST,i,a,DT,j,b)+extra;
            if(c<best[i+a][j+b]){best[i+a][j+b]=c;from[i+a][j+b]=[a,b];}
        }
        if(i<n){const c=here+SKIP(S[i].share);if(c<best[i+1][j]){best[i+1][j]=c;from[i+1][j]=[1,0];}}
        if(j<m){const c=here+SKIP(D[j].share);if(c<best[i][j+1]){best[i][j+1]=c;from[i][j+1]=[0,1];}}
    }
    const groups=[];
    for(let i=n,j=m;i>0||j>0;){const [a,b]=from[i][j];groups.unshift({i:i-a,a,j:j-b,b});i-=a;j-=b;}
    const toShown=new Array(n).fill(-1),toSource=new Array(m).fill(null);
    let lastShown=-1,lastSource=[];
    for(const g of groups){
        const sources=Array.from({length:g.a},(_,k)=>g.i+k);
        if(g.b)lastShown=g.j+g.b-1;
        for(const s of sources)toShown[s]=lastShown;
        if(g.a)lastSource=sources;
        for(let k=0;k<g.b;k++)toSource[g.j+k]=lastSource.length?lastSource:null;
    }
    // 앞쪽 화면 문단이 원문과 짝이 없으면 뒤의 첫 짝을 씁니다.
    const first=toSource.find(Boolean)??[0];
    for(let j=0;j<m&&!toSource[j];j++)toSource[j]=first;
    return{toShown,toSource,cost:best[n][m]/groups.length,groups};
}

// 문단 수가 같을 때, 같은 순서끼리 길이 비율이 비슷하면 그대로 짝지어도 됩니다.
export function sameOrder(src,dst){
    if(src.length!==dst.length||!src.length)return false;
    const S=features(src),D=features(dst);
    return S.every((s,i)=>Math.abs(Math.log((s.share+.004)/(D[i].share+.004)))<.9);
}

const lastMaps=new WeakMap();
// 그림 자리: 원문 index번째(1부터) 문단 → 화면 문단(노드). 못 찾으면 null.
export function shownParagraph(nodes,blocks,index){
    if(!(index>0)||!nodes.length||!blocks?.length)return null;
    const src=blocks.map(b=>b.content??b),dst=nodes.map(n=>n.textContent);
    if(sameOrder(src,dst))return nodes[index-1]??null;
    // 한 답변에 그림이 여러 장이면 같은 짝 맞추기를 다시 쓰도록, 이번에 읽은 문단 목록(nodes)에 붙여 둡니다.
    let map=lastMaps.get(nodes);if(map===undefined){map=alignParagraphs(src,dst);lastMaps.set(nodes,map);}
    if(!map||map.cost>2.5)return null;
    const k=map.toShown[Math.min(index,src.length)-1];
    return k>=0?nodes[k]:null;
}
// 화면 문단 번호(0부터) 목록 → 원문 문단 번호(1부터) 목록.
export function sourceIndexes(nodes,blocks,shownIndexes){
    if(!nodes.length||!blocks?.length)return[];
    const src=blocks.map(b=>b.content??b),dst=nodes.map(n=>n.textContent);
    if(sameOrder(src,dst))return[...new Set(shownIndexes)].filter(j=>j<src.length).map(j=>j+1).sort((a,b)=>a-b);
    const map=alignParagraphs(src,dst);if(!map)return[];
    return[...new Set(shownIndexes.flatMap(j=>map.toSource[j]??[]))].map(i=>i+1).sort((a,b)=>a-b);
}
