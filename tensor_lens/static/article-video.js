/* Authored MP4 introduction. No WebGL, narration generation or runtime inference. */
(function(root){
 'use strict';
 const mediaPath=(value,extension)=>typeof value==='string'&&new RegExp('^/tutorial-media/[a-z0-9_-]+/[a-z0-9_-]+\\.'+extension+'$').test(value);
 function validMedia(m){return !!m&&typeof m.id==='string'&&/^[a-z0-9-]+$/.test(m.id)&&typeof m.title==='string'&&mediaPath(m.src,'mp4')&&mediaPath(m.poster,'jpg')&&mediaPath(m.captions,'vtt')&&Number.isFinite(m.duration)&&m.duration>0&&Array.isArray(m.chapters)&&m.chapters.every((c,i)=>typeof c.title==='string'&&Number.isFinite(c.start)&&c.start>=0&&c.start<m.duration&&(!i||c.start>m.chapters[i-1].start));}
 const durationLabel=seconds=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
 const remembered=(storage,key)=>{try{return storage.getItem(key)==='seen';}catch{return false;}};
 const remember=(storage,key)=>{try{storage.setItem(key,'seen');}catch{}};
 if(typeof module!=='undefined')module.exports={validMedia,durationLabel,remembered,remember};
 if(!root.customElements)return;
 const svg=(kind)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${kind==='play'?'<path d="m9 5 11 7-11 7Z" fill="currentColor" stroke="none"/>':'<path d="m6 6 12 12M6 18 18 6"/>'}</svg>`;
 class ArticleVideo extends HTMLElement{
  constructor(){super();this.attachShadow({mode:'open'});this.media=null;this.loaded=false;}
  connectedCallback(){if(!this.media)this.initialize();}
  initialize(){
   let media;try{media=JSON.parse(this.getAttribute('media'));}catch{return;}
   if(!validMedia(media))return;this.media=media;this.key='forget-code-intro:'+media.id;
   this.shadowRoot.innerHTML=`<style>
    :host{display:block;margin:0 auto 30px;max-width:960px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#303438}*{box-sizing:border-box}[hidden]{display:none!important}button,select{font:inherit}button{cursor:pointer}button:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid #337ab7;outline-offset:4px}
    .preview{position:relative;max-width:960px;margin:auto;padding:20px;border:1px solid #d8e3eb;border-radius:18px;background:#fff;box-shadow:0 6px 24px #24496308}.launch{display:flex;align-items:center;gap:32px;width:100%;min-width:0;border:0;background:none;text-align:left;padding:0;color:inherit}.thumb{position:relative;flex:0 0 42%;aspect-ratio:16/9;border-radius:11px;overflow:hidden;background:#111820}.thumb img,.compact-thumb img{width:100%;height:100%;object-fit:cover;display:block}.play,.compact-play{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;place-items:center;background:#fffffff2;color:#263c4a;border-radius:50%;width:56px;height:56px;box-shadow:0 2px 16px #0003}.play svg,.compact-play svg{width:26px;height:26px}svg{width:17px;height:17px;flex-shrink:0}.copy,.compact-copy{display:flex;flex-direction:column;align-items:flex-start;gap:12px;flex:1;min-width:0}.copy{padding-bottom:14px}.copy strong,.compact-title{font-size:26px;line-height:1.25;font-weight:600;letter-spacing:-.65px;color:#263b49}.copy small,.compact-meta{font-size:13px;line-height:1.6;font-weight:400;color:#7b8085}.watch-action,.compact-label{display:inline-flex;align-items:center;gap:8px;margin-top:5px;padding:10px 15px;border-radius:8px;background:#337ab7;color:#fff;font-size:13px;line-height:1.4;font-weight:550}.skip{position:absolute;right:18px;bottom:10px;border:0;background:none;padding:6px;color:#7d858b;font-size:11px;white-space:nowrap}.preview:hover{border-color:#a9c2d2}.launch:hover .watch-action,.compact:hover .compact-label{background:#286799}
    .compact{width:100%;max-width:960px;margin:auto;display:flex;align-items:center;gap:32px;border:1px solid #d8e3eb;border-radius:18px;background:#fff;padding:20px;text-align:left;color:#344f62;box-shadow:0 6px 24px #24496308}.compact-thumb{position:relative;flex:0 0 42%;aspect-ratio:16/9;border-radius:11px;overflow:hidden;background:#111820}.compact-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.compact time{font:inherit;color:inherit}.compact:hover{border-color:#a9c2d2}

    .screen{border:1px solid #e1e5e7;border-radius:12px;overflow:hidden;background:#fff}.screen-header{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;gap:16px;font-size:12px;color:#65717a}.close{display:flex;align-items:center;gap:6px;padding:5px;border:0;background:none;color:#65717a;font-size:11px}.film{display:block;width:100%;aspect-ratio:16/9;background:#111820}.tools{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;color:#7b8288;font-size:11px}.tools label{display:flex;align-items:center;gap:8px}.tools select{max-width:240px;border:1px solid #e3e6e8;border-radius:5px;padding:5px;background:#fff;color:#596973;font-size:11px}details{padding:0 14px 14px;font-size:12px;color:#667078}summary{cursor:pointer}details section{max-width:680px;margin:20px auto}details h3{font-size:14px;font-weight:600;color:#384651}details p{font-size:14px;line-height:1.8}.error{padding:12px 14px;margin:0;color:#9c4c3b;font-size:13px}::cue{font:16px sans-serif;background:#111820e6;color:#fff}
    @media(max-width:600px){.preview{padding:14px 14px 36px}.launch,.compact{flex-direction:column;align-items:stretch;gap:18px}.thumb,.compact-thumb{flex-basis:auto;width:100%}.play,.compact-play{width:48px;height:48px}.play svg,.compact-play svg{width:23px;height:23px}.copy{padding-bottom:0}.copy,.compact-copy{gap:8px}.copy strong,.compact-title{font-size:23px;letter-spacing:-.4px}.copy small,.compact-meta{font-size:12px}.skip{right:12px;bottom:8px;font-size:10px;padding:5px}.compact{padding:14px}.watch-action,.compact-label{padding:9px 13px;font-size:12px}.tools{align-items:flex-start;flex-wrap:wrap}.tools select{max-width:210px}.screen-header{font-size:11px}.close span{display:none}::cue{font-size:13px}}

   </style><div class="preview"><button class="launch"><span class="thumb"><img alt="" loading="lazy"><span class="play">${svg('play')}</span></span><span class="copy"><strong></strong><small></small><span class="watch-action">${svg('play')}Watch introduction</span></span></button><button class="skip">Skip intro</button></div><button class="compact" hidden><span class="compact-thumb"><img alt="" loading="lazy"><span class="compact-play">${svg('play')}</span></span><span class="compact-copy"><strong class="compact-title"></strong><span class="compact-meta"><time></time><span>· A narrated visual introduction</span></span><span class="compact-label">Watch introduction</span></span></button><section class="screen" hidden><div class="screen-header"><span></span><button class="close" aria-label="Close video and return to reading"><span>Back to reading</span>${svg('close')}</button></div><video class="film" controls playsinline preload="none"><track kind="captions" srclang="en" label="English"></video><p class="error" role="status" hidden></p><div class="tools"><span>Illustrative vectors · computed probabilities</span><label>Chapters <select aria-label="Jump to video chapter"></select></label></div><details><summary>Read transcript</summary><div class="transcript"></div></details></section>`;
   const find=s=>this.shadowRoot.querySelector(s);this.find=find;this.video=find('video');
   find('img').src=media.poster;find('.compact-thumb img').src=media.poster;find('.copy strong').textContent=media.title;find('.compact-title').textContent=media.title;find('.copy small').textContent=durationLabel(media.duration)+' · A narrated visual introduction';find('.compact time').textContent=durationLabel(media.duration);find('.screen-header>span').textContent=media.title;
   this.video.poster=media.poster;this.video.setAttribute('aria-label',media.title);
   for(const c of media.chapters){const option=document.createElement('option');option.value=c.start;option.textContent=durationLabel(c.start)+' · '+c.title;find('select').append(option);}
   for(const c of media.transcript||[]){const section=document.createElement('section'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=c.title;p.textContent=c.text;section.append(h,p);find('.transcript').append(section);}
   find('details').hidden=!media.transcript?.length;
   find('.launch').onclick=find('.compact').onclick=()=>this.open();find('.skip').onclick=()=>this.collapse();find('.close').onclick=()=>{this.collapse();find('.compact').focus();};
   find('select').onchange=()=>{this.video.currentTime=Number(find('select').value);};
   this.video.onplay=()=>this.dispatchEvent(new CustomEvent('article-video-play',{bubbles:true,composed:true}));
   this.video.ontimeupdate=()=>{const chapter=media.chapters.findLast(c=>c.start<=this.video.currentTime);if(chapter)find('select').value=chapter.start;if(this.video.currentTime>=media.duration*.9)this.markSeen();};
   this.video.onended=()=>{this.markSeen();find('.compact-label').textContent='Rewatch introduction';};
   this.video.onerror=()=>{find('.error').textContent='The video could not load. Try opening it again, or read the transcript below.';find('.error').hidden=false;};
   try{this.store=localStorage;}catch{this.store=null;}this.seen=remembered(this.store,this.key);this.collapsedView();
  }
  collapsedView(){this.find('.screen').hidden=true;this.find('.preview').hidden=this.seen;this.find('.compact').hidden=!this.seen;}
  markSeen(){this.seen=true;remember(this.store,this.key);}
  async open(){
   if(!this.media)return;this.find('.preview').hidden=true;this.find('.compact').hidden=true;this.find('.screen').hidden=false;this.find('.error').hidden=true;
   if(!this.loaded){this.video.src=this.media.src;this.find('track').src=this.media.captions;this.loaded=true;}
   else if(this.video.ended)this.video.currentTime=0;
   try{await this.video.play();}catch(error){if(error.name!=='AbortError'&&error.name!=='NotAllowedError'){this.find('.error').textContent='Press Play to retry the video, or read the transcript.';this.find('.error').hidden=false;}}
  }
  pause(){this.video?.pause();}
  collapse(){if(!this.media)return;this.pause();this.markSeen();this.collapsedView();}
  disconnectedCallback(){this.pause();if(this.video){this.video.removeAttribute('src');this.video.load();}this.loaded=false;}
 }
 root.customElements.define('article-video',ArticleVideo);root.ArticleVideoMedia={validMedia};
})(typeof window==='undefined'?globalThis:window);
