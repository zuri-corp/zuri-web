import {AppGlyph} from './AppGlyph';
import {worlds,type Route,type World} from './model';
import './web-workspace.css';
type Props={route:Route;launch:(world:World)=>void;go:(route:Route)=>void;onViola:()=>void};
export default function WebWorkspace({route,launch,go,onViola}:Props){
 const destinations:World[]=['lounge','aura','motion','rizz','lore'];
 return <aside className="zw-app-rail" aria-label="ZURI workspace navigation">
  <button type="button" className="zw-app-brand" onClick={()=>launch('lounge')} aria-label="ZURI Lounge"><img src={import.meta.env.BASE_URL+'brand/zuri-dark.png'} alt="ZURI"/></button>
  <p className="zw-app-eyebrow">YOUR WORLD, CONNECTED</p>
  <nav aria-label="Your worlds">{destinations.map(world=><button type="button" key={world} aria-current={route.world===world?'page':undefined} onClick={()=>launch(world)}><span style={{color:worlds[world].color}}><AppGlyph name={world} size={24}/></span><span>{worlds[world].name}</span></button>)}</nav>
  <div className="zw-app-shortcuts"><p className="zw-app-eyebrow">QUICK ACCESS</p><button type="button" onClick={()=>go({world:'motion',tab:'Planner'})}><AppGlyph name="Planner" size={18}/> Planner</button><button type="button" onClick={()=>go({world:'lore',tab:'Chapters'})}><AppGlyph name="Chapters" size={18}/> Chapters</button><button type="button" onClick={()=>go({world:'rizz',tab:'Chats'})}><AppGlyph name="Chats" size={18}/> Chats</button></div>
  <div className="zw-app-bottom"><button type="button" className="zw-app-ai" onClick={onViola}><AppGlyph name="viola" size={24}/><span><strong>Ask Viola</strong><small>Think, create, find your next step</small></span></button><button type="button" onClick={()=>go({world:'lore',tab:'Profile'})}><AppGlyph name="Profile" size={20}/> Your profile</button></div>
 </aside>;
}
