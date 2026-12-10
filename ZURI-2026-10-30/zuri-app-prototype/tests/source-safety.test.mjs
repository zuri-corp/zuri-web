import test from 'node:test';
import assert from 'node:assert/strict';
import {readTavilySources} from '../supabase/functions/_shared/tavily.ts';
test('search results cannot embed a loopback or local source',()=>{const results=['https://127.0.0.1/x','https://host.local/x','https://outside.org:8443/x','https://example.org/a'].map(url=>({url,title:'title',content:'text'}));assert.deepEqual(readTavilySources({results}).map(row=>row.url),['https://example.org/a']);});
