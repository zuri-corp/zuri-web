type RpcResult={data:unknown;error:unknown};
type RpcClient={rpc:(name:string,args:Record<string,unknown>)=>PromiseLike<RpcResult>};
export type ResearchOperation='search'|'extract'|'crawl';
export async function reserveResearch(admin:RpcClient,actor:string,operation:ResearchOperation):Promise<string>{
 const {data,error}=await admin.rpc('zuri_research_reserve',{actor,operation_name:operation});
 if(error||typeof data!=='string'||!/^[0-9a-f-]{36}$/i.test(data))throw Error('research_limit');
 return data;
}
export async function settleResearch(admin:RpcClient,reservation:string,credits:number|null,status:'succeeded'|'unknown'):Promise<void>{
 if(status==='succeeded'&&(typeof credits!=='number'||!Number.isFinite(credits)||credits<0||credits>1000))throw Error('invalid_usage');
 if(status==='unknown'&&credits!==null)throw Error('invalid_usage');
 const {data,error}=await admin.rpc('zuri_research_settle',{reservation,credits,outcome:status});
 if(error||data!==true)throw Error('usage_unconfirmed');
}
export function providerCredits(value:unknown):number|null{
 if(!value||typeof value!=='object')return null;
 const usage=(value as {usage?:unknown}).usage;
 if(!usage||typeof usage!=='object')return null;
 const credits=(usage as {credits?:unknown}).credits;
 return typeof credits==='number'&&Number.isFinite(credits)&&credits>=0&&credits<=1000?credits:null;
}
