import {AppGlyph,SectionGlyph} from './AppGlyph';
import {worlds,type Route,type World} from './model';
type Props={route:Route;launch:(world:World)=>void;go:(route:Route)=>void;onViola:()=>void};
const destinations:World[]=['lounge','aura','motion','rizz','lore'];
const worldDescriptions:Record<World,string>={lounge:'Your day',aura:'Places & people',motion:'Plans & events',rizz:'Share & connect',lore:'Your story'};
export default function WebWorkspace({route,launch,go,onViola}:Props){
 const current=worlds[route.world];
 return <aside className="zw-app-rail" aria-label="ZURI workspace navigation">
  <button type="button" className="zw-app-brand" onClick={()=>launch('lounge')} aria-label="ZURI Lounge"><img className="zw-brand-light" src={import.meta.env.BASE_URL+'brand/zuri-dark.png'} alt="ZURI"/><img className="zw-brand-dark" src={import.meta.env.BASE_URL+'brand/zuri.png'} alt=""/></button>
  <div className="zw-rail-scroll"><p className="zw-app-eyebrow">YOUR WORLD</p>
   <nav className="zw-world-nav" aria-label="Your worlds">{destinations.map(world=><button type="button" className="zw-world-button" key={world} aria-current={route.world===world?'page':undefined} onClick={()=>launch(world)}><span className="zw-world-icon"><AppGlyph name={world} size={25}/></span><span className="zw-world-copy"><strong>{worlds[world].name}</strong><small>{worldDescriptions[world]}</small></span></button>)}</nav>
   {current.tabs.length>0&&<div className="zw-section-nav"><p className="zw-app-eyebrow">IN {current.name.toUpperCase()}</p><nav aria-label={`${current.name} sections`}>{current.tabs.map(tab=><button type="button" key={tab} aria-current={route.tab===tab&&!route.kind?'page':undefined} onClick={()=>go({world:route.world,tab})}><SectionGlyph name={tab} active={route.tab===tab}/><span>{tab}</span></button>)}</nav></div>}
  </div>
  <div className="zw-app-bottom"><button type="button" className="zw-app-ai" onClick={onViola}><AppGlyph name="viola" size={27}/><span><strong>Ask Viola</strong><small>Think it through together</small></span><AppGlyph name="next" size={15}/></button><button type="button" className="zw-app-profile" onClick={()=>go({world:'lore',tab:'Profile'})}><AppGlyph name="Profile" size={20}/><span>Your profile</span><AppGlyph name="next" size={15}/></button></div>
 </aside>;
}
