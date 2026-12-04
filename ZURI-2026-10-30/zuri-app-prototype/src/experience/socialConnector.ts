/** Shared vocabulary for future social connectors. No provider is connected by this module. */
export type SocialPlatform = 'zuri' | 'instagram' | 'tiktok' | 'youtube' | 'x' | 'whatsapp' | 'snapchat';
export type DeliveryState = 'draft' | 'ready' | 'scheduled' | 'publishing' | 'published' | 'failed' | 'handoff_opened' | 'unknown';
export type SocialCapability = { platform: SocialPlatform; label: string; delivery: 'zuri' | 'handoff' | 'unavailable'; mediaTransferred: boolean; insights: boolean };
/** Capabilities describe the current ZURI implementation, not all provider APIs. */
export const SOCIAL_CAPABILITIES: readonly SocialCapability[] = [
 {platform:'zuri',label:'ZURI Channel',delivery:'zuri',mediaTransferred:true,insights:false},
 {platform:'whatsapp',label:'WhatsApp',delivery:'handoff',mediaTransferred:false,insights:false},
 {platform:'x',label:'X',delivery:'handoff',mediaTransferred:false,insights:false},
 {platform:'instagram',label:'Instagram',delivery:'unavailable',mediaTransferred:false,insights:false},
 {platform:'tiktok',label:'TikTok',delivery:'handoff',mediaTransferred:false,insights:false},
 {platform:'youtube',label:'YouTube',delivery:'handoff',mediaTransferred:false,insights:false},
 {platform:'snapchat',label:'Snapchat',delivery:'handoff',mediaTransferred:false,insights:false},
];
export type DestinationDraft = { platform:SocialPlatform; accountId?:string; text:string; mediaIds:string[]; scheduledAt?:string; status:DeliveryState };
export interface SocialConnector {
 readonly platform: SocialPlatform;
 /** Provider calls must be server-side and scoped to the acting user and account. */
 validate(draft:DestinationDraft):Promise<{ok:boolean;issues:string[]}>;
 publish(draft:DestinationDraft,idempotencyKey:string):Promise<{status:'published'|'unknown';externalId?:string}>;
}
export function canRetryAutomatically(status:DeliveryState):boolean { return status==='ready'; }

