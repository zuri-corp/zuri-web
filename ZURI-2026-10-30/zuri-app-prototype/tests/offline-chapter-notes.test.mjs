import test from 'node:test';
import assert from 'node:assert/strict';
import {mergePendingNote} from '../src/experience/offlineNoteMerge.ts';
const record={id:'chapter',owner_id:'owner',kind:'chapter',revision:2,created_at:'',updated_at:'',content:{entries:[{id:'existing',text:'before'}],title:'Work'}};
const note={id:'new',ownerId:'owner',chapterId:'chapter',text:'A note',createdAt:'2026-01-01T00:00:00Z',status:'pending'};
test('appends note without dropping remote content',()=>{const result=mergePendingNote(record,note);assert.equal(result.entries.length,2);assert.equal(result.title,'Work');assert.equal(record.content.entries.length,1);});
test('acknowledged note is not duplicated',()=>{assert.equal(mergePendingNote({...record,content:{entries:[{id:'new'}]}},note),null);});
test('does not merge across account or Chapter boundaries',()=>{assert.throws(()=>mergePendingNote(record,{...note,ownerId:'other'}));assert.throws(()=>mergePendingNote(record,{...note,chapterId:'other'}));});
