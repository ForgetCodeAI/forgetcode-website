/* Declarative tutorial scripts; no evaluation or generated executable code. */
(function(root){
  'use strict';
  function validateManifest(data){
    if(data?.version!==1||!Array.isArray(data.tutorials)||data.tutorials.length>30)throw Error('Unsupported tutorial manifest.');
    const ids=new Set();
    for(const t of data.tutorials){
      if(!/^[a-z0-9_-]+$/.test(t.id)||ids.has(t.id)||typeof t.title!=='string'||typeof t.description!=='string'||typeof t.code!=='string'||t.code.length>100000||!Array.isArray(t.steps)||!t.steps.length||t.steps.length>100)throw Error('Invalid tutorial definition.');
      ids.add(t.id);const stepIds=new Set();
      for(const s of t.steps){
        if(typeof s.id!=='string'||stepIds.has(s.id)||typeof s.title!=='string'||typeof s.caption!=='string'||s.caption.length>1600||!Number.isInteger(s.line)||s.line<1||s.line>t.code.split('\n').length||!Number.isInteger(s.occurrence)||s.occurrence<0||(s.op?typeof s.op!=='string'||!/^[a-zA-Z_]\w*\.[a-zA-Z_]\w*\.[a-zA-Z_]\w*$/.test(s.op):!['line','output'].includes(s.kind))||!Number.isFinite(s.duration_ms)||s.duration_ms<1000||s.duration_ms>20000)throw Error('Invalid tutorial scene.');
        stepIds.add(s.id);
        if(s.media&&(!/^\/tutorial-media\/[a-z0-9_-]+\/[a-z0-9_-]+\.mp4$/.test(s.media.src)||!/^\/tutorial-media\/[a-z0-9_-]+\/[a-z0-9_-]+\.jpg$/.test(s.media.poster)||s.media.renderer!=='manim'||!Number.isFinite(s.media.duration)||s.media.duration<=0||s.media.duration>120||!/^[a-f0-9]{64}$/.test(s.media.source_sha256)))throw Error('Invalid tutorial media.');
        if(s.cues){if(!Array.isArray(s.cues)||s.cues.length>20)throw Error('Invalid tutorial cues.');let previous=-1;for(const cue of s.cues){if(!Number.isFinite(cue.at)||cue.at<0||cue.at>1||cue.at<previous||typeof cue.text!=='string'||cue.text.length>1600)throw Error('Invalid tutorial cue.');previous=cue.at;}}
      }
    }
    return data.tutorials;
  }
  function matchesSource(tutorial,source){return !!tutorial&&tutorial.code===source;}
  function bind(tutorial,source,events){
    if(!matchesSource(tutorial,source))return [];
    return tutorial.steps.map(step=>({step,event:events.filter(e=>e.line===step.line&&(step.op?e.op===step.op:e.kind===step.kind))[step.occurrence]||null}));
  }
  function captionAt(step,progress){let text=step.caption;for(const c of step.cues||[])if(progress>=c.at)text=c.text;return text;}
  const api={validateManifest,matchesSource,bind,captionAt};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TutorialScript=api;
})(typeof window!=='undefined'?window:globalThis);
