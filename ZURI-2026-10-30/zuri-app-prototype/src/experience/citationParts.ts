export type CitationPart={type:'text';value:string}|{type:'citation';id:string};
/** Only explicit source markers whose IDs occur in the response's own source list become citations. */
export function citationParts(content:string,sourceIds:readonly string[]):CitationPart[]{
 const known=new Set(sourceIds.filter(Boolean));const parts:CitationPart[]=[];const marker=/\[\[source:([^\]\s]{1,2048})\]\]/g;let at=0;let match:RegExpExecArray|null;
 while((match=marker.exec(content))!==null){if(!known.has(match[1]))continue;if(match.index>at)parts.push({type:'text',value:content.slice(at,match.index)});parts.push({type:'citation',id:match[1]});at=marker.lastIndex;}
 if(at<content.length)parts.push({type:'text',value:content.slice(at)});return parts;
}
export function validSourceHref(kind:string|undefined,href:unknown):href is string{
 if(typeof href!=='string'||!href||href.length>2048)return false;
 if(kind==='web'){try{const url=new URL(href);return url.protocol==='https:'&&!url.username&&!url.password;}catch{return false;}}
 return href.startsWith('/')&&!href.startsWith('//')&&!href.includes('\\')&&!/[\u0000-\u001f\u007f]/.test(href);
}
