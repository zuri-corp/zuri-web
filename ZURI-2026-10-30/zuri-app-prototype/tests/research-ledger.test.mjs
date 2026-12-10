import test from 'node:test';
import assert from 'node:assert/strict';
import {providerCredits,reserveResearch,settleResearch} from '../supabase/functions/_shared/researchLedger.ts';

test('credits come only from the provider usage field',()=>{
 assert.equal(providerCredits({usage:{credits:2}}),2);
 assert.equal(providerCredits({usage:{credits:0}}),0);
 for(const value of [{},{usage:{credits:'2'}},{usage:{credits:-1}},{usage:{credits:Infinity}}])assert.equal(providerCredits(value),null);
});
test('research reservation fails closed and settles only once',async()=>{
 const calls=[];const client={rpc:async(name,args)=>{calls.push({name,args});return name==='zuri_research_reserve'?{data:'3a3e0b71-7f7c-4739-9ea8-e13950ebca90',error:null}:{data:true,error:null}}};
 const id=await reserveResearch(client,'actor','search');
 await settleResearch(client,id,1,'succeeded');
 assert.equal(calls[1].args.credits,1);
 await assert.rejects(settleResearch(client,id,null,'succeeded'),/invalid_usage/);
 await assert.rejects(reserveResearch({rpc:async()=>({data:null,error:'error'})},'actor','search'),/research_limit/);
 await assert.rejects(settleResearch({rpc:async()=>({data:false,error:null})},id,1,'succeeded'),/usage_unconfirmed/);
});
