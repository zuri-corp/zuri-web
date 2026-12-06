import type {CloudRecord} from './cloudClient';
import type {PendingChapterNote} from './offlineChapterNotes';
export function mergePendingNote(record:CloudRecord,note:PendingChapterNote){
 if(record.owner_id!==note.ownerId||record.id!==note.chapterId||record.kind!=='chapter')throw Error('Chapter is unavailable. Your note remains on this device.');
 const entries=Array.isArray(record.content.entries)?record.content.entries:[];
 if(entries.some((entry:unknown)=>!!entry&&typeof entry==='object'&&(entry as {id?:string}).id===note.id))return null;
 return {...record.content,entries:[...entries,{id:note.id,text:note.text,created_at:note.createdAt}]};
}
