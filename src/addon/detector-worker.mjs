// 씬북+ · 말풍선 찾기를 따로 도는 일꾼(Web Worker) (70차)
// 모델과 계산기(ONNX)의 메모리는 쓰고 나서도 줄지 않아, 일꾼째로 끝내야 돌려줍니다 → 켜고 끄기는 detector-idle.mjs
let loading=null,last=Promise.resolve();
const session=base=>loading??=(async()=>{
    const ort=await import(new URL('ort.wasm.min.mjs',base).href);
    ort.env.wasm.wasmPaths=base;ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;
    return{ort,model:await ort.InferenceSession.create(new URL('detector.onnx',base).href,{executionProviders:['wasm'],graphOptimizationLevel:'all'})};
})();
async function run({input,side,base}){
    const {ort,model}=await session(base);
    const out=await model.run({images:new ort.Tensor('float32',input,[1,3,side,side]),orig_target_sizes:new ort.Tensor('int64',BigInt64Array.from([BigInt(side),BigInt(side)]),[1,2])});
    return Object.fromEntries(['labels','boxes','scores'].map(name=>[name,{data:out[name].data}]));
}
self.addEventListener('message',({data})=>{
    last=last.then(()=>run(data)).then(out=>self.postMessage({id:data.id,out}),error=>self.postMessage({id:data.id,error:String(error?.message??error)}));
});
self.postMessage({ready:true});
