import { el, button, field, modal } from './ui.mjs';
// One row per bubble, top to bottom: a look at the bubble and the line that goes in it.
// `spare` are lines of the reply that found no bubble, shown so they can be copied in.
export function bubbleEditor({canvas,boxes,texts,spare=[],onSave}){
    const {dialog,body}=modal('말풍선 대사','말풍선마다 들어갈 대사를 고칩니다. 비워 두면 그 말풍선은 빈 채로 둡니다.');
    const list=el('div','ap2-bubble-list'),inputs=[];
    for(const [i,box] of boxes.entries()){
        const row=el('div','ap2-bubble-row'),peek=el('canvas','ap2-bubble-peek'),pad=8;
        const x=Math.max(0,box.x0-pad),y=Math.max(0,box.y0-pad),w=Math.min(canvas.width,box.x1+pad)-x,h=Math.min(canvas.height,box.y1+pad)-y;
        peek.width=w;peek.height=h;peek.getContext('2d').drawImage(canvas,x,y,w,h,0,0,w,h);
        const input=field(`말풍선 ${i+1}`,texts[i]??'',{multiline:true,rows:2});inputs.push(input);
        row.append(peek,input.wrap);list.append(row);
    }
    body.append(list);
    if(spare.length){const left=el('div','ap2-bubble-spare');left.append(el('p','ap2-muted','말풍선을 찾지 못한 대사'),...spare.map(text=>el('p','',text)));body.append(left);}
    const footer=el('footer','ap2-footer'),save=button('적용',async()=>{
        save.disabled=true;
        try{await onSave(inputs.map(input=>input.read().replace(/\s+/g,' ').trim()));dialog.close();}finally{save.disabled=false;}
    },true);
    footer.append(button('취소',()=>dialog.close()),save);dialog.append(footer);
    return dialog;
}
