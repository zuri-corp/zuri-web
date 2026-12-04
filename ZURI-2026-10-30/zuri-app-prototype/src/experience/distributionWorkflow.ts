import type {DeliveryState, SocialPlatform} from './socialConnector';

/** A reviewed destination is independent of every other destination. */
export type DistributionTarget = {id:string; platform:SocialPlatform; accountId?:string; text:string; mediaIds:string[]; status:DeliveryState; approvedAt?:string; scheduledAt?:string; externalId?:string};
export type DistributionPlan = {id:string; ownerId:string; title:string; targets:DistributionTarget[]};
export function approveTarget(target:DistributionTarget, at:string):DistributionTarget {
 if (!target.text.trim() && !target.mediaIds.length) throw new Error('Add text or media before approving.');
 if (!Number.isFinite(Date.parse(at))) throw new Error('A valid approval time is required.');
 if (!['draft','ready'].includes(target.status)) throw new Error('This destination cannot be approved now.');
 return {...target, status:'ready', approvedAt:at};
}
export function scheduleTarget(target:DistributionTarget, at:string, now:string):DistributionTarget {
 if (target.status!=='ready'||!target.approvedAt) throw new Error('Review the destination first.');
 const when=Date.parse(at),current=Date.parse(now);
 if (!Number.isFinite(when)||!Number.isFinite(current)||when<=current) throw new Error('Choose a future time.');
 return {...target,status:'scheduled',scheduledAt:new Date(when).toISOString()};
}
/** Any edit invalidates approval and schedule. Published targets cannot be edited in place. */
export function editTarget(target:DistributionTarget, changes:Pick<DistributionTarget,'text'|'mediaIds'>):DistributionTarget {
 if (!['draft','ready','scheduled'].includes(target.status)) throw new Error('Create a new draft for this destination.');
 return {...target,...changes,mediaIds:[...changes.mediaIds],status:'draft',approvedAt:undefined,scheduledAt:undefined};
}
export function handoffOpened(target:DistributionTarget):DistributionTarget {
 if (target.status!=='ready'||!target.approvedAt) throw new Error('Review this destination before sharing.');
 return {...target,status:'handoff_opened'};
}
