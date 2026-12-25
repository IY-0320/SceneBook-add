// 씬북+ · 그리는 중에 연결이 끊겼을 때, 서버에 완성된 그림 찾기 (51차)
// 폰이 잠들거나 연결이 끊기면 서버는 그림을 끝까지 그려 저장하지만(Anlas도 나감) 씬북은 답을 못 받아 실패로 보였고,
// [다시 그리기]를 누르면 또 새로 그렸습니다. 이제 서버 기록(jobs)에서 같은 작업을 찾습니다. 찾는 일에는 Anlas도 AI 요청도 들지 않습니다.
// 자동으로 다시 그리지는 않습니다.
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const find=async(request,id)=>((await request('jobs')).jobs??[]).find(job=>job.id===id)??null;
async function follow(request,id,error){
    const lost=()=>Object.assign(new Error('연결이 끊겨 결과를 받지 못했습니다. 그림이 서버에 완성돼 있을 수 있습니다. 다시 그리면 먼저 찾아보고, 없을 때만 새로 그립니다.'),{plusLostId:id});
    let missed=0,absent=0;
    for(let i=0;i<70;i++){ /* 서버는 한 장을 최대 3분까지 기다림 */
        await wait(i?3000:800);
        let job;try{job=await find(request,id);}catch{if(++missed>=4)throw lost();continue;}
        missed=0;
        if(!job){if(++absent>=2)throw error;continue;} /* 서버에 닿기 전에 끊김: 그려진 것이 없음 */
        if(job.status==='done')return job;
        if(job.status!=='running')throw new Error(job.error||'결과를 확인할 수 없습니다. 갤러리를 먼저 확인해 주세요.');
    }
    throw lost();
}
// previous: 앞서 연결이 끊긴 작업 id. 그 그림이 완성돼 있으면 새로 그리지 않고 그것을 씁니다.
export async function plusGenerate(request,payload,previous=''){
    if(previous){
        const job=await find(request,previous); /* 서버에 아직 안 닿으면 새로 그리지도 않음 */
        if(job?.status==='done')return job;
        if(job?.status==='running')return follow(request,previous,new Error('결과를 확인할 수 없습니다.'));
    }
    try{return await request('generate',payload);}
    catch(error){if(error.plusAnswered)throw error;return follow(request,payload.id,error);}
}
