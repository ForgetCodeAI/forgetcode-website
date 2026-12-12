/* Local speech adapters expose the same media clock as HTMLAudioElement. */
(function(root){
  'use strict';
  const cancelled=()=>new DOMException('Cancelled','AbortError');
  async function kitten(text,signal,{token,voice,host}) {
    const response=await fetch('/api/speech',{method:'POST',signal,headers:{'Content-Type':'application/json','X-Tensor-Lens-Token':token},body:JSON.stringify({text,voice})});
    if(!response.ok){const data=await response.json();throw Error(data.error||'Local voice generation failed.');}
    const blob=await response.blob();if(signal.aborted)throw cancelled();
    const url=URL.createObjectURL(blob),audio=new Audio();audio.id='lessonAudio';audio.hidden=true;
    audio.destroy=()=>{audio.pause();audio.removeAttribute('src');audio.load();audio.remove();URL.revokeObjectURL(url);};
    host.append(audio);
    try{
      await new Promise((resolve,reject)=>{
        const finish=error=>{signal.removeEventListener('abort',abort);audio.onloadedmetadata=null;audio.onerror=null;error?reject(error):resolve();};
        const abort=()=>finish(cancelled());
        signal.addEventListener('abort',abort,{once:true});
        audio.onloadedmetadata=()=>finish(Number.isFinite(audio.duration)&&audio.duration>0?null:Error('Invalid local audio duration.'));
        audio.onerror=()=>finish(Error('Local audio could not be decoded.'));
        audio.src=url;if(signal.aborted)abort();
      });
      return audio;
    }catch(error){audio.destroy();throw error;}
  }
  function clockClip(seconds) {
    let elapsed=0,started=null,rate=1;
    const clip={duration:seconds,ended:false,error:null,
      get currentTime(){return elapsed+(started===null?0:(performance.now()-started)/1000*rate);},
      set currentTime(v){elapsed=v;started=null;},
      get playbackRate(){return rate;},
      set playbackRate(v){const playing=started!==null;elapsed=this.currentTime;rate=v;started=playing?performance.now():null;},
      play(){if(started===null)started=performance.now();return Promise.resolve();},
      pause(){elapsed=this.currentTime;started=null;},destroy(){this.pause();}};
    return clip;
  }
  function silent(seconds){const clip=clockClip(seconds);Object.defineProperty(clip,'ended',{get:()=>clip.currentTime>=seconds});return clip;}
  function system(text,signal) {
    if(signal.aborted)throw cancelled();
    const synthesis=root.speechSynthesis,voice=synthesis?.getVoices().find(v=>v.localService&&v.lang.startsWith('en'));
    if(!voice)throw Error('No local English system voice. Choose Kitten or Silent.');
    const clip=clockClip(Math.max(2,text.split(/\s+/).length/2.5));
    let utterance=null,offset=0,wanted=false;
    const startClock=clip.play.bind(clip),stopClock=clip.pause.bind(clip);
    clip.play=async()=>{
      wanted=true;
      if(utterance){synthesis.resume();await startClock();return;}
      offset=Math.min(.99,clip.currentTime/clip.duration);
      // System speech cannot seek an audio file: restart at the nearest word.
      const words=text.split(/\s+/),start=Math.floor(offset*words.length);
      utterance=new SpeechSynthesisUtterance(words.slice(start).join(' '));
      utterance.voice=voice;utterance.rate=clip.playbackRate;
      utterance.onstart=()=>{if(wanted)startClock();else synthesis.pause();};
      utterance.onend=()=>{stopClock();clip.ended=true;};
      utterance.onerror=e=>{stopClock();clip.error=Error(`System voice: ${e.error}. Choose Kitten or Silent.`);};
      synthesis.resume();synthesis.speak(utterance);
    };
    clip.pause=()=>{wanted=false;synthesis.pause();stopClock();};
    clip.destroy=()=>{wanted=false;if(utterance){utterance.onstart=utterance.onend=utterance.onerror=null;}synthesis.cancel();utterance=null;stopClock();};
    return clip;
  }
  root.TutorialVoice={kitten,system,silent};
})(window);
