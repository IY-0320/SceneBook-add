// 씬북+ · 일본어 대사 세로쓰기
// 일본 만화처럼 일본어(가나가 든) 대사는 말풍선 안에 세로로, 오른쪽 줄부터 왼쪽으로 써넣습니다.
// 한국어 · 영어 · 중국어(가나 없음)는 원본처럼 가로쓰기입니다. 한국어로 바꾼 대사도 가로로 들어갑니다.
// lettering.mjs의 letter()가 [add] 줄로 이 파일의 plusTate · plusFitV · plusDrawV · plusOwnV를 부릅니다.
import { plusWords, plusJoin } from './cjk-wrap.mjs';

const KANA=/[぀-ヿㇰ-ㇿｦ-ﾟ]/,HANGUL=/[가-힣ᄀ-ᇿ㄰-㆏]/;
export const plusTate=text=>KANA.test(String(text??''))&&!HANGUL.test(String(text??''));

// 세로로 쓸 때 90도 돌려 그리는 글자(장음 · 물결 · 줄임표 · 괄호 등)
const TURN=/[ー－—―‐\-~〜～…‥「」『』（）()【】〈〉《》〔〕［］\[\]＜＞<>＝=：:；;]/;
// 칸 오른쪽 위로 붙는 문장부호, 조금 오른쪽 위로 가는 작은 가나
const CORNER=/[、。，．,.]/,SMALL=/[ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ]/;
const STEP=1.04,GAP=1.32;

// 말 덩어리로 묶은 조각. 1: 문장부호 뒤와 띄어쓰기에서만 끊음, 2: 그에 더해 히라가나 다음에 한자 · 가타카나가 올 때, 3: 글자마다.
// (작은 말풍선 대신 그리는 새 타원 plusOwnV에서 씀. 말풍선 안 줄 나누기는 아래 breakCost 점수로 고름)
const NOSPACE='\u2060',BREAK_AFTER=/[、。，．,.!?！？…‥」』）)】〉》〕\s]/;
const HIRA=/[\u3041-\u309f]/,KATA=/[\u30a1-\u30ff\uff66-\uff9f]/,KANJI=/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff々〆]/;
export function plusPhrases(text,level){
    const tokens=plusWords(text);if(level>=3)return tokens;
    const out=[];
    for(const token of tokens){
        if(!token.startsWith(NOSPACE)||!out.length){out.push(token);continue;}
        const prev=out[out.length-1],bare=token.slice(1),last=[...prev].at(-1),first=[...bare][0];
        const open=BREAK_AFTER.test(last)||(level===2&&HIRA.test(last)&&(KANJI.test(first)||KATA.test(first)));
        if(open)out.push(token);else out[out.length-1]=prev+bare;
    }
    return out;
}

