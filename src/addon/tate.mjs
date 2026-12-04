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
// 말풍선에 들어가는 가장 큰 글자 크기와 세로 줄들. 오른쪽 줄이 첫 줄입니다.
export function plusFitV(ctx,inside,text,font,largest,smallest){
    const {cx,cy,top,bottom}=columns(inside),{w}=inside,tokens=plusWords(text);
    const attempt=size=>{
        const colWidth=size*GAP,pad=Math.max(3,size*.45),measure=value=>tall(value,size);
        for(let count=1;count<=8;count++){
            const right=cx+count*colWidth/2;if(right>w||right-count*colWidth<0)break;
            const room=k=>{
                let half=Infinity;
                for(let x=Math.floor(right-(k+1)*colWidth);x<Math.ceil(right-k*colWidth);x++){if(top[x]<0)return 0;half=Math.min(half,cy-top[x],bottom[x]-cy);}
                return Math.max(0,half*2-pad*2);
            };
            let lines=wrap(tokens,measure,room,count);if(!lines)continue;
            // 줄 수는 그대로 두고 길이를 고르게
            let low=Math.max(...tokens.map(t=>measure(plusJoin('',t)))),high=Math.max(...lines.map(measure));
            for(let i=0;i<7&&high-low>2;i++){const mid=(low+high)/2,tried=wrap(tokens,measure,room,count,mid);if(tried){lines=tried;high=mid;}else low=mid;}
            return{vertical:true,size,colWidth,lines,cx,cy,long:Math.max(...lines.map(measure))};
        }
        return null;
    };
    for(let size=largest;size>=smallest;size-=Math.max(1,size*.06)){const done=attempt(Math.round(size));if(done)return done;}
    return{...(attempt(smallest)??{vertical:true,size:smallest,colWidth:smallest*GAP,lines:[text],cx,cy,long:tall(text,smallest)}),loose:true};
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
    const tokens=plusWords(text),measure=value=>tall(value,size),colWidth=size*GAP;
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
