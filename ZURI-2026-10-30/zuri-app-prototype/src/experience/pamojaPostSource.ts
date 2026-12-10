export type PostSource={id:string;title:string;description:string};
export async function fetchPostSource(id:string,read:(action:string,payload:{id:string})=>Promise<unknown>):Promise<PostSource>{
 const value=await read('social.post',{id});
 if(!value||typeof value!=='object')throw Error('Post unavailable');
 const post=value as {id?:unknown;kind?:unknown;body?:unknown;title?:unknown;context_title?:unknown};
 if(post.id!==id||post.kind!=='post'||typeof post.body!=='string')throw Error('Post unavailable');
 const title=typeof post.title==='string'&&post.title.trim()?post.title:typeof post.context_title==='string'&&post.context_title.trim()?post.context_title:'Post';
 return {id,title:title.slice(0,120),description:post.body.slice(0,180)};
}
