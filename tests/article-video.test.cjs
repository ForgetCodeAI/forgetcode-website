const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {validMedia,durationLabel,remembered,remember}=require('../tensor_lens/static/article-video.js');
const media={id:'clip-intro-v1',title:'How CLIP works',src:'/tutorial-media/clip-intro-v1/intro.mp4',poster:'/tutorial-media/clip-intro-v1/poster.jpg',captions:'/tutorial-media/clip-intro-v1/intro.vtt',duration:130,chapters:[{title:'Pairs',start:0},{title:'Encoders',start:15}],transcript:[{title:'Pairs',text:'Pictures and words.'}]};
test('video descriptors require versioned local assets and ordered in-range chapters',()=>{
 assert.equal(validMedia(media),true);assert.equal(durationLabel(130.9),'2:10');
 for(const change of [{src:'https://example.com/video.mp4'},{poster:'/tutorial-media/../a.jpg'},{captions:'/tutorial-media/clip-intro-v1/a.mp4'},{duration:NaN},{chapters:[{title:'A',start:90},{title:'B',start:10}]},{chapters:[{title:'End',start:131}]},{id:undefined}])assert.equal(validMedia({...media,...change}),false);
});
test('view preference tolerates blocked storage',()=>{
 const storage={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};assert.equal(remembered(storage,'k'),false);assert.doesNotThrow(()=>remember(storage,'k'));
});
function setup(store=new Map()){
 class Element{
  constructor(){this.attrs={};this.children=[];this.hidden=false;this.currentTime=0;this.ended=false;this.plays=0;this.pauses=0;}
  setAttribute(k,v){this.attrs[k]=v;}getAttribute(k){return this.attrs[k];}removeAttribute(k){delete this.attrs[k];}append(...v){this.children.push(...v);}focus(){this.focused=true;}load(){}pause(){this.pauses++;}async play(){this.plays++;this.onplay?.();}
 }
 class Host extends Element{
  constructor(){super();this.events=[];}
  attachShadow(){const nodes={};this.shadowRoot={querySelector:s=>nodes[s]??(nodes[s]=new Element())};}
  dispatchEvent(event){this.events.push(event);}
 }
 let Component;const context={HTMLElement:Host,CustomEvent,document:{createElement:()=>new Element()},localStorage:{getItem:key=>store.get(key),setItem:(k,v)=>store.set(k,v)},customElements:{define(name,type){assert.equal(name,'article-video');Component=type;}}};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../tensor_lens/static/article-video.js'),'utf8'),context);
 const instance=new Component();instance.setAttribute('media',JSON.stringify(media));instance.connectedCallback();return {instance,store,Component};
}
test('no autoplay or video download on arrival; opening, closing and repeat visits work',async()=>{
 const {instance:v,store,Component}=setup();assert.equal(v.video.src,undefined);assert.equal(v.video.plays,0);
 await v.open();assert.equal(v.video.src,media.src);assert.equal(v.video.plays,1);assert.equal(v.find('track').src,media.captions);assert.equal(v.find('.screen').hidden,false);assert.equal(v.events[0].type,'article-video-play');
 v.collapse();assert.ok(v.video.pauses>0);assert.equal(v.find('.screen').hidden,true);assert.equal(store.get('forget-code-intro:clip-intro-v1'),'seen');
 const next=new Component();next.setAttribute('media',JSON.stringify(media));next.connectedCallback();assert.equal(next.find('.preview').hidden,true);assert.equal(next.find('.compact').hidden,false);assert.equal(next.video.src,undefined);
});
test('chapter seeking, replay and disposal retain native video behavior',async()=>{
 const {instance:v}=setup();await v.open();v.find('select').value='15';v.find('select').onchange();assert.equal(v.video.currentTime,15);
 v.video.currentTime=120;v.video.ontimeupdate();assert.equal(v.seen,true);v.video.ended=true;v.video.onended();await v.open();assert.equal(v.video.currentTime,0);
 v.disconnectedCallback();assert.ok(v.video.pauses>0);assert.equal(v.loaded,false);
});
test('starting a video pauses code players and other videos, but not itself',()=>{
 const listeners={};let codePauses=0,otherPauses=0,selfPauses=0;
 const active={pause(){selfPauses++;}},other={pause(){otherPauses++;}};
 const document={addEventListener:(name,fn)=>listeners[name]=fn,querySelectorAll:selector=>selector==='tensor-player'?[{pause(){codePauses++;}}]:[active,other]};
 const reader=fs.readFileSync(require.resolve('../tensor_lens/static/reader.js'),'utf8');const line=reader.split('\n').find(s=>s.startsWith("document.addEventListener('article-video-play'"));
 vm.runInNewContext(line,{document});listeners['article-video-play']({target:active});assert.equal(codePauses,1);assert.equal(otherPauses,1);assert.equal(selfPauses,0);
});
test('starting a code player pauses the intro video',()=>{
 const listeners={};let videoPauses=0,otherCodePauses=0;
 const active={closest(){return null;}},other={pause(){otherCodePauses++;}};
 const document={addEventListener:(name,fn)=>listeners[name]=fn,querySelectorAll:selector=>selector==='article-video'?[{pause(){videoPauses++;}}]:[active,other]};
 const reader=fs.readFileSync(require.resolve('../tensor_lens/static/reader.js'),'utf8');const line=reader.split('\n').find(s=>s.startsWith("document.addEventListener('player-progress'"));
 vm.runInNewContext(line,{document});listeners['player-progress']({target:active,detail:{playing:true}});assert.equal(videoPauses,1);assert.equal(otherCodePauses,1);
});
