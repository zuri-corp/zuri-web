import {providerCredits} from './researchLedger.ts';
// Only return known failure categories. Provider bodies can contain private search data.
export function researchFailure(error:unknown):string{
 const code=error instanceof Error?error.message:'';
 switch(code){
  case 'provider_auth':return 'Tavily rejected the search credentials. ZURI needs to check its API key.';
  case 'provider_forbidden':return 'Tavily denied access to this request (403).';
  case 'provider_budget':return 'Tavily reported a usage limit. Check the search plan before retrying.';
  case 'provider_rate':return 'Tavily is rate limiting searches. Try again later.';
  case 'provider_input':return 'Tavily rejected the request format. Try a shorter question.';
  case 'provider_response':return 'The search provider returned an unreadable response. Usage may be unconfirmed.';
  case 'provider_network':return 'ZURI could not reach Tavily. Usage may be unconfirmed.';
  case 'provider_unavailable':return 'Tavily is unavailable. Try again later.';
  case 'usage_unconfirmed':return 'Research usage could not be confirmed. Please try later.';
  default:return 'Web research could not be completed. The request may have used credits.';
 }
}
async function tavilyRequest(request:typeof fetch,operation:'search'|'extract'|'crawl',key:string,body:unknown){
 const token=key.trim().replace(/^(['"])(.*)\1$/,'$2').replace(/^Bearer\s+/i,'').trim();
 if(!token||/\s/.test(token))throw Error('provider_auth');
 let response:Response;
 try{
  response=await request('https://api.tavily.com/'+operation,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(operation==='crawl'?35000:20000),redirect:'error',cache:'no-store'});
 }catch{throw Error('provider_network');}
 if(!response.ok){
  const codes:Record<number,string>={400:'provider_input',401:'provider_auth',403:'provider_forbidden',422:'provider_input',429:'provider_rate',432:'provider_budget',433:'provider_budget'};
  throw Error(codes[response.status]||'provider_unavailable');
 }
 try{return await response.json();}catch{throw Error('provider_response');}
}
export type TavilySource={title:string;url:string;snippet:string};
export function tavilySearchBody(query:string){
 const text=query.trim();if(text.length<2||text.length>500)throw Error('query');
 return {query:text,search_depth:'basic',max_results:5,include_answer:false,include_raw_content:false,include_images:false,include_usage:true,auto_parameters:false,exclude_domains:['x.com','twitter.com','t.co']};
}
export function readTavilySources(value:unknown):TavilySource[]{
 if(!value||typeof value!=='object'||!Array.isArray((value as {results?:unknown}).results))throw Error('provider_response');
 const seen=new Set<string>();const output:TavilySource[]=[];
 for(const row of (value as {results:unknown[]}).results){
  if(!row||typeof row!=='object')continue;const item=row as Record<string,unknown>;
  if(typeof item.url!=='string'||typeof item.title!=='string'||typeof item.content!=='string')continue;
  try{const url=extractUrl(item.url);if(seen.has(url))continue;seen.add(url);output.push({title:item.title.trim().slice(0,160),url,snippet:item.content.trim().slice(0,1200)});}catch{/* Ignore malformed results. */}
  if(output.length>=5)break;
 }
 return output;
}
export async function searchTavilyWithUsage(query:string,key:string,request:typeof fetch=fetch):Promise<{sources:TavilySource[];credits:number|null}>{
 const body=tavilySearchBody(query);if(!key)throw Error('unconfigured');
 const provider=await tavilyRequest(request,'search',key,body);
 return {sources:readTavilySources(provider),credits:providerCredits(provider)};
}
export async function searchTavily(query:string,key:string,request:typeof fetch=fetch):Promise<TavilySource[]>{return (await searchTavilyWithUsage(query,key,request)).sources;}
export function extractUrl(value:string):string {
 try{const u=new URL(value);const host=u.hostname.toLowerCase().replace(/\.$/,'');
  if(u.protocol!=='https:'||u.username||u.password||u.port||value.length>2048||!host.includes('.')||/^(?:localhost|.*\.localhost|.*\.local|.*\.internal)$/.test(host)||/^[\d.]+$/.test(host)||host.includes(':')||['x.com','twitter.com','t.co'].some(d=>host===d||host.endsWith('.'+d)))throw Error('url');
  u.hash='';return u.href;
 }catch{throw Error('url');}
}
export async function extractTavilyWithUsage(url:string,key:string,request:typeof fetch=fetch):Promise<{content:string;credits:number|null}>{
 const safe=extractUrl(url);if(!key)throw Error('unconfigured');
 const body=await tavilyRequest(request,'extract',key,{urls:[safe],extract_depth:'basic',format:'text',include_images:false,include_usage:true});
 const rows=Array.isArray(body?.results)?body.results:[];const result=rows.find((row:{url?:unknown;raw_content?:unknown})=>row.url===safe&&typeof row.raw_content==='string');
 if(!result||!result.raw_content.trim())throw Error('extract_unavailable');return {content:result.raw_content.slice(0,60000),credits:providerCredits(body)};
}
export async function extractTavily(url:string,key:string,request:typeof fetch=fetch):Promise<string>{return (await extractTavilyWithUsage(url,key,request)).content;}
export type CrawledPage={url:string;content:string};
export function crawlBody(url:string){return {url:extractUrl(url),max_depth:1,max_breadth:5,limit:5,allow_external:false,extract_depth:'basic',format:'text',include_images:false,include_usage:true,timeout:30};}
export function readCrawlResults(value:unknown,root:string):{pages:CrawledPage[];credits:number|null}{
 if(!value||typeof value!=='object'||!Array.isArray((value as {results?:unknown}).results))throw Error('provider_response');
 const data=value as {results:unknown[];usage?:{credits?:unknown}},host=new URL(extractUrl(root)).hostname,seen=new Set<string>(),pages:CrawledPage[]=[];
 for(const item of data.results){
  if(!item||typeof item!=='object')continue;const row=item as Record<string,unknown>;if(typeof row.url!=='string'||typeof row.raw_content!=='string'||!row.raw_content.trim())continue;
  try{const url=extractUrl(row.url);if(new URL(url).hostname!==host||seen.has(url))continue;seen.add(url);pages.push({url,content:row.raw_content.slice(0,60000)});}catch{continue;}if(pages.length>=5)break;
 }
 return {pages,credits:providerCredits(value)};
}
export async function crawlTavily(url:string,key:string,request:typeof fetch=fetch):Promise<{pages:CrawledPage[];credits:number|null}>{
 const body=crawlBody(url);if(!key)throw Error('unconfigured');
 return readCrawlResults(await tavilyRequest(request,'crawl',key,body),body.url);
}
