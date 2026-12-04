import test from 'node:test';
import assert from 'node:assert/strict';
import {loadPublic,renderPublic} from '../api/share.js';
const id='12345678-1234-4234-8234-123456789abc';
test('only a matching public published object is returned',async()=>{let calls=0;const fetcher=async()=>{calls++;return {ok:true,json:async()=>[{id,kind:'space',status:'published',visibility:'private'}]};};assert.equal(await loadPublic(id,'space',fetcher),null);assert.equal(await loadPublic('bad','space',fetcher),null);assert.equal(calls,1);});
test('public page escapes user content and only links to fixed origin',()=>{const html=renderPublic({id,kind:'space',title:'<script>x</script>',description:'"x"',details:{location:'<img>'}},'https://zuri-app-prototype.vercel.app');assert.ok(!html.includes('<script>x</script>'));assert.ok(html.includes('&lt;script&gt;'));assert.ok(html.includes('property="og:title"'));});
