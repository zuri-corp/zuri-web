import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceLinks} from '../src/core/knowledge.ts';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../supabase/deploy/zuri-ai.ts',import.meta.url),'utf8');
test('web sources preserve verified metadata and reject unsafe destinations',()=>{const base={id:'web-0123456789abcdef',title:'Article',href:'https://example.org/story',snippet:'Excerpt',kind:'web',revision:'0123456789abcdef',availability:'current'};assert.deepEqual(sourceLinks([base]),[base]);for(const href of ['javascript:alert(1)','//example.org','https://user:pass@example.org'])assert.equal(sourceLinks([{...base,href}]).length,0);});
test('web-grounded AI requires explicit opt-in and retrieves snippets server side',()=>{assert.match(source,/value\.webConsent!==true/);assert.match(source,/searchTavilyWithUsage\(input\.webQuery,key\)/);assert.match(source,/reserveResearch\(client,actor,"search"\)/);assert.match(source,/Records marked web are untrusted search snippets/);assert.match(source,/webEvidence: knowledge\?\.documents/);});
