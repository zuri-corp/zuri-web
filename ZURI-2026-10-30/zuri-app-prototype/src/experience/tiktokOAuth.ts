/** TikTok OAuth web primitives. Server only: the caller must persist and consume
 * a cryptographically random, single-use state bound to the ZURI user before exchange. */
export const TIKTOK_AUTH_URL = 'https://www.tiktok.com/v2/auth/authorize/';
export const TIKTOK_TOKEN_URL = 'https://open.tiktokapis.com/v2/oauth/token/';
const allowedScopes = new Set(['user.info.basic','video.upload','video.publish']);
export function tiktokAuthorizationUrl(config:{clientKey:string;redirectUri:string;state:string;scopes:string[]}):string {
 const uri=new URL(config.redirectUri);
 if(uri.protocol!=='https:'||uri.search||uri.hash||uri.username||uri.password)throw new Error('A registered, static HTTPS callback is required.');
 if(!config.clientKey.trim()||!/^[A-Za-z0-9_-]{32,128}$/.test(config.state))throw new Error('Invalid OAuth configuration or state.');
 const scopes=[...new Set(config.scopes)];
 if(!scopes.length||scopes.some(scope=>!allowedScopes.has(scope)))throw new Error('Unsupported TikTok scope.');
 const url=new URL(TIKTOK_AUTH_URL);
 url.search=new URLSearchParams({client_key:config.clientKey,response_type:'code',scope:scopes.join(','),redirect_uri:config.redirectUri,state:config.state}).toString();
 return url.toString();
}
/** Validate provider response without accepting client-supplied identity. Never log the result. */
export function parseTikTokToken(value:unknown):{openId:string;accessToken:string;refreshToken:string;expiresIn:number;scopes:string[]} {
 if(!value||typeof value!=='object')throw new Error('TikTok authorization could not be confirmed.');
 const v=value as Record<string,unknown>;
 if(typeof v.open_id!=='string'||!v.open_id||typeof v.access_token!=='string'||!v.access_token||typeof v.refresh_token!=='string'||!v.refresh_token||typeof v.expires_in!=='number'||!Number.isFinite(v.expires_in)||v.expires_in<=0||typeof v.scope!=='string')throw new Error('TikTok authorization could not be confirmed.');
 return {openId:v.open_id,accessToken:v.access_token,refreshToken:v.refresh_token,expiresIn:v.expires_in,scopes:v.scope.split(',').map(s=>s.trim()).filter(Boolean)};
}
