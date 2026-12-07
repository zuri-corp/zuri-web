import test from 'node:test';
import assert from 'node:assert/strict';
import {isSharedDiscoverySource} from '../src/experience/opportunityModel.ts';
test('shared discovery excludes X and Twitter sources including subdomains',()=>{for(const url of ['https://x.com/person/status/1','https://twitter.com/a/status/1','https://mobile.twitter.com/a','https://t.co/a'])assert.equal(isSharedDiscoverySource(url),false);assert.equal(isSharedDiscoverySource('https://example.org/events'),true);assert.equal(isSharedDiscoverySource('http://example.org'),false);assert.equal(isSharedDiscoverySource('https://notx.com'),true);});
