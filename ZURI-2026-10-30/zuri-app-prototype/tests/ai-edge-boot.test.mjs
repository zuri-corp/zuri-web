import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const bundle=readFileSync(new URL('../supabase/deploy/zuri-ai.ts',import.meta.url),'utf8');
const entry=readFileSync(new URL('../supabase/functions/zuri-ai/index.ts',import.meta.url),'utf8');
test('the Edge entry point imports the exported AI handlers and starts one server',()=>{
 assert.match(entry,/import\s*\{\s*aiRequest\s*,\s*aiStatus\s*\}\s*from/);
 assert.match(bundle,/export\s*\{\s*aiRequest\s*,\s*aiStatus\s*\}/);
 assert.equal((entry.match(/Deno\.serve\(/g)||[]).length,1);
 assert.equal((bundle.match(/Deno\.serve\(/g)||[]).length,0);
});
