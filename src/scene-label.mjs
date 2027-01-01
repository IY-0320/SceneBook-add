// Pictures have no titles. Titles stored by earlier versions are never shown.
export function sceneLabel(){
    return '';
}
// A short line that tells one queued or listed picture from another.
export const sceneHint=scene=>sceneLabel(scene)||String(scene?.prompt??'').replace(/\s+/g,' ').trim().slice(0,48);
// What a language model needs of a scene: the title is never part of the image.
export const withoutTitle=scene=>{const {title,...rest}=scene??{};return JSON.parse(JSON.stringify(rest,(key,value)=>['plusLook','plusLink'].includes(key)?undefined:value));/* [add] 씬북+ 인물로 저장용 값은 AI에 안 보냄 */};