// 글자 수로 재는 세로 길이(띄어쓰기는 반 칸)
const chars=text=>[...String(text)];
const tall=(text,size)=>chars(text).reduce((sum,ch)=>sum+(ch===' '?.5:1),0)*size*STEP;
function wrap(tokens,measure,limit,count,cap=Infinity){
    const lines=[];let line='';
    for(const token of tokens){
        const max=Math.min(cap,limit(lines.length)),next=plusJoin(line,token);
        if(measure(next)<=max){line=next;continue;}
        if(!line||lines.length+1>=count)return null;
        lines.push(line);line=plusJoin('',token);
        if(measure(line)>Math.min(cap,limit(lines.length)))return null;
    }
    if(line)lines.push(line);
    return lines.length<=count?lines:null;
}
// 말풍선 안 세로 줄마다 가운데(cy)에서 위아래로 쓸 수 있는 길이
function columns(inside){
    const {w,h,mask}=inside,xs=[],ys=[];
    for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2)if(mask[y*w+x]){xs.push(x);ys.push(y);}
    xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);
    const cx=xs[xs.length>>1],cy=ys[ys.length>>1],top=new Int32Array(w).fill(-1),bottom=new Int32Array(w).fill(-1);
    for(let x=0;x<w;x++){
        if(!mask[cy*w+x])continue;
        let t=cy,b=cy;while(t>0&&mask[(t-1)*w+x])t--;while(b<h-1&&mask[(b+1)*w+x])b++;
        top[x]=t;bottom[x]=b;
    }
    return{cx,cy,top,bottom};
}
// 「ね。……」처럼 앞 글자에 붙은 말줄임표를 따로 떼어 둡니다(줄이 넘치면 「……」가 혼자 한 줄로 갈 수 있게).
function splitDots(tokens){
    return tokens.flatMap(token=>{
        const glued=token.startsWith(NOSPACE),bare=glued?token.slice(1):token,at=bare.search(DOTS);
        return at>0?[(glued?NOSPACE:'')+bare.slice(0,at),NOSPACE+bare.slice(at)]:[token];
    });
}
// 끊는 자리의 어색한 정도: 띄어쓰기 · 문장부호 뒤 0, 히라가나 다음 한자 · 가타카나(말 덩어리 사이) 0.3,
// 한자 · 가타카나 다음 히라가나(焼|いて) 3, 히라가나 사이(いってらっ|しゃい) 5, 작은 가나 뒤 6, 가타카나 · 한자 묶음 안 8
// 종조사(から|ね。처럼 문장 끝 ね · よ 등)는 앞말과 한 세트라 떼지 않음 9. 「……」 앞은 줄이 넘칠 때 떨어져도 됨 0.5.
const ENDING=/^[ねよなわぞさか][、。，．,.!?！？…‥〜～ー]*$/,DOTS=/[…‥・.]{2,}/;
function breakCost(prev,token,last_){
    if(!token.startsWith(NOSPACE))return 0;
    const bare=token.slice(1),last=[...prev].at(-1),first=[...bare][0];
    if(DOTS.test(bare.slice(0,2)))return .5;
    if(ENDING.test(bare)&&(last_||/[、。，．,.!?！？…‥〜～]/.test(bare))&&HIRA.test(last))return 9;
    if(BREAK_AFTER.test(last))return 0;
    if(SMALL.test(last))return 6; /* 待っ|て처럼 작은 가나 뒤 */
    if(HIRA.test(last))return KANJI.test(first)||KATA.test(first)?.3:HIRA.test(first)?5:2;
    if((KANJI.test(last)||KATA.test(last))&&HIRA.test(first))return 3;
    if((KATA.test(last)&&KATA.test(first))||(KANJI.test(last)&&KANJI.test(first)))return 8;
    return 4;
}
// 말풍선에 들어가는 세로 줄들. 글자 크기와 끊는 자리의 어색함을 함께 따져 가장 나은 것을 고릅니다
// (어색함 1점마다 글자 크기 6%만큼 손해로 셈). 오른쪽 줄이 첫 줄입니다.
export function plusFitV(ctx,inside,text,font,largest,smallest){
    const {cx,cy,top,bottom}=columns(inside),{w}=inside,tokens=splitDots(plusWords(text)),n=tokens.length;
    if(!n)return null;
    const pen=tokens.map((token,j)=>j?breakCost(tokens[j-1],token,j===n-1):0);
    // unit[i][j]: i~j-1 조각을 한 줄로 이었을 때 글자 크기 1 기준 길이
    const unit=tokens.map((_,i)=>{const row=new Float64Array(n+1);let line='';for(let j=i;j<n;j++){line=plusJoin(line,tokens[j]);row[j+1]=tall(line,1);}return row;});
    const text_=(i,j)=>tokens.slice(i,j).reduce(plusJoin,'');
    const layout=(size,count,room)=>{
        const cost=Array.from({length:count+1},()=>new Float64Array(n+1).fill(Infinity)),from=Array.from({length:count+1},()=>new Int32Array(n+1).fill(-1));
        cost[0][0]=0;
        for(let k=0;k<count;k++){const r=room(k);for(let i=0;i<n;i++){if(cost[k][i]===Infinity)continue;
            for(let j=i+1;j<=n;j++){if(unit[i][j]*size>r)break;const v=cost[k][i]+(j<n?pen[j]:0);if(v<cost[k+1][j]){cost[k+1][j]=v;from[k+1][j]=i;}}}}
        if(cost[count][n]===Infinity)return null;
        const lines=[];for(let k=count,j=n;k>0;k--){const i=from[k][j];lines.unshift(text_(i,j));j=i;}
        return{lines,penalty:cost[count][n]};
    };
    let best=null;
    for(let s=largest;s>=smallest;s-=Math.max(1,s*.06)){
        const size=Math.round(s);if(best&&size<=best.score)break;
        const colWidth=size*GAP,pad=Math.max(3,size*.45);
        for(let count=1;count<=8;count++){
            const right=cx+count*colWidth/2;if(right>w||right-count*colWidth<0)break;
            const room=k=>{
                let half=Infinity;
                for(let x=Math.floor(right-(k+1)*colWidth);x<Math.ceil(right-k*colWidth);x++){if(top[x]<0)return 0;half=Math.min(half,cy-top[x],bottom[x]-cy);}
                return Math.max(0,half*2-pad*2);
            };
            const done=layout(size,count,room);if(!done)continue;
            const score=size*(1-.06*done.penalty-.01*count);
            if(!best||score>best.score)best={score,vertical:true,size,colWidth,lines:done.lines,cx,cy,long:Math.max(...done.lines.map(line=>tall(line,size)))};
        }
    }
    if(best)return best;
    return{vertical:true,size:smallest,colWidth:smallest*GAP,lines:[text],cx,cy,long:tall(text,smallest),loose:true};
}
// 세로 줄들을 그림. (x0,y0)은 말풍선 안쪽 영역의 왼쪽 위, placed.cx·cy는 그 안의 가운데.
export function plusDrawV(ctx,x0,y0,placed,font,colour){
    const {size,colWidth,lines,long}=placed,n=lines.length,right=x0+placed.cx+n*colWidth/2,start=y0+placed.cy-long/2;
    ctx.save();ctx.font=`${font.weight} ${size}px ${font.family}`;ctx.fillStyle=colour;ctx.textAlign='center';ctx.textBaseline='middle';
    for(const [k,line] of lines.entries()){
        const x=right-(k+.5)*colWidth;let y=start;
        for(const ch of chars(line)){
            if(ch===' '){y+=size*STEP*.5;continue;}
            const cy=y+size*STEP/2;
            if(TURN.test(ch)){ctx.save();ctx.translate(x,cy);ctx.rotate(Math.PI/2);ctx.fillText(ch,0,0);ctx.restore();}
            else if(CORNER.test(ch))ctx.fillText(ch,x+size*.55,cy-size*.55);
            else if(SMALL.test(ch))ctx.fillText(ch,x+size*.1,cy-size*.1);
            else ctx.fillText(ch,x,cy);
            y+=size*STEP;
        }
    }
    ctx.restore();
}
// 원래 말풍선이 너무 작거나 못 찾았을 때: 세로 대사에 맞는 타원을 새로 그리고 그 안에 씀.
export function plusOwnV(ctx,box,inside,text,font,size,W,H){
    const measure=value=>tall(value,size),colWidth=size*GAP,grouped=plusPhrases(text,2),tokens=Math.max(...grouped.map(t=>chars(t).length))<=10?grouped:plusPhrases(text,3);
    const widest=Math.max(...tokens.map(t=>measure(plusJoin('',t)))),whole=measure(tokens.reduce(plusJoin,''));
    // 세로 대사는 위아래로 긴 타원이 자연스러움: 높이가 너비의 1.5배쯤인 나눔을 고름
    let best=null;
    for(let limit=widest;limit<=whole+1;limit+=Math.max(4,size*.5)){
        const lines=wrap(tokens,measure,()=>limit,12);if(!lines)continue;
        const w=lines.length*colWidth,h=Math.max(...lines.map(measure)),off=Math.abs(Math.log(h/w/1.5))+(h>H*.7?2:0);
        if(!best||off<best.off)best={lines,w,h,off};
    }
    best??={lines:[text],w:colWidth,h:whole};
    const rx=Math.min(W/2-4,Math.max(best.w/2*1.42+size*.3,(box.x1-box.x0)/2+3)),ry=Math.min(H/2-4,Math.max(best.h/2*1.42+size*.3,(box.y1-box.y0)/2+3));
    const cx=Math.min(W-rx-4,Math.max(rx+4,(box.x0+box.x1)/2)),cy=Math.min(H-ry-4,Math.max(ry+4,(box.y0+box.y1)/2));
    const paper=inside?.paper??[255,255,255],dark=paper[0]*.299+paper[1]*.587+paper[2]*.114<110;
    ctx.save();ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);
    ctx.fillStyle=`rgb(${paper.map(Math.round).join(',')})`;ctx.fill();ctx.lineWidth=Math.max(2,W*.0035);ctx.strokeStyle=dark?'#f4f4f4':'#141414';ctx.stroke();ctx.restore();
    plusDrawV(ctx,0,0,{size,colWidth,lines:best.lines,cx,cy,long:best.h},font,dark?'#f4f4f4':'#141414');
    return{size,lines:best.lines.length,loose:false,redrawn:true,vertical:true};
}
