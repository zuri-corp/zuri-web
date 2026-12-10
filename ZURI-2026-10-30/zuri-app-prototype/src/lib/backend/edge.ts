/** Bounded request parsing used by ZURI's standalone Edge Functions. */
export async function edgeBytes(request:Request,limit:number):Promise<Uint8Array>{
 if(Number(request.headers.get('content-length'))>limit)throw Error('size');
 const reader=request.body?.getReader();if(!reader)return new Uint8Array();let length=0;const chunks:Uint8Array[]=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>limit){await reader.cancel();throw Error('size');}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(length);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}return bytes;
}
export async function edgeJson(request:Request,limit=64000):Promise<Record<string,any>>{
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw Error('content');
 let value:unknown;try{value=JSON.parse(new TextDecoder().decode(await edgeBytes(request,limit)));}catch(error){if(error instanceof Error&&error.message==='size')throw error;throw Error('json');}
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('json');return value as Record<string,any>;
}
export function mediaMime(bytes:Uint8Array):string|null{
 const starts=(values:number[])=>values.every((value,index)=>bytes[index]===value),text=(from:number,to:number)=>new TextDecoder().decode(bytes.slice(from,to));
 if(starts([255,216,255]))return 'image/jpeg';if(starts([137,80,78,71,13,10,26,10]))return 'image/png';if(text(0,4)==='RIFF'&&text(8,12)==='WEBP')return 'image/webp';if(text(0,5)==='%PDF-')return 'application/pdf';if(text(4,8)==='ftyp'&&['isom','iso2','mp41','mp42','avc1'].includes(text(8,12)))return 'video/mp4';return null;
}
export function databaseStatus(code?:string|null):number{return ({'42501':403,'22023':400,'23505':409,'23514':400,'23502':400,'22P02':400,'40001':409,'P0001':429} as Record<string,number>)[code||'']??503;}
