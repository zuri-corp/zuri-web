
import {AppGlyph} from './AppGlyph';
import {useRef,useState} from 'react';
import {cloudRequest,type CloudRecord} from './cloudClient';
import {intentCatalog,resolveIntent,validateIntentRequest,type ConversationIntent,type IntentRequest} from '../core/intents';

export default function ConversationNextStep({draft,onContinue}:{draft:ConversationIntent;onContinue:(request:IntentRequest)=>void}){
 const [error,setError]=useState(''),[chapters,setChapters]=useState<CloudRecord[]|null>(null),[selected,setSelected]=useState(''),[saved,setSaved]=useState(false),[busy,setBusy]=useState(false);
 const entryId=useRef(crypto.randomUUID()),gate=useRef(false);
 async function loadChapters(){setBusy(true);setError('');try{setChapters(await cloudRequest<CloudRecord[]>('records.list',{kind:'chapter'}));}catch(e){setError(e instanceof Error?e.message:'Chapters could not be loaded.');}finally{setBusy(false);}}
 async function recordIntent(){if(gate.current||!selected||saved)return;gate.current=true;setBusy(true);setError('');try{const record=await cloudRequest<CloudRecord>('records.get',{id:selected});if(record.kind!=='chapter')throw Error('Chapter unavailable.');const entries=Array.isArray(record.content.entries)?record.content.entries:[];if(!entries.some((entry:unknown)=>!!entry&&typeof entry==='object'&&(entry as {id?:string}).id===entryId.current)){await cloudRequest('records.put',{id:record.id,kind:'chapter',revision:record.revision,content:{...record.content,entries:[...entries,{id:entryId.current,text:draft.request.text.trim(),created_at:new Date().toISOString()}]}});}setSaved(true);}catch(e){setError(e instanceof Error?e.message:'Could not confirm the Chapter update.');}finally{setBusy(false);gate.current=false;}}
 function proceed(){
  try{
   const request=validateIntentRequest({...draft.request,goal:draft.goal??undefined});
   if(resolveIntent(request).status==='blocked')throw Error('This goal cannot bypass permission boundaries.');
   onContinue(request);
  }catch(e){setError(e instanceof Error?e.message:'This suggestion could not open.');}
 }
 return <section className="conversation-next-step" aria-label="A next step from your conversation">
  <button className="vw-suggestion-link" type="button" onClick={proceed}><AppGlyph name="next" size={16}/><span><strong>{intentCatalog.find(item=>item.id===draft.goal)?.title||'Explore a next step'}</strong><small>Open suggestion</small></span></button>
  {!chapters&&!saved&&<button type="button" className="vw-suggestion-link" disabled={busy} onClick={()=>void loadChapters()}><AppGlyph name="lore" size={18}/> Record this intention in a Chapter</button>}
  {chapters&&!saved&&<div><p>Save this intention to your private Chapter:</p><p>{draft.request.text}</p><label>Chapter<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a Chapter</option>{chapters.map(chapter=><option value={chapter.id} key={chapter.id}>{String(chapter.content.title||'Untitled')}</option>)}</select></label>{!chapters.length&&<small>Create a Chapter in Lore first.</small>}<button type="button" disabled={!selected||busy} onClick={()=>void recordIntent()}>{busy?'Saving…':'Save to Chapter'}</button></div>}
  {saved&&<p role="status">Saved to your private Chapter.</p>}
  {error&&<p role="alert">{error}</p>}
 </section>;
}
