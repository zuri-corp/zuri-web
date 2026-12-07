import {validConversationContext,type ConversationContext} from '../core/conversationEngine';
/** Calculate a reversible explicit link without changing other attached context. */
export function toggleChapterLink(contexts:ConversationContext[],chapter:ConversationContext):ConversationContext[]{
 if(chapter.kind!=='chapter'||!validConversationContext(chapter))throw Error('Chapter unavailable.');
 const exists=contexts.some(item=>item.kind==='chapter'&&item.id===chapter.id);
 const next=exists?contexts.filter(item=>!(item.kind==='chapter'&&item.id===chapter.id)):[...contexts,chapter];
 if(next.length>4)throw Error('Remove another attached context before adding this Chapter.');
 return next;
}
