/* One clock for speech, subtitles, and tensor motion. No generated explanations. */
(function(root) {
  'use strict';
  function cuesFor(step){
    const byPosition=new Map([[0,{at:0,text:step.caption}]]);
    for(const cue of step.cues||[])byPosition.set(cue.at,cue);
    return [...byPosition.values()];
  }
  class TutorialPlayback {
    constructor(step, hooks) {
      this.hooks=hooks;
      this.cues=cuesFor(step);
      this.index=0;this.fraction=0;this.progress=0;this.clip=null;
      this.playing=false;this.disposed=false;this.finished=false;this.epoch=0;this.pending=null;this.raf=null;
      this.rate=1;this.schedule=hooks.schedule||root.requestAnimationFrame.bind(root);
      this.cancel=hooks.cancel||root.cancelAnimationFrame.bind(root);
    }
    draw() {
      const cue=this.cues[this.index],end=this.cues[this.index+1]?.at??1;
      this.progress=cue.at+(end-cue.at)*this.fraction;
      this.hooks.frame(this.progress,cue.text);
    }
    async play() {
      if(this.disposed||this.playing)return;
      if(this.finished)this.seek(0);
      this.playing=true;this.hooks.state(true);this.draw();
      const epoch=++this.epoch;
      try {
        if(!this.clip){
          const abort=new AbortController();this.pending=abort;this.hooks.loading?.();
          const clip=await this.hooks.load(this.cues[this.index].text,abort.signal,this.index);
          if(this.disposed||epoch!==this.epoch){clip.destroy();return;}
          this.pending=null;this.clip=clip;
          clip.currentTime=this.fraction*clip.duration;
        }
        this.clip.playbackRate=this.rate;
        await this.clip.play();
        if(epoch!==this.epoch||!this.playing)return;
        this.hooks.ready?.();this.tick();
      }catch(error){
        if(epoch!==this.epoch||this.disposed)return;
        this.pause();this.release();
        if(error.name!=='AbortError')this.hooks.error(error);
      }
    }
    tick() {
      if(!this.playing||!this.clip||this.disposed)return;
      if(this.clip.error){const error=this.clip.error;this.pause();this.release();this.hooks.error(Error(error.message||'Audio playback failed.'));return;}
      this.fraction=this.clip.ended?1:Math.min(.999999,this.clip.currentTime/this.clip.duration||0);
      this.draw();
      if(this.clip.ended){
        this.release();
        if(this.index===this.cues.length-1){this.finished=true;this.pause();this.hooks.complete();return;}
        this.index++;this.fraction=0;this.playing=false;void this.play();
      }else this.raf=this.schedule(()=>this.tick());
    }
    pause() {
      this.playing=false;this.epoch++;this.pending?.abort();this.pending=null;
      this.clip?.pause();if(this.raf!==null)this.cancel(this.raf);this.raf=null;
      this.hooks.state(false);
    }
    seek(progress) {
      this.pause();this.release();progress=Math.max(0,Math.min(1,progress));
      this.finished=progress>=1;
      this.index=0;
      this.cues.forEach((cue,i)=>{if(cue.at<=progress)this.index=i;});
      const start=this.cues[this.index].at,end=this.cues[this.index+1]?.at??1;
      this.fraction=end===start?0:(progress-start)/(end-start);this.draw();
    }
    setRate(rate){this.rate=rate;if(this.clip)this.clip.playbackRate=rate;}
    release(){this.clip?.destroy();this.clip=null;}
    destroy(){this.pause();this.release();this.disposed=true;}
  }
  const api={TutorialPlayback,cuesFor};
  if(typeof module!=='undefined')module.exports=api;else root.TutorialAudio=api;
})(typeof window!=='undefined'?window:globalThis);
