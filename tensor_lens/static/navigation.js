/* A single execution-derived cursor shared by code, history and the player. */
(function(root){
  'use strict';
  function build(events,tutorial,source){
    const steps=tutorial?.code===source?tutorial.steps:[];
    const bindings=new Map();
    for(const step of steps){
      const event=events.filter(e=>e.line===step.line&&(step.op?e.op===step.op:e.kind===step.kind))[step.occurrence];
      if(event)bindings.set(event.id,step);
    }
    // A trailing Python snapshot of an operator's own line is redundant for
    // navigation. Keep standalone Python/control-flow events and loop visits.
    let lastLine=null,hadOperation=false;
    return events.filter(e=>{
      if(e.line!==lastLine){lastLine=e.line;hadOperation=false;}
      if(e.kind!=='line'){hadOperation=true;return true;}
      const keep=!hadOperation;hadOperation=false;return keep;
    }).map(event=>({event,step:bindings.get(event.id)||null}));
  }
  function lineIndex(entries,line,current=0){
    const matches=entries.map((e,i)=>e.event.line===line?i:-1).filter(i=>i>=0);
    if(!matches.length)return -1;
    // Stay in the current loop visit where possible; otherwise take the next
    // visit, then wrap. A code-line click shows the last operation on that visit.
    let index=matches.includes(current)?current:matches.find(i=>i>=current)??matches[0];
    while(entries[index+1]?.event.line===line)index++;
    return index;
  }
  function decode(value,count){
    if(!count)return {index:0,progress:0};
    const position=Math.max(0,Math.min(count,Number(value)/1000));
    const index=Math.min(count-1,Math.floor(position));
    return {index,progress:position-index};
  }
  function encode(index,progress){return Math.round((index+progress)*1000);}
  const api={build,lineIndex,decode,encode};
  if(typeof module!=='undefined')module.exports=api;else root.ExecutionNavigation=api;
})(typeof window!=='undefined'?window:globalThis);
