import test from 'node:test';
import assert from 'node:assert/strict';
import {toggleChapterLink} from '../src/experience/conversationLoreModel.ts';
const chapter={kind:'chapter',id:'9204d2f4-609e-4659-9bb6-c75ac51188ad'},space={kind:'space',id:'a16f5310-eaf4-40af-8d11-77e8bc18ed0b'};
test('linking and unlinking a Chapter preserves other context',()=>{const linked=toggleChapterLink([space],chapter);assert.deepEqual(linked,[space,chapter]);assert.deepEqual(toggleChapterLink(linked,chapter),[space]);});
test('invalid or excessive chapter links are refused',()=>{assert.throws(()=>toggleChapterLink([], {kind:'chapter',id:'bad'}));assert.throws(()=>toggleChapterLink([space,space,space,space],chapter));});
