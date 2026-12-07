/** Server-side preparation. The gateway must enforce consent and cost limits before enabling search. */
export type WebSource={title:string;url:string};
export type GoogleSearchAnswer={text:string;sources:WebSource[];searchSuggestions:string|null};
export function googleSearchBody(question:string){const text=question.trim();if(text.length<2||text.length>1000)throw Error('Enter a question between 2 and 1,000 characters.');return {contents:[{role:'user',parts:[{text}]}],tools:[{google_search:{}}]};}
export function readGoogleSearchAnswer(value:unknown):GoogleSearchAnswer{
 if(!value||typeof value!=='object')throw Error('The search response was unavailable.');
 const response=value as {candidates?:{finishReason?:string;content?:{parts?:{text?:unknown}[]};groundingMetadata?:{groundingChunks?:{web?:{uri?:unknown;title?:unknown}}[];searchEntryPoint?:{renderedContent?:unknown}}}[]};
 const candidate=response.candidates?.[0];if(candidate?.finishReason!=='STOP')throw Error('Search could not complete.');
 const text=(candidate.content?.parts||[]).map(part=>typeof part.text==='string'?part.text:'').join('').trim();if(!text)throw Error('Search returned no answer.');
 const seen=new Set<string>();const sources:WebSource[]=[];
 for(const chunk of candidate.groundingMetadata?.groundingChunks||[]){if(typeof chunk.web?.uri!=='string'||typeof chunk.web.title!=='string')continue;try{const url=new URL(chunk.web.uri);if(url.protocol!=='https:'||url.username||url.password||url.href.length>2048||seen.has(url.href))continue;seen.add(url.href);sources.push({title:chunk.web.title.slice(0,160),url:url.href});}catch{/* Ignore malformed provider URLs. */}if(sources.length>=12)break;}
 const suggestions=candidate.groundingMetadata?.searchEntryPoint?.renderedContent;return {text,sources,searchSuggestions:typeof suggestions==='string'&&suggestions.length<=50000?suggestions:null};
}
/** Call only after user authorization and gateway budget reservation. */
export async function fetchGoogleSearch(question:string,config:{model:string;key:string;signal?:AbortSignal},request:typeof fetch=fetch):Promise<GoogleSearchAnswer>{
 if(!/^gemini-[a-z0-9.-]{1,80}$/i.test(config.model)||!config.key)throw Error('Google research is not configured.');
 const body=googleSearchBody(question);
 const response=await request(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':config.key},body:JSON.stringify(body),signal:config.signal||AbortSignal.timeout(30000),redirect:'error',cache:'no-store'});
 if(!response.ok)throw Error('Google research is temporarily unavailable.');
 return readGoogleSearchAnswer(await response.json());
}
