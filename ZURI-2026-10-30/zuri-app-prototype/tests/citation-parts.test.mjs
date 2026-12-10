import test from 'node:test';
import assert from 'node:assert/strict';
import {citationParts,validSourceHref} from '../src/experience/citationParts.ts';
test('only explicit markers for returned source IDs become citations',()=>{assert.deepEqual(citationParts('A [[source:real]] B [[source:fake]]',['real']),[{type:'text',value:'A '},{type:'citation',id:'real'},{type:'text',value:' B [[source:fake]]'}]);});
test('plain text and malformed or unreturned markers stay plain',()=>{for(const text of ['hello','[[source:missing]]','[source:real]','[[source:real id]]'])assert.deepEqual(citationParts(text,['real']),[{type:'text',value:text}]);assert.deepEqual(citationParts('',[]),[]);});
test('handles repeated known IDs without changing text order',()=>{assert.deepEqual(citationParts('[[source:a]][[source:a]]',['a']),[{type:'citation',id:'a'},{type:'citation',id:'a'}]);});

test('rejects unsafe and external internal-source destinations',()=>{for(const href of ['javascript:alert(1)','//evil.test','/\\evil.test'])assert.equal(validSourceHref('knowledge',href),false);for(const href of ['http://example.com','https://user:pass@example.com'])assert.equal(validSourceHref('web',href),false);assert.equal(validSourceHref('knowledge','/guide'),true);assert.equal(validSourceHref('web','https://example.com'),true);});
