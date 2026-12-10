import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchPostSource} from '../src/experience/pamojaPostSource.ts';
test('post cards only use the current permission-checked post response',async()=>{let action;const result=await fetchPostSource('post-id',async(name,payload)=>{action={name,payload};return {id:'post-id',kind:'post',body:'A real update',context_title:'Rugby'};});assert.deepEqual(action,{name:'social.post',payload:{id:'post-id'}});assert.deepEqual(result,{id:'post-id',title:'Rugby',description:'A real update'});});
test('post cards reject unavailable, mismatched, or chat responses',async()=>{for(const value of [null,{id:'other',kind:'post',body:'wrong'},{id:'post-id',kind:'chat',body:'private chat'},{id:'post-id',kind:'post'}])await assert.rejects(fetchPostSource('post-id',async()=>value));await assert.rejects(fetchPostSource('post-id',async()=>{throw Error('Access denied');}));});
