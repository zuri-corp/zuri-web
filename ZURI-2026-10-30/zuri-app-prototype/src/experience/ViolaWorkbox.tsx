import PamojaSourceCards from './PamojaSourceCards';
import {SourceDisplay} from './SourceDisplay';
import ResearchPanel from './ResearchPanel';
import ConversationLore from './ConversationLore';
import PamojaMentions from './PamojaMentions';
import DistributeConversation from './DistributeConversation';
import MotionReference,{motionReference,type MotionReferenceRequest} from './MotionReference';
import EntityEditor,{entityNames} from './EntityScreens';
import {creationDraft,reviseCreation,type CreationDraft} from './violaDrafts';
import {AuraBrief,RizzDraft,zuriGreeting} from './ZuriGreeting';
import {AppGlyph} from './AppGlyph';
import type {KnowledgeSource} from '../core/knowledge';
import ConversationNextStep from './ConversationNextStep';
import {createPortal} from 'react-dom';
import {useEffect,useRef,useState} from 'react';
import {resolveIntent,intentTarget,intentTaskReview,addIntentTask,type IntentPlan,type IntentDetails,type ConversationIntent,type IntentRequest} from '../core/intents';
import {parseRoute} from './model';
import type {MobileProps} from './MobileWorlds';
import {AuraOfferingCard,AuraSearchCard} from './AuraViola';
import {auraSearch,type AuraSearch} from './auraSearch';
import LoreViola,{loreRequest,type LoreRequest} from './LoreViola';
import type {ViolaEventResult,ViolaPingResult,ViolaPingDraft} from './services';
import {cloudRequest,type CloudEntity} from './cloudClient';
import {validConversationContext,type ConversationContext,type ConversationWorkspace} from '../core/conversationEngine';

type Message={role:'user'|'assistant';content:string;sources?:KnowledgeSource[];events?:ViolaEventResult[];pings?:ViolaPingResult[];pingDraft?:ViolaPingDraft|null};
type Props=Pick<MobileProps,'data'|'update'|'go'|'open'|'notify'> & {assistant:'viola'|'robert';workspace:ConversationWorkspace;onAssistant:(value:'viola'|'robert')=>void;onContextSelect:(context:ConversationContext)=>boolean;onContextRemove:(context:ConversationContext)=>void;visible:boolean;onRestore:(id:string)=>Promise<void>;compact:boolean;themeKey:string;canPublish:boolean;onClose:()=>void;input:string;setInput:(s:string)=>void;messages:Message[];intent:ConversationIntent|null;currentSpace?:string;onReset:()=>void;enabled:boolean|null;busy:boolean;error:string;onAsk:()=>void;onAskWeb:()=>void;};

