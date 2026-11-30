import { el, button, field, modal } from './ui.mjs';
import { EFFECT_FONTS } from './lettering.mjs';
const peekAt=(canvas,box)=>{
    const peek=el('canvas','ap2-bubble-peek'),pad=8,x=Math.max(0,box.x0-pad),y=Math.max(0,box.y0-pad),w=Math.min(canvas.width,box.x1+pad)-x,h=Math.min(canvas.height,box.y1+pad)-y;
    peek.width=w;peek.height=h;peek.getContext('2d').drawImage(canvas,x,y,w,h,0,0,w,h);return peek;
};
// One row per bubble, top to bottom: a look at the bubble and the line that goes in it.
// Below them, lettering found outside the bubbles: each is left as drawn unless a word is
// typed for it or it is set to be wiped. `spare` are lines that found no bubble.
export function bubbleEditor({canvas,boxes,texts,spare=[],marks=[],effects=[],onSave}){
    const {dialog,body}=modal('말풍선 · 효과음','말풍선마다 들어갈 대사를 고칩니다. 비워 두면 그 말풍선은 빈 채로 둡니다.');
    const list=el('div','ap2-bubble-list'),inputs=[];
    for(const [i,box] of boxes.entries()){
        const row=el('div','ap2-bubble-row'),input=field(`말풍선 ${i+1}`,texts[i]??'',{multiline:true,rows:2});inputs.push(input);
        row.append(peekAt(canvas,box),input.wrap);list.append(row);
    }
    if(boxes.length)body.append(list);
    if(spare.length){const left=el('div','ap2-bubble-spare');left.append(el('p','ap2-muted','말풍선을 찾지 못한 대사'),...spare.map(text=>el('p','',text)));body.append(left);}
    const sounds=[];let named=null;
    if(marks.length){
        const part=el('div','ap2-bubble-spare'),rows=el('div','ap2-bubble-list');
        part.append(el('p','ap2-muted','말풍선 밖에서 찾은 글자입니다. 손대지 않으면 그림 그대로 둡니다. 글자를 적으면 그 자리를 지우고 손글씨로 다시 쓰고, 지우기만 켜면 지우기만 합니다. 글자가 아닌 것이 잡혔으면 그냥 두세요.'),rows);
        // One name for every effect set to 직접 입력: a face installed on this device.
        named=field('직접 입력 글꼴 이름',effects.find(e=>e?.named)?.named??'',{placeholder:'기기에 설치된 글꼴 이름',help:'글씨에서 직접 입력을 고른 효과음에 씁니다. 이 기기에 설치된 글꼴만 쓸 수 있습니다.'});
        for(const [i,box] of marks.entries()){
            const row=el('div','ap2-bubble-row'),side=el('div','ap2-bubble-effect');
            const word=field(`효과음 후보 ${i+1}`,effects[i]?.text??'',{placeholder:'예: 훌쩍'}),wipe=field('지우기만',!!effects[i]?.erase&&!effects[i]?.text,{type:'checkbox'});
            // A new word takes the face chosen last in this window.
            const face=field('글씨',effects[i]?.face??EFFECT_FONTS[0][0],{choices:EFFECT_FONTS.map(([id,label])=>[id,label])});
            face.input.addEventListener('change',()=>{for(const other of sounds)if(!other.word.read().trim())other.face.input.value=face.read();});
            word.input.maxLength=8;side.append(word.wrap,face.wrap,wipe.wrap);row.append(peekAt(canvas,box),side);rows.append(row);sounds.push({word,wipe,face});
        }
        part.append(named.wrap);const showName=()=>{named.wrap.hidden=!sounds.some(s=>s.face.read()==='custom');};
        for(const s of sounds)s.face.input.addEventListener('change',showName);showName();
        body.append(part);
    }
    const footer=el('footer','ap2-footer'),save=button('적용',async()=>{
        save.disabled=true;
        try{
            await onSave(inputs.map(input=>input.read().replace(/\s+/g,' ').trim()),sounds.map(({word,wipe,face})=>{const text=word.read().replace(/\s+/g,'').slice(0,8);return text?{text,face:face.read(),...(face.read()==='custom'?{named:named.read().trim()}:{})}:wipe.read()?{erase:true}:{};}));
            dialog.close();
        }finally{save.disabled=false;}
    },true);
    footer.append(button('취소',()=>dialog.close()),save);dialog.append(footer);
    return dialog;
}
