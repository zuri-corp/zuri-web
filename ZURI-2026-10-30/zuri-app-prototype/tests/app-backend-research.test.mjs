import test from 'node:test';
import assert from 'node:assert/strict';
import {tavilySearchBody,readTavilySources,searchTavily,researchFailure} from '../supabase/functions/_shared/tavily.ts';
test('provider failures are actionable without leaking raw response bodies or tokens',async()=>{
 for(const [status,match] of [[401,/credentials/],[403,/denied/],[429,/rate limiting/],[432,/usage limit/],[433,/usage limit/],[500,/unavailable/]]){
  await assert.rejects(searchTavily('Example','secret-key',async()=>new Response('private',{status})),error=>{
   assert.match(researchFailure(error),match);
   assert.doesNotMatch(error.message+researchFailure(error),/secret-key|private/);
   return true;
  });
 }
 await assert.rejects(searchTavily('Example','secret-key',async()=>{throw Error('private');}),/provider_network/);
 await assert.rejects(searchTavily('Example','secret-key',async()=>new Response('private')),/provider_response/);
});
test('pasted bearer credentials are sent with a single prefix',async()=>{
 let auth;
 await searchTavily('Example',' "Bearer secret-key" ',async(_,init)=>{auth=init.headers.Authorization;return Response.json({results:[]});});
 assert.equal(auth,'Bearer secret-key');
});
import {edgeJson,edgeBytes,mediaMime,databaseStatus} from '../src/lib/backend/edge.ts';
test('Tavily request uses only the supplied question, basic depth and excludes X',()=>{const body=tavilySearchBody('  rugby in Kampala  ');assert.equal(body.query,'rugby in Kampala');assert.equal(body.search_depth,'basic');assert.equal(body.max_results,5);assert.deepEqual(body.exclude_domains,['x.com','twitter.com','t.co']);assert.throws(()=>tavilySearchBody(''));assert.throws(()=>tavilySearchBody('a'.repeat(501)));});
test('Tavily results reject unsafe URLs and shared X sources, deduplicate and bound snippets',()=>{const sources=readTavilySources({results:[{title:'Good',url:'https://example.com/article',content:'x'.repeat(1600)},{title:'Duplicate',url:'https://example.com/article',content:'same'},{title:'X',url:'https://mobile.twitter.com/test',content:'private'},{title:'Bad',url:'javascript:alert(1)',content:'bad'}]});assert.equal(sources.length,1);assert.equal(sources[0].snippet.length,1200);assert.equal(sources[0].title,'Good');});
test('Tavily secret stays in the server request header',async()=>{let observed;const sources=await searchTavily('Example','secret-key',async(url,init)=>{observed={url,init};return new Response(JSON.stringify({results:[]}),{status:200});});assert.equal(sources.length,0);assert.equal(observed.url,'https://api.tavily.com/search');assert.equal(observed.init.headers.Authorization,'Bearer secret-key');assert.equal(observed.init.body.includes('secret-key'),false);});
test('edge JSON rejects oversized and invalid requests',async()=>{await assert.rejects(edgeJson(new Request('https://example.org',{method:'POST',headers:{'content-type':'application/json'},body:'{"x":1}'}),3),/size/);await assert.rejects(edgeJson(new Request('https://example.org',{method:'POST',headers:{'content-type':'application/json'},body:'['})),/json/);assert.equal(databaseStatus('42501'),403);assert.equal(mediaMime(new Uint8Array([255,216,255,0])),'image/jpeg');});