export default function ViolaWorkbox(p:Props){
 const [research,setResearch]=useState(false),[webMode,setWebMode]=useState(false);
 const [history,setHistory]=useState<{id:string;assistant:string;title:string}[]|null>(null),[historyError,setHistoryError]=useState('');
 const [fullMode,setFullMode]=useState(!p.compact);
 const [theme,setTheme]=useState<Record<string,string>>({});
 useEffect(()=>{const element=document.querySelector('.zuri-exp');if(!element)return;const styles=getComputedStyle(element);const vars=['--zs-bg','--zs-surface','--zs-raised','--zs-text','--zs-muted','--zs-accent','--zs-border'];setTheme(Object.fromEntries(vars.map(key=>[key,styles.getPropertyValue(key).trim()])));},[p.visible,p.themeKey]);
 const [brief,setBrief]=useState<'updates'|'report'|null>(null),[rizzDraft,setRizzDraft]=useState<string|null>(null);
 const [capabilities,setCapabilities]=useState(false),[motionMenu,setMotionMenu]=useState(false),[distribution,setDistribution]=useState<string|null>(null);
 const [attachment,setAttachment]=useState<{name:string;text:string}|null>(null);
 const [media,setMedia]=useState<{file:File;url:string}|null>(null);
 const textFile=useRef<HTMLInputElement>(null),mediaFile=useRef<HTMLInputElement>(null),cameraFile=useRef<HTMLInputElement>(null);
 const [lore,setLore]=useState<LoreRequest|null>(null);
 const [plan,setPlan]=useState<IntentPlan|null>(null),[turns,setTurns]=useState<Message[]>([]),[taskOpen,setTaskOpen]=useState(false),[task,setTask]=useState(''),[date,setDate]=useState(''),[approval,setApproval]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [pingDraft,setPingDraft]=useState<ViolaPingDraft|null>(null),[pingApproved,setPingApproved]=useState(false),[pingBusy,setPingBusy]=useState(false),[publishedPing,setPublishedPing]=useState(''),[pingError,setPingError]=useState('');
 const [reference,setReference]=useState<MotionReferenceRequest|null>(null);
 const [creationSession,setCreationSession]=useState(0);
 const [creation,setCreation]=useState<CreationDraft|null>(null),[draftVisibility,setDraftVisibility]=useState<'public'|'private'|null>(null),[savedEntity,setSavedEntity]=useState<{id:string;title:string}|null>(null);
 const [aura,setAura]=useState<AuraSearch|'offering'|null>(null);
 const dialog=useRef<HTMLElement>(null),input=useRef<HTMLTextAreaElement>(null),body=useRef<HTMLDivElement>(null),restoreFocus=useRef<HTMLElement|null>(null),pingRequest=useRef({key:'',id:''});
 useEffect(()=>{if(!p.visible)return;setFullMode(!p.compact);restoreFocus.current=document.activeElement as HTMLElement|null;const focus=requestAnimationFrame(()=>{if(!p.compact)input.current?.focus({preventScroll:true});});return()=>{cancelAnimationFrame(focus);requestAnimationFrame(()=>restoreFocus.current?.focus({preventScroll:true}));};},[p.visible]);
 useEffect(()=>()=>{if(media?.url)URL.revokeObjectURL(media.url);},[media?.url]);
 useEffect(()=>{if(body.current)body.current.scrollTop=body.current.scrollHeight;},[p.messages,p.busy,p.intent,turns,plan,taskOpen,notice]);
 useEffect(()=>{const draft=[...p.messages].reverse().find(message=>message.pingDraft)?.pingDraft;if(draft){setPingDraft({...draft});setPingApproved(false);setPublishedPing('');setPingError('');}},[p.messages]);
 function analyse(text:string,goal='',details:IntentDetails={}){
  const result=resolveIntent({text,surface:'app',...(goal?{goal}:{}),details});
  setPlan(result);setTask(`${result.steps[0]?.title||'Choose my next step'}: ${result.request.text}`.slice(0,500));setDate('');setTaskOpen(false);setApproval('');setNotice('');setError('');return result;
 }
 function useConversation(request:IntentRequest){try{
 const resolved=analyse(request.text,request.goal??'',request.details);
 const action=resolved.actions.find(item=>item.id==='open-workflow'||item.id==='find-people');
 const next=action?intentTarget(resolved,action.id):null;
 if(resolved.status==='ready'&&next?.scope==='app'&&next.href){p.onClose();p.go(parseRoute(next.href));}
 p.setInput('');
}catch(e){setError((e as Error).message);}}
 function clearArtifacts(){setDistribution(null);setCapabilities(false);setMotionMenu(false);setReference(null);setCreation(null);setDraftVisibility(null);setSavedEntity(null);setPlan(null);setPingDraft(null);setTaskOpen(false);setApproval('');setAura(null);setLore(null);setBrief(null);setRizzDraft(null);setNotice('');setError('');setPingApproved(false);setPublishedPing('');setPingError('');}
 function newTopic(){clearArtifacts();setTurns([]);p.onReset();input.current?.focus();}
 function distribute(){
  const text=p.input.trim()||[...p.messages,...turns].reverse().find(message=>message.role==='assistant')?.content||'';
  setDistribution(text.slice(0,4000));setMotionMenu(false);setCapabilities(false);
 }
 function addSpaceContext(){
  if(!p.currentSpace){setCapabilities(true);setMotionMenu(false);return;}
  const existing=p.workspace.contexts.find(item=>item.kind==='space'&&item.id===p.currentSpace);
  if(!p.onContextSelect({kind:'space',id:p.currentSpace,label:existing?.label||'Current Space'})){setError('Choose up to four valid items. Remove one before adding another.');return;}
  setError('');setCapabilities(false);input.current?.focus();
 }
 function createMotion(kind:'event'|'ping'){
  const text=p.input.trim()||[...p.messages,...turns].reverse().find(message=>message.role==='user')?.content||'';
  clearArtifacts();
  setCreationSession(value=>value+1);
  setCreation({kind,fields:{description:text.slice(0,1000)}});
  setMotionMenu(false);
  setTurns(previous=>[...previous,{role:'assistant',content:'Let’s shape your '+kind+'. Add a name, date and place, then review it before publishing.'}]);
 }
 function recordToLore(){
  const messages=[...turns,...p.messages];
  const user=[...messages].reverse().find(message=>message.role==='user')?.content||p.input.trim();
  const assistant=[...messages].reverse().find(message=>message.role==='assistant')?.content;
  const source=[user,assistant].filter(Boolean).join('\n\n');
  if(!source&&!attachment){setError('Tell me what you want to keep, or attach a note first.');return;}
  const content=[source,attachment?.text].filter(Boolean).join('\n\n').slice(0,4000);
  const project=/\b(?:project|course|semester|exam|research|business plan|chapter)\b/i.test(user);
  const summary=user.replace(/^(?:please\s+)?(?:save|record|remember)\s+(?:this\s+)?(?:to lore\s*:?)?/i,'').trim();
  const topic=summary.replace(/^(?:explain|tell me about|help me understand|help me with|what is|what are)\s+/i,'')
   .split(/\b(?:in (?:one|two|three|four|\d+) sentences?|and (?:give|show|make)|with (?:a short|an?|one) (?:numerical )?example)\b/i)[0].trim();
  const title=topic.split(/[.!?\n]/)[0].split(/\s+/).slice(0,9).join(' ').slice(0,120)||attachment?.name||'Conversation note';
  setLore({kind:project?'chapter':'moment',mode:'draft',term:title,body:content});
  setCapabilities(false);setError('');
 }
 async function attachNote(file?:File){
  if(!file)return;
  if(file.size>24000){setError('Choose a text note smaller than 24 KB.');return;}
  try{const text=(await file.text()).trim();if(!text||text.includes('\u0000'))throw Error();if(text.length>1200){setError('Choose a note up to 1,200 characters so you can review it in the message.');return;}setAttachment({name:file.name,text:text.slice(0,3000)});setError('');}
  catch{setError('Choose a readable .txt or .md note.');}
 }
 function attachMedia(file?:File){
  if(!file)return;
  if(!/^(?:image|video)\//.test(file.type)){setError('Choose an image or video from your device.');return;}
  if(file.size>12*1024*1024){setError('Choose media smaller than 12 MB.');return;}
  setMedia(current=>{if(current?.url)URL.revokeObjectURL(current.url);return {file,url:URL.createObjectURL(file)};});
  setError('');
 }
 function removeMedia(){setMedia(current=>{if(current?.url)URL.revokeObjectURL(current.url);return null;});}
 function submit(){
  if(!p.input.trim()||p.busy)return;
  if(attachment&&webMode){setError('Remove the note before searching. Web search sends your question to the search provider.');return;}
  if(attachment){
   const withNote=p.input.trim()+'\n\nAttached note ('+attachment.name+'):\n'+attachment.text;
   if(withNote.length>1500){setError('Shorten your message or note to fit 1,500 characters together.');return;}
   p.setInput(withNote);
   setAttachment(null);
   setError('Your note is included below. Review it, then send.');return;
  }
  const request=p.input.trim();
  if(webMode){
   if(!p.canPublish||!p.enabled){setError('Sign in and connect Viola to search the web.');return;}
   if(media){setError('Remove the attachment before searching. The search sends only your question to the web.');return;}
   if(request.length>500){setError('Shorten the web search to 500 characters.');return;}
   setError('');setWebMode(false);setTurns([]);p.onAskWeb();return;
  }
  if(/^(?:save|record|keep)\s+(?:this\s+)?(?:in|to)\s+lore[.!]*$/i.test(request)){recordToLore();p.setInput('');return;}
  if(/^(?:new topic|start over|clear chat|change topic)[.!\s]*$/i.test(request)){newTopic();return;}
  const greet=/^(?:hi|hey|hello|good morning|good afternoon|good evening)(?:\s+viola)?[.!]*$/i.test(request);
  const updates=/\b(?:updates|news|report|brief|summari[sz]e|what.s new)\b/i.test(request)&&/\b(?:aura|spaces?|societ(?:y|ies)|echoes|topics)\b/i.test(request)||/^what.s new[?!.]*$/i.test(request);
  const post=request.match(/^(?:(?:can|could) you\s+)?(?:draft|write|create|prepare)\s+(?:a\s+)?(?:rizz\s+)?(?:post|channel update)(?:\s+(?:about|saying|that says)\s+(.+))?[.!]?$/i);
  if(greet&&!p.enabled){setTurns(previous=>[...previous,{role:'user',content:request},{role:'assistant',content:zuriGreeting(p.data.name)}]);p.setInput('');return;}
  if(updates||post){clearArtifacts();p.onReset();setTurns([{role:'user',content:request}]);if(post)setRizzDraft(post[1]||'');else setBrief(/\breport\b/i.test(request)?'report':'updates');return;}
  if(/^(?:open|show(?: me)?)\s+(?:my\s+)?(?:rizz\s+)?(?:chats|channels|rizz feed)[.!]*$/i.test(request)){p.onClose();p.go({world:'rizz',tab:/chats/i.test(request)?'Chats':/channels/i.test(request)?'Channels':'Feed'});return;}
  const fresh=creationDraft(request);
  const correction=creation&&!savedEntity&&/^(?:actually\b|change\b|make it\b|call it\b|name it\b|rename it\b|(?:title|name|about|venue|location|description|category|visibility|capacity|price|admission)\s*:|UGX\b|we deliver\b)/i.test(request)?reviseCreation(creation,request):null;
  if(fresh||correction){
   const next=(fresh||correction)!;
   if(fresh){clearArtifacts();p.onReset();setCreationSession(id=>id+1);}
   else p.setInput('');
   setCreation(next);
   if(next.kind!=='offering'&&next.fields.visibility)setDraftVisibility(next.fields.visibility);
   const question=next.kind==='offering'?!next.fields.space?'Which Space should this offering go in?':!next.fields.description?'What’s included in the offering?':'Check the offering details below.':!next.fields.title?`What should the ${next.kind} be called?`:!next.fields.starts&&['event','ping'].includes(next.kind)?'When does it start? Enter the date and time in EAT.':!next.fields.location&&['event','ping','space'].includes(next.kind)?'Where is it?':!next.fields.visibility&&(fresh||!draftVisibility)?'Who should be able to see it?':`Check the ${next.kind} details below.`;
   setTurns(previous=>[...(fresh?[]:previous),{role:'user',content:request},{role:'assistant',content:question}]);
   return;
  }
  if(media){
   const marker=`[Media attached: ${media.file.name}. The image stays on this device until you choose where to publish it; ask me to use it in a creation.]`;
   if(p.input.trim().length+marker.length>1500){setError('Shorten the message before sending it with this attachment.');return;}
   p.setInput(`${p.input.trim()}\n\n${marker}`.trim());
   removeMedia();
   setError('Media is attached safely. Add a short instruction, then send.');
   return;
  }
  const match=motionReference(request);
  if(match){clearArtifacts();p.onReset();setTurns([{role:'user',content:request}]);setReference(match);return;}
  const loreAction=loreRequest(request);
  const search=loreAction?null:auraSearch(request);
  const offering=/\b(?:add|create|publish|list|draft|put up)\b.{0,60}\bofferings?\b/i.test(request);
  clearArtifacts();
  if(loreAction||search||offering){
   p.onReset();
   setTurns([{role:'user',content:request}]);
   if(loreAction)setLore(loreAction);
   else setAura(offering?'offering':search);
   return;
  }
  if(p.enabled){setTurns([]);p.onAsk();return;}
  try{const text=p.input.trim(),result=analyse(text);setTurns(t=>[...t,{role:'user',content:text},{role:'assistant',content:result.status==='blocked'?result.interpretation:result.question||`We can start here: ${result.title.toLowerCase()}. I’ve put a possible next step below for you to review.`}]);p.setInput('');}catch(e){setError((e as Error).message);}
 }
 function clarify(goal=plan?.request.goal??'',details=plan?.request.details??{}){if(!plan)return;try{analyse(plan.request.text,goal,details);}catch(e){setError((e as Error).message);}}
 function save(){
  if(!plan||!approval)return;
  try{addIntentTask(p.data,plan,{title:task,dueDate:date},approval);p.update(d=>{try{return addIntentTask(d,plan,{title:task,dueDate:date},approval).data;}catch(e){queueMicrotask(()=>{setError((e as Error).message);setNotice('');});return d;}});setNotice('Your next step is in Planner.');setApproval('');setTaskOpen(false);}catch(e){setError((e as Error).message);}
 }
 function editPingDraft(patch:Partial<ViolaPingDraft>){setPingDraft(current=>current?{...current,...patch}:current);setPingApproved(false);setPingError('');}
 function localStart(value:string|null){return value?new Date(Date.parse(value)+3*60*60*1000).toISOString().slice(0,16):'';}
 async function publishPing(){
  if(!pingDraft||!pingApproved||pingBusy||publishedPing)return;
  const startsAt=pingDraft.startsAt?Date.parse(pingDraft.startsAt):NaN;
  if(!pingDraft.title.trim()||!pingDraft.description.trim()||!pingDraft.location.trim()||!Number.isFinite(startsAt)||!pingDraft.visibility||!pingDraft.joinPolicy){setPingError('Complete the title, plan, time, location, visibility and participation rule before publishing.');return;}
  if(pingDraft.linkedEvent?.visibility==='private'&&pingDraft.visibility!=='private'){setPingError('A Ping linked to a private Event must also be private.');return;}
  const payload={
   kind:'ping',title:pingDraft.title.trim(),description:pingDraft.description.trim(),visibility:pingDraft.visibility,
   join_policy:pingDraft.visibility==='private'?'invite':pingDraft.joinPolicy,consent:true,
   consent_reference:`Creator reviewed and explicitly confirmed publication of this ${pingDraft.visibility} Ping in Motion.`,
   starts_at:new Date(startsAt).toISOString(),ends_at:null,
   capacity:pingDraft.participantCount?pingDraft.participantCount+1:null,
   details:{location:pingDraft.location.trim(),category:pingDraft.category.trim()},
   ...(pingDraft.linkedEvent?.reference.source==='zuri_entities'?{contexts:[pingDraft.linkedEvent.reference.id]}:{})
  };
  const key=JSON.stringify(payload);if(pingRequest.current.key!==key)pingRequest.current={key,id:crypto.randomUUID()};
  setPingBusy(true);setPingError('');
  try{
   const entity=await cloudRequest<CloudEntity>('entities.create',{...payload,request_id:pingRequest.current.id});
   if(entity.kind!=='ping'||typeof entity.id!=='string'||!entity.id)throw Error('The server did not confirm the created Ping.');
   setPublishedPing(entity.id);setPingApproved(false);p.notify('Your Ping was published in Motion.');
  }catch(e){setPingError(e instanceof Error?e.message:'Ping publication was not confirmed.');}
  finally{setPingBusy(false);}
 }
 const target=plan?.actions.some(a=>a.id==='open-workflow')?intentTarget(plan,'open-workflow'):null;
 const peopleTarget=plan?.actions.some(a=>a.id==='find-people')?intentTarget(plan,'find-people'):null;
 const recentEventResults=[...p.messages].reverse().find(message=>message.role==='assistant'&&message.events?.length)?.events??[];
 const recentPingResults=[...p.messages].reverse().find(message=>message.role==='assistant'&&message.pings?.length)?.pings??[];
 function eventCard(event:ViolaEventResult){
  return <article className="vw-event-card" key={`${event.reference.source}:${event.reference.id}`}>
   <header><AppGlyph name="motion" size={23}/><span><button className="vw-event-title" type="button" onClick={()=>{p.onClose();p.open(event.reference.source==='zuri_entities'?'event':'external-event',event.reference.id);}}>{event.title}</button><small>{event.source} · {event.status==='ongoing'?'Happening now':'Upcoming'}</small></span>{event.visibility==='private'&&<small>Private</small>}</header>
   <p>{new Date(event.startsAt).toLocaleString('en-GB',{timeZone:'Africa/Kampala',dateStyle:'medium',timeStyle:'short'})} EAT{event.location.venue||event.location.city||event.location.country?` · ${[event.location.venue,event.location.city,event.location.country].filter(Boolean).join(', ')}`:''}</p>
   {event.description&&<p>{event.description}</p>}
   <div className="vw-card-actions"><button className="vw-text" onClick={()=>{p.onClose();p.open(event.reference.source==='zuri_entities'?'event':'external-event',event.reference.id);}}>View event <AppGlyph name="next" size={16}/></button></div>
  </article>;
 }
 function pingCard(ping:ViolaPingResult){
  return <article className="vw-ping-card" key={ping.reference.id}>
   <header><AppGlyph name="motion" size={23}/><strong>{ping.title}</strong><small>{ping.status==='ongoing'?'Happening now':'Upcoming'} · {ping.visibility}</small></header>
   <p>{new Date(ping.startsAt).toLocaleString('en-GB',{timeZone:'Africa/Kampala',dateStyle:'medium',timeStyle:'short'})} EAT{ping.location.venue||ping.location.city?` · ${[ping.location.venue,ping.location.city].filter(Boolean).join(', ')}`:''}</p>
   {ping.category&&<small>{ping.category}</small>}{ping.description&&<p>{ping.description}</p>}
   {ping.capacity&&<small>Capacity including host: {ping.capacity}</small>}
   <button className="vw-text" onClick={()=>{p.onClose();p.open('ping',ping.reference.id);}}>Open Ping in Motion <AppGlyph name="next" size={16}/></button>
  </article>;
 }
 function pingDraftCard(){
  if(!pingDraft)return null;
  const privateEvent=pingDraft.linkedEvent?.visibility==='private';
  return <section className="vw-artifact vw-ping-draft" aria-label="Review Motion Ping draft">
   <header><strong>Review your Motion Ping</strong><small>NOT PUBLISHED</small></header>
   {pingDraft.linkedEvent&&<p className="vw-ping-context">For Event: <strong>{pingDraft.linkedEvent.title}</strong>{pingDraft.linkedEvent.reference.source==='zuri_entities'?' · linked to its ZURI event record':' · Motion source reference retained in this conversation'}</p>}
   <label>Ping title<input maxLength={120} value={pingDraft.title} onChange={event=>editPingDraft({title:event.target.value})}/></label>
   <label>What’s the plan?<textarea maxLength={1000} value={pingDraft.description} onChange={event=>editPingDraft({description:event.target.value})}/></label>
   <label>When · EAT (Africa/Kampala)<input type="datetime-local" value={localStart(pingDraft.startsAt)} onChange={event=>editPingDraft({startsAt:event.target.value?new Date(event.target.value+'+03:00').toISOString():null})}/></label>
   <label>Location<input maxLength={120} value={pingDraft.location} onChange={event=>editPingDraft({location:event.target.value})}/></label>
   <label>Looking for · optional<input type="number" min={1} max={100} value={pingDraft.participantCount??''} onChange={event=>editPingDraft({participantCount:event.target.value?Number(event.target.value):null})}/><small>Number of additional people; Motion capacity includes you as host.</small></label>
   <label>Category · optional<input maxLength={80} value={pingDraft.category} onChange={event=>editPingDraft({category:event.target.value})}/></label>
   <label>Visibility<select value={pingDraft.visibility??''} onChange={event=>editPingDraft({visibility:event.target.value==='public'||event.target.value==='private'?event.target.value:null,joinPolicy:event.target.value==='private'?'invite':null})}><option value="">Choose visibility</option><option value="public" disabled={privateEvent}>Public</option><option value="private">Private</option></select></label>
   {pingDraft.visibility==='public'?<label>Participation<select value={pingDraft.joinPolicy??''} onChange={event=>editPingDraft({joinPolicy:event.target.value==='open'||event.target.value==='approval'||event.target.value==='invite'?event.target.value:null})}><option value="">Choose how people respond</option><option value="open">Anyone may join</option><option value="approval">You approve requests</option><option value="invite">Invited people only</option></select></label>:pingDraft.visibility==='private'?<p>Participation: invited people only.</p>:null}
   {pingDraft.linkedEvent&&privateEvent&&pingDraft.visibility==='public'&&<p role="alert">This private Event requires a private Ping.</p>}
   {pingError&&<p role="alert" className="vw-error">{pingError}</p>}
   {publishedPing?<div role="status"><p>Published in Motion. Viola has not invited participants or confirmed attendance.</p><button className="vw-primary" onClick={()=>{p.onClose();p.open('ping',publishedPing);}}>Open published Ping <AppGlyph name="next" size={16}/></button></div>:<>
    <p>Publishing uses your signed-in Motion account and existing creation limits. A public Ping can be discovered; a private Ping is visible only under Motion’s permissions.</p>
    <label className="vw-ping-consent"><input type="checkbox" checked={pingApproved} onChange={event=>setPingApproved(event.target.checked)}/>I reviewed this Ping and explicitly approve publishing it with the selected visibility and participation rule.</label>
    {!p.canPublish&&<p>Publishing is disabled in this on-device workspace. Return to your live ZURI account to continue.</p>}
    <div className="vw-card-actions"><button className="vw-primary" disabled={!pingApproved||pingBusy||!p.canPublish} onClick={()=>void publishPing()}>{pingBusy?'Publishing…':'Publish Ping'}</button><button className="vw-text" disabled={pingBusy} onClick={()=>{setPingDraft(null);setPingApproved(false);setPingError('');}}>Cancel draft</button></div>
   </>}
  </section>;
 }
 if(!p.visible)return null;
 return createPortal(<div className="vw-host" style={theme}><div className={'viola-edgeglow'+(p.busy?' viola-edgeglow-active':'')} aria-hidden="true"/><section ref={dialog} role="dialog" tabIndex={-1} className={'vw-box vw-glass vw-simple'+(fullMode?' vw-full-mode':'')} aria-labelledby="vw-title" aria-modal="false" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();p.onClose();}}}>
 <header className="vw-header"><div><h2 id="vw-title"><AppGlyph name={p.assistant==='robert'?'sanyu':'viola'} size={22}/><button type="button" className="vw-assistant-switch" disabled={p.busy} aria-label={'Switch assistant. Current: '+(p.assistant==='robert'?'Sanyu':'Viola')} onClick={()=>p.onAssistant(p.assistant==='robert'?'viola':'robert')}>{p.assistant==='robert'?'Sanyu':'Viola'}<AppGlyph name="chevron" size={14}/></button></h2><small className="vw-workspace-name">{p.workspace.title}</small></div><button type="button" aria-label={fullMode?'Return to compact chat':'Open Full AI Mode'} aria-pressed={fullMode} onClick={()=>setFullMode(value=>!value)}><AppGlyph name={fullMode?'back':'work'} size={18}/></button>{!(p.assistant==='robert'&&p.workspace.contexts.some(context=>context.kind==='space'))&&<button type="button" aria-label="Conversation history" disabled={p.busy} onClick={()=>{if(history){setHistory(null);return;}setHistoryError('');cloudRequest<{id:string;assistant:string;title:string}[]>('ai.threads.list').then(rows=>setHistory(rows.filter(row=>row.assistant===p.assistant))).catch(()=>setHistoryError('Conversation history could not load.'));}}>◷</button>}<button type="button" onClick={newTopic} aria-label="New topic" title="New topic">↺</button><button type="button" aria-label="Close Viola" onClick={p.onClose}>×</button></header>
 {history&&<div className="vw-history" aria-label="Conversation history"><strong>Recent conversations</strong>{history.map(row=><button key={row.id} type="button" onClick={()=>void p.onRestore(row.id).catch(()=>setHistoryError('Could not open this conversation.'))}>{row.title}</button>)}{!history.length&&<small>No saved conversations yet.</small>}</div>}{historyError&&<p role="alert">{historyError}</p>}
 {p.canPublish&&p.workspace.contexts.length>0&&<PamojaSourceCards contexts={p.workspace.contexts} onOpen={(kind,id)=>{p.onClose();p.open(kind==='task'?'edit-task':kind,id);}}/>}
 {p.canPublish&&p.assistant==='viola'&&<ConversationLore workspace={p.workspace} busy={p.busy} onSelect={p.onContextSelect} onRemove={p.onContextRemove}/>}
 {p.canPublish&&<button type="button" className="vw-suggestion-link" aria-expanded={research} onClick={()=>setResearch(value=>!value)}><AppGlyph name="Find" size={18}/> Research the web</button>}
 <div ref={body} className="vw-body" aria-busy={p.busy}>
 {!p.messages.length&&!turns.length&&<p className="vw-ai-welcome">{p.assistant==='robert'?'Let’s find the next useful move for your work.':'I’m here. Start wherever you are.'}</p>}
 {!p.messages.length&&!turns.length&&<div className="vw-chips" aria-label="Ways to think together">{[['Brainstorm','Let’s brainstorm. Help me explore ideas for '],['Make a plan','Help me make a practical plan for '],['Think it through','Help me think this through: ']].map(([label,prompt])=><button key={label} type="button" onClick={()=>{p.setInput(prompt);input.current?.focus();}}>{label}</button>)}</div>}
 <div className="vw-conversation" role="log"  aria-label={p.assistant==='robert'?'Conversation with Sanyu':'Conversation with Viola'} aria-live="polite">
  {turns.map((m,i)=><div key={'local'+i} className={m.role==='user'?'vw-user':'vw-ai-message'}><p>{m.content}</p></div>)}
  {p.messages.map((m,i)=><div key={'ai'+i} className={m.role==='user'?'vw-user':'vw-ai-message'}>
   {!!m.sources?.length?<SourceDisplay content={m.content} sources={m.sources.map(s=>({...s,kind:s.kind||'knowledge' as const}))}/>:<p>{m.content}</p>}
   {i===p.messages.length-1&&m.role==='assistant'&&p.canPublish&&/\b(?:do not|don't|cannot|can.t|unable to|no access)\b.{0,100}\b(?:live|current|news|web|internet|search|headlines)\b/i.test(m.content)&&p.messages.slice(0,i).some(item=>item.role==='user')&&<button type="button" className="vw-search-retry" onClick={()=>{const previous=[...p.messages.slice(0,i)].reverse().find(item=>item.role==='user');if(previous){p.setInput(previous.content);setWebMode(true);input.current?.focus();}}}><AppGlyph name="Find" size={16}/> Retry with web search</button>}
   {i===p.messages.length-1&&!!m.events?.length&&<section className="vw-events" aria-label="Verified event matches">{m.events.map(eventCard)}</section>}
   {i===p.messages.length-1&&!!m.pings?.length&&<section className="vw-pings" aria-label="Visible Motion Ping matches">{m.pings.map(pingCard)}</section>}
  </div>)}
  {p.busy&&<div className="vw-working" role="status"><span/><span/><span/><span className="zs-sr-only">Thinking</span></div>}
 </div>
 {research&&<ResearchPanel onClose={()=>setResearch(false)}/>}
 {distribution!==null&&<DistributeConversation text={distribution} onClose={()=>setDistribution(null)} onStudio={async text=>{try{const account=await cloudRequest<{user_id:string}>('account.get');sessionStorage.setItem('zuri-studio-handoff',JSON.stringify({userId:account.user_id,text}));setDistribution(null);p.onClose();p.go({world:'rizz',tab:'Studio'});}catch{setError('Could not open this draft in Studio. Please try again.');}}}/>}
 {brief&&<AuraBrief format={brief} onOpen={(kind,id)=>{p.onClose();p.open(kind==='task'?'edit-task':kind,id);}}/>}
 {rizzDraft!==null&&<RizzDraft initial={rizzDraft} onSaved={()=>{setRizzDraft(null);p.onClose();p.go({world:'rizz',tab:'Studio'});}}/>}
 {reference&&<MotionReference key={JSON.stringify(reference)} request={reference} onOpen={(kind,id)=>{p.onClose();p.open(kind==='task'?'edit-task':kind,id);}}/>}
 {lore&&<LoreViola key={JSON.stringify(lore)} request={lore} onOpen={(kind,id)=>{p.onClose();p.open(kind==='task'?'edit-task':kind,id);}}/>}
 {creation?.kind==='offering'&&<AuraOfferingCard key={JSON.stringify(creation)} initial={creation.fields} currentSpace={p.currentSpace}/>}
 {creation&&creation.kind!=='offering'&&<section className="vw-compact" aria-label={entityNames[creation.kind]+' draft'}><strong>{entityNames[creation.kind]+(savedEntity?' created':' draft')}</strong>{savedEntity?<button className="vw-primary" onClick={()=>{p.onClose();p.open(creation.kind,savedEntity.id);}}>Open {savedEntity.title} <AppGlyph name="next" size={16}/></button>:<>{!draftVisibility&&<small>{[creation.fields.title,creation.fields.location,creation.fields.starts?.replace("T"," ")].filter(Boolean).join(" · ")}</small>}<label>Who can see it?<select value={draftVisibility||''} onChange={e=>setDraftVisibility(e.target.value==='public'?'public':e.target.value==='private'?'private':null)}><option value="">Choose visibility</option><option value="public">Public</option><option value="private">Private</option></select></label>{draftVisibility&&<EntityEditor key={creationSession} kind={creation.kind} inline initialFields={{...creation.fields,visibility:draftVisibility}} onCreated={row=>setSavedEntity(row)} onCancel={()=>setCreation(null)}/>}</>}</section>}
 {aura==='offering'&&<AuraOfferingCard currentSpace={p.currentSpace}/>}
 {aura&&aura!=='offering'&&<AuraSearchCard search={aura} onOpen={(kind,id)=>{p.onClose();p.open(kind==='task'?'edit-task':kind,id);}} go={route=>{p.onClose();p.go(route);}}/>}
 {pingDraftCard()}
 {p.intent&&!plan&&!p.busy&&<ConversationNextStep key={JSON.stringify(p.intent)} draft={p.intent} onContinue={useConversation}/>}
 {plan&&<section className="vw-artifact vw-next" aria-label="Suggested next step"><strong>{plan.title}</strong>{plan.status!=='ready'&&<p>{plan.question||plan.interpretation}</p>}
 {plan.status==='clarify'&&plan.candidates.map(c=><button className="vw-choice" key={c.id} onClick={()=>clarify(c.id)}>{c.title}<span> <AppGlyph name="next" size={16}/></span></button>)}
 {plan.missing.includes('audience')&&<div className="vw-chips"><button onClick={()=>clarify(plan.request.goal??'',{...plan.request.details,audience:'personal'})}>For me</button><button onClick={()=>clarify(plan.request.goal??'',{...plan.request.details,audience:'business'})}>For my business</button></div>}
 {plan.missing.includes('location')&&<form className="vw-location" onSubmit={e=>{e.preventDefault();clarify(plan.request.goal??'',{...plan.request.details,location:String(new FormData(e.currentTarget).get('location')||'')});}}><label>Which town or area?<input name="location" required maxLength={80} placeholder="For example, Jinja"/></label><button className="vw-primary">Continue</button></form>}
 {plan.status==='ready'&&<><p>{plan.steps[0]?.detail}</p><div className="vw-card-actions">{peopleTarget&&<button className="vw-text" onClick={()=>{p.onClose();p.go(parseRoute(peopleTarget.href!));}}>{peopleTarget.label} <AppGlyph name="next" size={16}/></button>}{!peopleTarget&&<button className="vw-primary" onClick={()=>{setTaskOpen(!taskOpen);setApproval('');}}>Make this a task <AppGlyph name="next" size={16}/></button>}{target&&(target.scope==='app'?<button className="vw-text" onClick={()=>{p.onClose();p.go(parseRoute(target.href!));}}>{target.label} <AppGlyph name="next" size={16}/></button>:null)}</div><details className="vw-path"><summary>A little more detail</summary><ol>{plan.steps.map((s,i)=><li key={s.id}><span>{i+1}</span><div><strong>{s.title}</strong><p>{s.detail}</p></div></li>)}</ol></details></>}
 {taskOpen&&plan.status==='ready'&&<div className="vw-task-draft"><label>Your next step<textarea value={task} onChange={e=>{setTask(e.target.value);setApproval('');setNotice('');}} maxLength={500}/></label><label>When · optional<input type="date" value={date} onChange={e=>{setDate(e.target.value);setApproval('');}}/></label>{approval?<div className="vw-review"><strong>{task}</strong><p>{date||'No date selected'} · Saves one goal and linked task on this device. Nothing is sent, booked or published.</p><button className="vw-primary" onClick={save}>Confirm & add to Planner</button><button className="vw-text" onClick={()=>setApproval('')}>Keep editing</button></div>:<button className="vw-primary" onClick={()=>{try{setApproval(intentTaskReview(p.data,plan,{title:task,dueDate:date}));setError('');}catch(e){setError((e as Error).message);}}}>Review this task <AppGlyph name="next" size={16}/></button>}</div>}
 </section>}
 {notice&&<div className="vw-success" role="status"><span>✓</span>{notice}<button onClick={()=>{p.onClose();p.go({world:'motion',tab:'Planner'});}}>Open Planner <AppGlyph name="next" size={16}/></button></div>}
 {error&&<p className="vw-error" role="alert">{error}</p>}{p.error&&p.enabled!==false&&<p className="vw-error" role="alert">{p.error}</p>}
 </div>
 <footer className="vw-compose">
 {p.workspace.contexts.length>0&&<div className="vw-selected-contexts" aria-label="Conversation context">{p.workspace.contexts.map(context=><span key={context.kind+':'+context.id}><AppGlyph name={context.kind==='space'||context.kind==='society'?'aura':context.kind==='channel'?'rizz':context.kind==='event'||context.kind==='ping'?'motion':'lore'} size={15}/><span>{context.label||context.kind}</span><button type="button" disabled={p.busy} aria-label={'Remove '+(context.label||context.kind)+' from conversation'} onClick={()=>p.onContextRemove(context)}><AppGlyph name="close" size={13}/></button></span>)}</div>}
 <div className="vw-compose-tools">
  <button type="button" disabled={p.busy} aria-label="Take a photo or video" title="Camera" onClick={()=>cameraFile.current?.click()}><AppGlyph name="camera" size={19}/></button>
  <input type="file" accept="image/*,video/*" capture="environment" hidden ref={cameraFile} onChange={e=>{attachMedia(e.currentTarget.files?.[0]);e.currentTarget.value='';}}/>
  <button type="button" disabled={p.busy} aria-label="Choose photo or video" title="Photo library" onClick={()=>mediaFile.current?.click()}><AppGlyph name="media" size={19}/></button>
  <input type="file" accept="image/*,video/*" hidden ref={mediaFile} onChange={e=>{attachMedia(e.currentTarget.files?.[0]);e.currentTarget.value='';}}/>
  <button type="button" disabled={p.busy} aria-label="Attach text note" title="Text note" onClick={()=>textFile.current?.click()}><AppGlyph name="note" size={19}/></button>
  <input type="file" accept=".txt,.md,text/plain,text/markdown" hidden ref={textFile} onChange={e=>{void attachNote(e.currentTarget.files?.[0]);e.currentTarget.value='';}}/>
  <button type="button" disabled={p.busy} aria-expanded={capabilities} aria-label="Choose Pamoja context" onClick={()=>{p.setInput(p.input.replace(/\s*$/, '')+' @');setCapabilities(false);setMotionMenu(false);input.current?.focus();}}>@</button>
  {p.assistant==='viola'?<><button type="button" disabled={p.busy} aria-label="Distribute to Rizz" title="Distribute" onClick={distribute}><AppGlyph name="rizz" size={18}/></button><button type="button" disabled={p.busy} aria-expanded={motionMenu} aria-label="Create in Motion" title="Create Motion" onClick={()=>{setMotionMenu(value=>!value);setCapabilities(false);}}><AppGlyph name="motion" size={18}/></button><button type="button" disabled={p.busy} aria-label="Record to Lore" title="Record to Lore" onClick={recordToLore}><AppGlyph name="lore" size={18}/></button></>:<button type="button" disabled={p.busy} aria-label="Add Aura Space context" title="Aura Space" onClick={addSpaceContext}><AppGlyph name="aura" size={18}/></button>}
 </div>
 {attachment&&<div className="vw-note-preview"><span>{attachment.name}</span><button type="button" onClick={()=>setAttachment(null)} aria-label="Remove note"><AppGlyph name="close" size={15}/></button></div>}
 {media&&<div className="vw-media-preview"><span>{media.file.type.startsWith('video/')?<video src={media.url} muted playsInline/>:<img src={media.url} alt="Attachment preview"/>}</span><small>{media.file.name}<br/>Private until you choose where it belongs.</small><button type="button" onClick={removeMedia} aria-label="Remove attachment"><AppGlyph name="close" size={15}/></button></div>}
 {capabilities&&<PamojaMentions initialQuery={p.input.match(/(?:^|\s)@([a-z]+)$/i)?.[1]||''} onChoose={item=>{
  const context={kind:item.kind,id:item.id,label:item.title};
  if(item.imported||!validConversationContext(context)){setError('This item cannot be attached as conversation context yet. Open it in ZURI to check its details.');return;}
  if(!p.onContextSelect(context)){setError('You can attach up to four items. Remove one to add another.');return;}
  p.setInput(p.input.replace(/(?:^|\s)@[a-z]*$/i,'').trim());setError('');setCapabilities(false);input.current?.focus();
 }}/>}
 {motionMenu&&<div className="vw-motion-choices" aria-label="Create in Motion"><button type="button" onClick={()=>createMotion('ping')}>Create Ping</button><button type="button" onClick={()=>createMotion('event')}>Create Event</button><button type="button" onClick={()=>{p.onClose();p.open('new-task','new');}}>Add Planner task</button></div>}
 <div className="vw-web-answer"><button type="button" disabled={p.busy||!p.canPublish} aria-pressed={webMode} onClick={()=>{setWebMode(value=>!value);setError('');input.current?.focus();}}><AppGlyph name="Find" size={16}/> {webMode?'Web search on':'Search web'}</button>{webMode?<small>Your next message goes to web search and uses research credits.</small>:!p.canPublish?<small>Sign in to search the web.</small>:/\b(?:latest|today|current|recent|news|headlines)\b/i.test(p.input)?<small>Looking for current information? Turn on web search.</small>:null}</div><form onSubmit={e=>{e.preventDefault();submit();}}><textarea ref={input} aria-label={p.assistant==='robert'?'Message Sanyu':'Message Viola'} placeholder="What do you wanna get done?" value={p.input} onChange={e=>{p.setInput(e.target.value);setApproval('');if(/(?:^|\s)@[a-z]{1,}$/i.test(e.target.value)){setCapabilities(true);setMotionMenu(false);}else setCapabilities(false);}} rows={2} maxLength={1500} required disabled={p.busy}/><button aria-label={webMode?'Search web and send':p.assistant==='robert'?'Send to Sanyu':'Send to Viola'} disabled={p.busy||!p.input.trim()}><AppGlyph name="send" size={20}/></button></form></footer>
 </section></div>,document.body);
}
