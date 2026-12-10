import {providerCredits} from './researchLedger.ts';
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
 const response=await request('https://api.tavily.com/search',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000),redirect:'error',cache:'no-store'});
 if(!response.ok)throw Error('provider_unavailable');const provider=await response.json();return {sources:readTavilySources(provider),credits:providerCredits(provider)};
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
 const response=await request('https://api.tavily.com/extract',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({urls:[safe],extract_depth:'basic',format:'text',include_images:false,include_usage:true}),signal:AbortSignal.timeout(20000),redirect:'error',cache:'no-store'});
 if(!response.ok)throw Error('provider_unavailable');const body=await response.json();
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
 const response=await request('https://api.tavily.com/crawl',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(35000),redirect:'error',cache:'no-store'});
 if(!response.ok)throw Error('provider_unavailable');return readCrawlResults(await response.json(),body.url);
}
