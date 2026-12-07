import {useEffect,useState} from 'react';
import {AppGlyph} from './AppGlyph';
import './tiktok-handoff.css';

type Props={caption:string;file:File|null;onClose:()=>void};
/** A user-initiated device handoff; it does not connect or post to TikTok. */
export default function TikTokHandoff({caption,file,onClose}:Props){
 const [notice,setNotice]=useState('');
 const [url,setUrl]=useState('');
 useEffect(()=>{if(!file){setUrl('');return;}const next=URL.createObjectURL(file);setUrl(next);return()=>URL.revokeObjectURL(next);},[file]);
 let canShare=false;try{canShare=!!file&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]});}catch{/* The device can still use the download option. */}
 async function share(){if(!file||!canShare)return;setNotice('');try{await navigator.share({files:[file],...(caption?{text:caption}:{})});setNotice('Share sheet opened. Finish your post in the app you choose.');}catch(error){if(error instanceof DOMException&&error.name==='AbortError')return;setNotice('Could not open the share sheet. Download the media and upload it in TikTok.');}}
 async function copy(){try{await navigator.clipboard.writeText(caption);setNotice('Caption copied. Paste it when you post.');}catch{setNotice('Copy unavailable. Select the caption below and copy it manually.');}}
 return <section className="tiktok-handoff" role="dialog" aria-label="Share to TikTok"><header><strong>Share to TikTok</strong><button type="button" className="zs-text-button" aria-label="Close TikTok sharing" onClick={onClose}><AppGlyph name="close" size={20}/></button></header><p>Choose TikTok in your phone’s share sheet, or download your media and upload it there. You finish and publish in TikTok. Copy the caption separately if your device does not include it.</p>{file&&<p><strong>{file.name}</strong> · {file.type.startsWith('video/')?'Video':'Photo'}</p>}{caption&&<><label>Caption<textarea readOnly value={caption} rows={2}/></label><button type="button" className="zs-text-button" onClick={()=>void copy()}>Copy caption</button></>}{canShare&&<button type="button" className="zs-primary" onClick={()=>void share()}>Share media</button>}{file&&url&&<a className="zs-text-button" href={url} download={file.name}>Download media</a>}{!file&&<p>Add a photo or video in Studio to share media.</p>}<a className="zs-text-button" href="https://www.tiktok.com/upload" target="_blank" rel="noopener noreferrer">Open TikTok</a>{notice&&<p role="status">{notice}</p>}</section>;
}
