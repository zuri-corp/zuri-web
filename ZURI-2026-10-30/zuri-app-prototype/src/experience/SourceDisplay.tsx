import {useEffect,useId,useRef,useState} from 'react';
import {AppGlyph} from './AppGlyph';
import {citationParts,validSourceHref} from './citationParts';
import './source-display.css';

export type DisplaySource={id:string;title:string;href:string;snippet?:string;extracted?:boolean;kind?:'web'|'space'|'society'|'event'|'ping'|'channel'|'chapter'|'moment'|'knowledge';availability?:'current'|'proposed'};
const glyph:Record<string,string>={space:'aura',society:'aura',event:'motion',ping:'motion',channel:'rizz',chapter:'lore',moment:'lore',knowledge:'viola'};
export function SourceDisplay({sources,onRead,onCrawl,content}:{sources:DisplaySource[];onRead?:(source:DisplaySource)=>void;onCrawl?:(source:DisplaySource)=>void;content?:string}){
 const [selected,setSelected]=useState<string|null>(null),drawerId=useId();const close=useRef<HTMLButtonElement>(null);
 const seen=new Set<string>();const unique=sources.filter(s=>{if(!s.id||seen.has(s.id)||!validSourceHref(s.kind,s.href))return false;seen.add(s.id);return true;});
 const active=unique.find(s=>s.id===selected);
 useEffect(()=>{if(active)close.current?.focus({preventScroll:true});},[selected]);
 const select=(id:string)=>setSelected(old=>old===id?null:id);
 return <section className="zsource" aria-label="Sources">{content!==undefined&&<p className="zsource-answer">{citationParts(content,unique.map(s=>s.id)).map((part,index)=>part.type==='text'?part.value:<button key={`${part.id}:${index}`} type="button" className="zsource-inline" aria-controls={drawerId} aria-expanded={selected===part.id} onClick={()=>select(part.id)} aria-label={`Source: ${unique.find(s=>s.id===part.id)?.title||part.id}`}><SourceIcon source={unique.find(s=>s.id===part.id)!}/><span>{unique.find(s=>s.id===part.id)?.title}</span></button>)}</p>}
 {unique.length>0&&<div className="zsource-stack" aria-label="Available sources">{unique.map(source=><button key={source.id} type="button" className="zsource-chip" aria-controls={drawerId} aria-expanded={selected===source.id} onClick={()=>select(source.id)}><SourceIcon source={source}/><span>{source.title}</span></button>)}</div>}
 {active&&<aside id={drawerId} className="zsource-preview zsource-drawer" aria-label="Source details" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setSelected(null);}}}><div className="zsource-head"><SourceIcon source={active}/><strong>{active.title}</strong><button ref={close} type="button" onClick={()=>setSelected(null)} aria-label="Close source preview">×</button></div><small>{active.kind==='web'?(active.extracted?'Excerpt from extracted page':'Search snippet · Full page not read'):active.availability==='proposed'?'ZURI source · Proposed':'ZURI source'}</small>{active.snippet&&<p>{active.snippet}</p>}{active.kind==='web'&&onRead&&<button className="zsource-read" type="button" onClick={()=>onRead(active)}>Read in ZURI</button>}{active.kind==='web'&&onCrawl&&<button className="zsource-read" type="button" onClick={()=>onCrawl(active)}>Explore this site</button>}<a href={active.href} {...(active.kind==='web'?{target:'_blank',rel:'noopener noreferrer'}:{})}>{active.kind==='web'?'Open original website':'Open source'} ↗</a></aside>}</section>;
}
function SourceIcon({source}:{source:DisplaySource}){
 return <AppGlyph name={glyph[source.kind||'knowledge']||'link'} size={18}/>;
}
