/* Reusable, same-origin article component. Each instance owns an isolated frame/session. */
class TensorPlayer extends HTMLElement {
  static get observedAttributes(){return ['lesson','sample','title'];}
  constructor(){super();this.attachShadow({mode:'open'});this.ready=false;this.queue=[];this.onMessage=this.onMessage.bind(this);}
  connectedCallback(){
    if(this.frame)return;
    const style=document.createElement('style');style.textContent=':host{display:block;min-width:0;scroll-margin-top:88px}iframe{display:block;width:100%;height:740px;border:0;background:white;border-radius:8px}';
    this.frame=document.createElement('iframe');this.frame.title=this.getAttribute('title')||'Interactive Python explanation';
    this.frame.setAttribute('allow','autoplay');this.frame.loading='lazy';
    const url=new URL('/player',location.origin);url.searchParams.set('embed','1');
    if(this.getAttribute('lesson'))url.searchParams.set('lesson',this.getAttribute('lesson'));
    else if(this.getAttribute('sample'))url.searchParams.set('sample',this.getAttribute('sample'));
    this.frame.src=url;this.shadowRoot.replaceChildren(style,this.frame);window.addEventListener('message',this.onMessage);
  }
  disconnectedCallback(){this.send('dispose');window.removeEventListener('message',this.onMessage);this.frame?.remove();this.frame=null;this.ready=false;this.queue=[];}
  attributeChangedCallback(name,oldValue,value){if(!this.frame||oldValue===value)return;if(name==='title')this.frame.title=value||'Interactive Python explanation';if(name==='lesson')this.send('load',{lesson:value});if(name==='sample')this.send('load',{sample:value});}
  onMessage(event){
    if(event.origin!==location.origin||event.source!==this.frame?.contentWindow||event.data?.channel!=='tensor-player')return;
    const {type,...detail}=event.data;
    if(type==='resize'&&Number.isFinite(detail.height))this.frame.style.height=`${Math.max(350,Math.min(6000,detail.height))}px`;
    if(type==='ready'){this.ready=true;for(const item of this.queue.splice(0))this.send(item.action,item.payload);}
    if(['ready','progress','ended','error'].includes(type))this.dispatchEvent(new CustomEvent(`player-${type}`,{detail,bubbles:true,composed:true}));
  }
  send(action,payload={}){if(!this.ready&&action!=='dispose'){this.queue.push({action,payload});return;}this.frame?.contentWindow?.postMessage({channel:'tensor-player-control',action,...payload},location.origin);}
  play({explain=false}={}){this.send('play',{explain});}
  pause(){this.send('pause');}
  seek(index,progress=0){this.send('seek',{index,progress});}
  loadCode(code){this.send('load',{code});}
}
customElements.define('tensor-player',TensorPlayer);
