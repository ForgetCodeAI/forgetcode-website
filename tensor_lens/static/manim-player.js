/* A paused video follows TutorialPlayback's audio clock. It never runs a second clock. */
(function(root){
  'use strict';
  const mediaPath=/^\/tutorial-media\/[a-z0-9_-]+\/[a-z0-9_-]+\.(mp4|jpg)$/;
  function validMedia(media){
    return !!media&&media.renderer==='manim'&&mediaPath.test(media.src)&&media.src.endsWith('.mp4')&&mediaPath.test(media.poster)&&media.poster.endsWith('.jpg')&&Number.isFinite(media.duration)&&media.duration>0&&media.duration<=120&&/^[a-f0-9]{64}$/.test(media.source_sha256);
  }
  function timeFor(progress,duration){return Math.max(0,Math.min(duration-1/30,Math.max(0,Math.min(1,progress))*duration));}
  class ManimVideo {
    constructor(video,media,onError=()=>{}){
      this.video=video;this.media=media;this.progress=0;this.disposed=false;this.failure=null;this.onError=onError;
      this.flush=this.flush.bind(this);
      this.failed=()=>{if(this.disposed)return;this.failure=Error('The tutorial animation could not load. Reload to retry.');this.onError(this.failure);};
      video.muted=true;video.playsInline=true;video.preload='auto';video.controls=false;
      video.poster=media.poster;
      video.addEventListener('loadeddata',this.flush);
      video.addEventListener('seeked',this.flush);
      video.addEventListener('error',this.failed);
      video.src=media.src;
    }
    seek(progress){this.progress=Math.max(0,Math.min(1,progress));this.flush();}
    flush(){
      const v=this.video;
      if(this.disposed||this.failure||v.readyState<2||v.seeking)return;
      const duration=Number.isFinite(v.duration)&&v.duration>0?v.duration:this.media.duration;
      const target=timeFor(this.progress,duration);
      // Coalesce pending seeks to the latest audio frame, including backwards scrubs.
      if(Math.abs(v.currentTime-target)>1/60)v.currentTime=target;
    }
    ready(signal){
      if(signal.aborted||this.disposed)return Promise.reject(new DOMException('Cancelled','AbortError'));
      if(this.failure)return Promise.reject(this.failure);
      if(this.video.readyState>=2)return Promise.resolve();
      return new Promise((resolve,reject)=>{
        const v=this.video;
        const done=error=>{clearTimeout(timer);v.removeEventListener('loadeddata',loaded);v.removeEventListener('error',failed);signal.removeEventListener('abort',aborted);error?reject(error):resolve();};
        const loaded=()=>done(),failed=()=>done(this.failure||Error('Unable to load the tutorial animation.'));
        const aborted=()=>done(new DOMException('Cancelled','AbortError'));
        const timer=setTimeout(()=>done(Error('The tutorial animation took too long to load. Press Play to retry.')),20000);
        v.addEventListener('loadeddata',loaded,{once:true});v.addEventListener('error',failed,{once:true});signal.addEventListener('abort',aborted,{once:true});
      });
    }
    destroy(){
      if(this.disposed)return;this.disposed=true;
      const v=this.video;v.pause();v.removeEventListener('loadeddata',this.flush);v.removeEventListener('seeked',this.flush);v.removeEventListener('error',this.failed);v.removeAttribute('src');v.load();
    }
  }
  class AuthoredScene {
    constructor(host,step,event,onError=()=>{},options={}){
      this.host=host;this.step=step;this.progress=0;this.disposed=false;this.renderer=null;this.fallback=false;
      this.onError=onError;
      this.loadRenderer=options.loadRenderer||(()=>import('/manim-web/volume.js'));
      this.createVideo=options.createVideo||((host,media)=>{
        const video=document.createElement('video');video.setAttribute('aria-label','Animated tutorial transformation');video.setAttribute('disablepictureinpicture','');host.replaceChildren(video);
        return new ManimVideo(video,media,onError);
      });
      this.initializing=this.loadRenderer().then(module=>{
        if(this.disposed)return;
        const renderer=module.createVolumeScene(host,step,event,{onContextLost:()=>{
          if(this.disposed)return;
          this.useFallback();this.onError(Error('Animation switched to video. Press Play to continue from here.'));
        }});
        if(this.disposed||this.fallback){renderer.destroy();return;}
        this.renderer=renderer;host.dataset.renderer='manim-web';renderer.seek(this.progress);
      }).catch(()=>{if(!this.disposed)this.useFallback();});
    }
    useFallback(){
      if(this.disposed||this.fallback)return;
      this.fallback=true;this.renderer?.destroy();this.host.replaceChildren();
      this.renderer=this.createVideo(this.host,this.step.media);
      this.host.dataset.renderer='manim-video';this.renderer.seek(this.progress);
    }
    seek(progress){
      this.progress=Math.max(0,Math.min(1,progress));
      if(this.disposed)return;
      try{this.renderer?.seek(this.progress);}catch{this.useFallback();}
    }
    async ready(signal){
      if(signal.aborted||this.disposed)throw new DOMException('Cancelled','AbortError');
      await this.initializing;
      if(signal.aborted||this.disposed)throw new DOMException('Cancelled','AbortError');
      if(this.renderer?.ready)await this.renderer.ready(signal);
    }
    destroy(){if(this.disposed)return;this.disposed=true;this.renderer?.destroy();this.renderer=null;}
  }
  const api={ManimVideo,AuthoredScene,validMedia,timeFor};
  if(typeof module!=='undefined')module.exports=api;else root.ManimMedia=api;
})(typeof window==='undefined'?globalThis:window);
