export type TavilySource={title:string;url:string;snippet:string};
export function tavilySearchBody(query:string){
 const text=query.trim();if(text.length<2||text.length>500)throw Error('query');
 return {query:text,search_depth:'basic',max_results:5,include_answer:false,include_raw_content:false,include_images:false,auto_parameters:false,exclude_domains:['x.com','twitter.com','t.co']};
}
export function readTavilySources(value:unknown):TavilySource[]{
 if(!value||typeof value!=='object'||!Array.isArray((value as {results?:unknown}).results))throw Error('provider_response');
 const seen=new Set<string>();const output:TavilySource[]=[];
 for(const row of (value as {results:unknown[]}).results){
  if(!row||typeof row!=='object')continue;const item=row as Record<string,unknown>;
  if(typeof item.url!=='string'||typeof item.title!=='string'||typeof item.content!=='string')continue;
  try{const url=new URL(item.url);const host=url.hostname.toLowerCase().replace(/\.$/,'');if(url.protocol!=='https:'||url.username||url.password||url.href.length>2048||['x.com','twitter.com','t.co'].some(domain=>host===domain||host.endsWith('.'+domain))||seen.has(url.href))continue;seen.add(url.href);output.push({title:item.title.trim().slice(0,160),url:url.href,snippet:item.content.trim().slice(0,1200)});}catch{/* Ignore malformed results. */}
  if(output.length>=5)break;
 }
 return output;
}
export async function searchTavily(query:string,key:string,request:typeof fetch=fetch):Promise<TavilySource[]>{
 const body=tavilySearchBody(query);if(!key)throw Error('unconfigured');
 const response=await request('https://api.tavily.com/search',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000),redirect:'error',cache:'no-store'});
 if(!response.ok)throw Error('provider_unavailable');return readTavilySources(await response.json());
}
