import test from 'node:test';
import assert from 'node:assert/strict';
import {tiktokAuthorizationUrl,parseTikTokToken} from '../src/experience/tiktokOAuth.ts';
const base={clientKey:'key',redirectUri:'https://example.com/callback',state:'a'.repeat(40),scopes:['user.info.basic','video.publish']};
test('authorization retains exact callback, state and explicit scopes',()=>{const url=new URL(tiktokAuthorizationUrl(base));assert.equal(url.searchParams.get('redirect_uri'),base.redirectUri);assert.equal(url.searchParams.get('state'),base.state);assert.equal(url.searchParams.get('scope'),'user.info.basic,video.publish');});
test('unsafe callbacks, state and scopes are rejected',()=>{assert.throws(()=>tiktokAuthorizationUrl({...base,redirectUri:'http://example.com/callback'}));assert.throws(()=>tiktokAuthorizationUrl({...base,state:'weak'}));assert.throws(()=>tiktokAuthorizationUrl({...base,scopes:['unexpected']}));});
test('token response requires usable credentials',()=>{assert.throws(()=>parseTikTokToken({access_token:'x'}));assert.equal(parseTikTokToken({open_id:'id',access_token:'access',refresh_token:'refresh',expires_in:60,scope:'user.info.basic'}).openId,'id');});
