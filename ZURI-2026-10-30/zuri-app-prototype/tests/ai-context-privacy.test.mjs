import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../supabase/deploy/zuri-ai.ts',import.meta.url),'utf8');
const start=source.indexOf('async function loadConversationContexts(contexts, client) {');
const end=source.indexOf('/** Advisory only.',start);
assert.ok(start>=0&&end>start,'server context loader exists');
const load=runInNewContext('('+source.slice(start,end).trim()+')');
const chapter={kind:'chapter',id:'chapter-a'},space={kind:'space',id:'space-a'},post={kind:'post',id:'post-a'};
function client(records={},knowledge=[]){
 const filters=[];return {filters,async rpc(_name,{action,payload}){const value=records[action+':'+payload.id];return value??{data:null,error:'denied'};},from(table){assert.equal(table,'zuri_space_knowledge');return {select(){return this},eq(key,value){filters.push([key,value]);return this},order(){return this},limit(){return Promise.resolve({data:knowledge,error:null})}}}};
}
test('private Chapter and post records denied to another account are omitted',async()=>{
 const rows=await load([chapter,post],client());assert.equal(rows.length,0);
});
test('authorized Chapter returns only bounded recent notes',async()=>{
 const entries=Array.from({length:12},(_,i)=>({text:'note '+i,created_at:'2026-12-06'}));
 const rows=await load([chapter],client({'records.get:chapter-a':{data:{kind:'chapter',content:{title:'Work',entries}}}}));
 assert.equal(rows[0].recent_notes.length,8);assert.equal(rows[0].recent_notes[0].text,'note 4');
});
test('unreadable Space never triggers knowledge or offerings retrieval',async()=>{
 const c=client({'objects.summary:space-a':{data:{readable:false,entity:{kind:'space',title:'Private'}}}});assert.equal((await load([space],c)).length,0);assert.equal(c.filters.length,0);
});
test('Space context scopes knowledge to that Space and customer audience, and omits unpublished offerings',async()=>{
 const c=client({'objects.summary:space-a':{data:{readable:true,entity:{kind:'space',title:'Shop'}}},'objects.offerings:space-a':{data:[{title:'Visible',published:true},{title:'Private',published:false}]}},[{id:'1',title:'Hours',body:'Open'}]);
 const rows=await load([space],c);assert.equal(rows[0].offerings.length,1);assert.equal(rows[0].offerings[0].title,'Visible');assert.deepEqual(c.filters,[['space_id','space-a'],['audience','customer']]);assert.equal(rows[0].knowledge[0].title,'Hours');
});
test('institutional Space mode suppresses personal retrieval branches',()=>{
 assert.match(source,/institutional \? input\.contexts\.filter\(\(context\) => context\.kind === "space"\)/);
 assert.match(source,/if \(!institutional && input\.mode === "viola"/);
 assert.match(source,/const ownedKind = !institutional && input\.mode/);
});
