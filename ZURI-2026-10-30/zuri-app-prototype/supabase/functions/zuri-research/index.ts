import {boundary,identity,reply,env} from '../_shared/auth.ts';
import {edgeJson} from '../../../src/lib/backend/edge.ts';
import {searchTavily,tavilySearchBody} from '../_shared/tavily.ts';
export async function handler(request:Request){
 let headers:Record<string,string>={};
 try{
  headers=boundary(request);if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(request.method!=='POST')return reply({error:'Use POST.'},405,headers);
  const {userClient}=await identity(request);
  if(env('ZURI_RESEARCH_ENABLED')!=='true'||!env('TAVILY_API_KEY'))return reply({error:'Web research is not connected yet.'},503,headers);
  const body=await edgeJson(request,2500);if(body.consent!==true||typeof body.query!=='string')return reply({error:'Review your search before continuing.'},400,headers);
  tavilySearchBody(body.query);
  const {data,error}=await userClient.rpc('zuri_research_claim');
  if(error||data!==true)return reply({error:'Web research is unavailable or its daily limit has been reached.'},error?.code==='PGRST202'?503:429,headers);
  const sources=await searchTavily(body.query,env('TAVILY_API_KEY')!);
  return reply({sources,provider:'Tavily'},200,headers);
 }catch(error){const code=error instanceof Error?error.message:'';if(code==='auth')return reply({error:'Sign in to ZURI.'},401,headers);if(['origin','verified'].includes(code))return reply({error:'This request is not permitted.'},403,headers);if(['query','json','size','content'].includes(code))return reply({error:'Check your search and try again.'},400,headers);return reply({error:'Web research could not be completed. Try again later.'},503,headers);}
}
Deno.serve(handler);
