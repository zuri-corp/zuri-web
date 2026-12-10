import {boundary,identity,reply,env} from '../_shared/auth.ts';
import {edgeJson} from '../../../src/lib/backend/edge.ts';
import {searchTavilyWithUsage,tavilySearchBody,extractUrl,extractTavilyWithUsage,crawlTavily} from '../_shared/tavily.ts';
import {reserveResearch,settleResearch,type ResearchOperation} from '../_shared/researchLedger.ts';
export async function handler(request:Request){
 let headers:Record<string,string>={};
 try{
  headers=boundary(request);if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(request.method!=='POST')return reply({error:'Use POST.'},405,headers);
  const {userClient,user,admin}=await identity(request);
  const body=await edgeJson(request,3500);
  if(body.action==='usage'){const {data,error}=await userClient.rpc('zuri_research_usage');if(error)throw Error('usage_unconfirmed');return reply({usage:data},200,headers);}
  if(env('ZURI_RESEARCH_ENABLED')!=='true'||!env('TAVILY_API_KEY'))return reply({error:'Web research is not connected yet.'},503,headers);
  if(body.consent!==true)return reply({error:'Review your request before continuing.'},400,headers);
  const operation:ResearchOperation=body.action==='extract'?'extract':body.action==='crawl'?'crawl':'search';
  if(operation!=='search'){if(typeof body.url!=='string')throw Error('url');extractUrl(body.url);}else{if(body.action!==undefined&&body.action!=='search')throw Error('query');if(typeof body.query!=='string')throw Error('query');tavilySearchBody(body.query);}
  const reservation=await reserveResearch(admin,user.id,operation);let result:Record<string,unknown>;let credits:number|null;
  try{
   if(operation==='extract'){const value=await extractTavilyWithUsage(body.url as string,env('TAVILY_API_KEY')!);credits=value.credits;result={content:value.content,contentKind:'extracted'};}
   else if(operation==='crawl'){const value=await crawlTavily(body.url as string,env('TAVILY_API_KEY')!);credits=value.credits;result={pages:value.pages,contentKind:'extracted'};}
   else{const value=await searchTavilyWithUsage(body.query as string,env('TAVILY_API_KEY')!);credits=value.credits;result={sources:value.sources};}
  }catch(error){try{await settleResearch(admin,reservation,null,'unknown');}catch{/* Reservation remains held if settlement fails. */}throw error;}
  await settleResearch(admin,reservation,credits,credits===null?'unknown':'succeeded');
  return reply({...result,credits,provider:'Tavily'},200,headers);
 }catch(error){const code=error instanceof Error?error.message:'';if(code==='auth')return reply({error:'Sign in to ZURI.'},401,headers);if(['origin','verified'].includes(code))return reply({error:'This request is not permitted.'},403,headers);if(['query','url','json','size','content'].includes(code))return reply({error:'Check the search or source address and try again.'},400,headers);if(code==='research_limit')return reply({error:'Research is unavailable or the daily budget has been reached.'},429,headers);if(code==='extract_unavailable')return reply({error:'This page could not be read. You can open the original website.'},422,headers);if(code==='usage_unconfirmed')return reply({error:'Research usage could not be confirmed. Please try later.'},503,headers);return reply({error:'Web research could not be completed. Try again later.'},503,headers);}
}
Deno.serve(handler);
