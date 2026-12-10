import {useEffect,useState} from 'react';
import {cloudRequest,type CloudEntity,type CloudRecord} from './cloudClient';
import type {ConversationContext} from '../core/conversationEngine';
import {AppGlyph} from './AppGlyph';
import {fetchPostSource} from './pamojaPostSource';
const glyph:Record<string,string>={space:'aura',society:'aura',event:'motion',ping:'motion',channel:'rizz',post:'rizz',chapter:'lore',moment:'lore',task:'motion'};
const privateKinds=new Set(['chapter','moment','task']);
type Card={context:ConversationContext;title:string;description:string};
async function loadCard(context:ConversationContext):Promise<Card>{
 if(context.kind==='post'){
  // social.post checks the caller's current access and excludes chat records.
  const post=await fetchPostSource(context.id,cloudRequest);
  return {context,title:post.title,description:post.description};
 }
 const value=await cloudRequest<CloudRecord|CloudEntity>(privateKinds.has(context.kind)?'records.get':'entities.get',{id:context.id});
 if(!value||value.id!==context.id||value.kind!==context.kind)throw Error('This source is no longer available.');
 const record='content'in value?value.content:null;
 return {context,title:String(record?.title||('title'in value?value.title:'')||context.kind).slice(0,120),description:String(record?.text||('description'in value?value.description:'')||'').slice(0,180)};
}
export default function PamojaSourceCards({contexts,onOpen}:{contexts:ConversationContext[];onOpen:(kind:string,id:string)=>void}){
 const [items,setItems]=useState<Card[]>([]),[error,setError]=useState('');const key=contexts.map(c=>`${c.kind}:${c.id}`).join('|');
 useEffect(()=>{let active=true;const clear=()=>{active=false;setItems([]);setError('');};window.addEventListener('zuri-account-changed',clear);setItems([]);setError('');void Promise.all(contexts.slice(0,8).map(async context=>{try{return await loadCard(context);}catch{return null;}})).then(rows=>{if(active)setItems(rows.filter((row):row is Card=>row!==null));});return()=>{active=false;window.removeEventListener('zuri-account-changed',clear);};},[key]);
 async function open(item:Card){setError('');try{await loadCard(item.context);onOpen(item.context.kind,item.context.id);}catch{setError('This source is no longer available to you.');setItems(current=>current.filter(row=>row.context.id!==item.context.id||row.context.kind!==item.context.kind));}}
 if(!items.length&&!error)return null;return <section className="zsource-context" aria-label="Connected ZURI objects">{items.map(item=><button type="button" key={item.context.kind+item.context.id} onClick={()=>void open(item)}><AppGlyph name={glyph[item.context.kind]||'link'} size={24}/><span><small>{item.context.kind}</small><strong>{item.title}</strong>{item.description&&<span>{item.description}</span>}</span><AppGlyph name="next" size={16}/></button>)}{error&&<p role="alert">{error}</p>}</section>;
}
