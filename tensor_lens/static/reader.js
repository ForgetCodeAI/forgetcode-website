'use strict';
const $=id=>document.getElementById(id);
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich=text=>escapeHTML(text).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
const safeURL=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:'#';}catch{return '#';}};
let library,current,homeQuery='';
const linkFor=article=>current.mode==='collection'?`#collection/${current.collection.id}/${article}`:`#article/${article}`;
const entropyX=p=>46+330*p;
const entropyY=p=>158-29*Math.min(4.60517,-Math.log(p));
function entropyDiagram(caption){
  const curve=Array.from({length:100},(_,i)=>{
    const p=(i+1)/100;return `${entropyX(p).toFixed(2)},${entropyY(p).toFixed(2)}`;
  }).join(' ');
  return `<figure class="article-diagram entropy-demo">
    <div class="entropy-controls"><label>Model’s probability of cat <input type="range" min="1" max="100" value="80" aria-label="Model’s probability of cat"></label><output aria-live="polite"></output></div>
    <div class="entropy-bars" aria-hidden="true"><span class="entropy-cat"></span><span class="entropy-dog"></span></div>
    <svg viewBox="0 0 400 210" role="img" aria-label="Negative log loss starts high near zero probability and falls smoothly to zero at one hundred percent">
      <g fill="none" stroke="#d5e0e6"><path d="M46 14V158H376M46 100H376M46 42H376"/><path stroke-dasharray="4 4" d="M211 14V158"/></g>
      <g fill="#445768" font-size="13"><text x="34" y="162" text-anchor="end">0</text><text x="34" y="104" text-anchor="end">2</text><text x="34" y="46" text-anchor="end">4</text><text x="46" y="177" text-anchor="middle">0%</text><text x="211" y="177" text-anchor="middle">50%</text><text x="376" y="177" text-anchor="middle">100%</text><text x="15" y="13">Loss</text><text x="211" y="202" text-anchor="middle">Probability of the true label</text></g>
      <polyline points="${curve}" fill="none" stroke="#326b91" stroke-width="2.5"/>
      <circle r="6" fill="#326b91" stroke="white" stroke-width="2"/>
    </svg>
    <figcaption>${escapeHTML(caption)}</figcaption>
  </figure>`;
}
function mountEntropy(figure){
  const slider=figure.querySelector('input'), output=figure.querySelector('output'), dot=figure.querySelector('circle');
  const update=()=>{
    const cat=Number(slider.value), prob=cat/100, loss=(-Math.log(prob)||0).toFixed(3);
    const guess=cat===50?'tie':cat>50?'cat':'dog';
    slider.setAttribute('aria-valuetext',`${cat}% cat`);
    output.textContent=`Cat ${cat}% · Dog ${100-cat}% | Top guess: ${guess} | Loss: −ln(${prob.toFixed(2)}) = ${loss}`;
    figure.querySelector('.entropy-cat').style.width=cat+'%';
    figure.querySelector('.entropy-dog').style.width=(100-cat)+'%';
    dot.setAttribute('cx',entropyX(prob));dot.setAttribute('cy',entropyY(prob));
  };
  slider.addEventListener('input',update);update();
}
const cePets=[
  {name:'Ginger cat',label:'Cat',id:'ginger',a:[80,20],b:[95,5]},
  {name:'Floppy-eared dog',label:'Dog',id:'dog',a:[40,60],b:[5,95]},
  {name:'Striped cat',label:'Cat',id:'tabby',a:[40,60],b:[5,95]}
];
const ceTrue=(pet,model)=>pet[model][pet.label==='Cat'?0:1];
const ceLoss=p=>-Math.log(p/100);
const ceAverage=model=>cePets.reduce((sum,pet)=>sum+ceLoss(ceTrue(pet,model)),0)/cePets.length;
function cePetArt(pet){
  const {id}=pet;
  const bg={ginger:'#f9e6ce',dog:'#dceae5',tabby:'#e2e7f6'}[id];
  const fur={ginger:'#edaa65',dog:'#dcb293',tabby:'#a6aed0'}[id];
  const line='#39354a';
  const face=id==='dog'
    ? '<path d="M34 27C18 19 14 39 21 62q9 12 18-10m55-25c16-8 20 12 13 35q-9 12-18-10" fill="#855c50"/><path d="M41 61q23-14 46 0v8q-23 21-46 0Z" fill="#f9e6ce"/>'
    : '<path d="M35 47 28 17q0-4 4-3l23 19m38 14 7-30q0-4-4-3L73 33" fill="'+fur+'" stroke="'+line+'" stroke-width="2.5" stroke-linejoin="round"/><path d="m35 24 4 15 10-5m44-10-4 15-10-5" fill="#dd8f9a"/>';
  const catDetails=id==='dog'?'':(id==='tabby'?'<path d="m54 38 3 8m7-10v9m10-7-3 8m-34 5 7 2m47-2-7 2" fill="none" stroke="#67729c" stroke-width="3" stroke-linecap="round"/>':'')+'<path d="M45 63 32 60m13 8-13 2m51-7 13-3m-13 8 13 2" fill="none" stroke="#514254" stroke-width="1.4" stroke-linecap="round"/>';
  return '<svg viewBox="0 0 128 106" aria-hidden="true" focusable="false"><rect width="128" height="106" rx="14" fill="'+bg+'"/><circle cx="65" cy="54" r="39" fill="#fff" opacity=".34"/><path d="M32 98c2-15 13-23 32-23s30 8 32 23" fill="'+fur+'"/>'+(id==='dog'?'':face)+'<path d="M32 54c0-14 13-24 32-24s32 10 32 24v10c0 13-14 23-32 23S32 77 32 64Z" fill="'+fur+'" stroke="'+line+'" stroke-width="2"/>'+(id==='dog'?face:'')+catDetails+'<g fill="'+line+'"><ellipse cx="50" cy="54" rx="3.3" ry="4.4"/><ellipse cx="78" cy="54" rx="3.3" ry="4.4"/><path d="M59 61q5-3 10 0-1 5-5 5t-5-5Z"/></g><path d="M56 69q4 6 8 0 4 6 8 0" fill="none" stroke="'+line+'" stroke-width="1.8" stroke-linecap="round"/></svg>';
}
function ceFigure(kind,caption){
  const shell=(title,html)=>'<figure class="article-diagram ce-figure"><div class="ce-title">'+title+'</div>'+html+'<figcaption>'+escapeHTML(caption)+'</figcaption></figure>';
  if(kind==='ce-photos')return shell('The answer key','<div class="ce-photos">'+cePets.map((p,i)=>'<div>'+cePetArt(p)+'<b>'+p.name+'</b><span>Photo '+(i+1)+' · '+p.label+'</span></div>').join('')+'</div>');
  if(kind==='ce-tie'){
    const p=cePets[2];
    return shell('One cat. Two wrong guesses.','<div class="ce-tie"><div>'+cePetArt(p)+'<b>Actual: Cat</b></div><div class="ce-estimates">'+['a','b'].map(m=>'<div><div><b>Model '+m.toUpperCase()+'</b><span>Guessed Dog</span></div><div class="ce-bar" aria-hidden="true"><i style="width:'+p[m][0]+'%"></i></div><small><strong>Cat '+p[m][0]+'%</strong><span>Dog '+p[m][1]+'%</span></small></div>').join('')+'</div></div>');
  }
  if(kind==='ce-pick')return shell('Model A’s prediction table','<table class="ce-table"><thead><tr><th scope="col">Photo</th><th scope="col">Cat</th><th scope="col">Dog</th></tr></thead><tbody>'+cePets.map((p,i)=>'<tr><th scope="row"><strong>'+(i+1)+'. '+p.label+'</strong><small>'+p.name+'</small></th>'+p.a.map((v,j)=>'<td'+(p.label===['Cat','Dog'][j]?' class="ce-picked"':'')+'>'+v+'%'+(p.label===['Cat','Dog'][j]?'<small>✓ Pick this</small>':'')+'</td>').join('')+'</tr>').join('')+'</tbody></table>');
  if(kind==='ce-cost')return shell('From each picked probability to one penalty','<ol class="ce-cost">'+cePets.map((p,i)=>{const q=ceTrue(p,'a');return '<li><strong>'+(i+1)+'. '+p.label+'</strong><span>'+q+'%</span><span class="ce-calc">−ln('+String(q/100).padEnd(4,'0')+')</span><b>'+ceLoss(q).toFixed(3)+'</b></li>';}).join('')+'</ol><div class="ce-average"><strong>Add, then divide by 3</strong><span>Average loss</span><b>'+ceAverage('a').toFixed(3)+'</b></div>');
  return shell('What accuracy missed','<div class="ce-compare">'+['a','b'].map(m=>'<div><b>Model '+m.toUpperCase()+'</b><span>2 of 3 correct</span><strong>'+ceAverage(m).toFixed(2)+'</strong><small>Average loss</small></div>').join('')+'</div>');
}
function diagram(kind,caption){
  if(['ce-photos','ce-tie','ce-pick','ce-cost','ce-compare'].includes(kind))return ceFigure(kind,caption);
  if(kind==='cross-entropy')return entropyDiagram(caption);
  if(kind==='ce-token-axis')return '<figure class="ce-axis-figure"><img src="/ce-token-axis.svg" width="360" height="282" alt="Same two token rows: 4, 0 and 3, 1. Correct compares 4 with 0 and 3 with 1: mean loss 1.072539. Wrong compares 4 with 3 and 0 with 1: mean loss 0.313262."><figcaption>'+escapeHTML(caption)+'</figcaption></figure>';
  if(kind==='towers')return `<figure class="article-diagram towers-diagram"><div class="tower-path"><span>Image features</span><b>↓</b><strong>Image encoder<br><small>+ projection</small></strong><b>↓</b><span class="embedding">image vector <i>u</i></span></div><div class="tower-path"><span>Text tokens</span><b>↓</b><strong>Text encoder<br><small>+ projection</small></strong><b>↓</b><span class="embedding">text vector <i>v</i></span></div><div class="shared-space">normalize → compare directions → learn from pairs</div><figcaption>${escapeHTML(caption)}</figcaption></figure>`;
  return `<figure class="article-diagram pairs-diagram"><div class="pair-axis">CAPTIONS</div><div class="pair-grid"><span></span>${[0,1,2].map(j=>`<span>text ${j}</span>`).join('')}${[0,1,2].map(i=>`<span>image ${i}</span>${[0,1,2].map(j=>`<b class="${i===j?'positive':''}">${i===j?'match':'·'}</b>`).join('')}`).join('')}</div><figcaption>${escapeHTML(caption)}</figcaption></figure>`;
}
function blockHTML(block,index,articleId){
  switch(block.type){
    case 'heading':return `<h3 id="${articleId==='cross-entropy'&&block.text==='Optional: Same shape, wrong loss'?'same-shape-wrong-loss':articleId+'-section-'+index}" class="prose">${escapeHTML(block.text)}</h3>`;
    case 'paragraph':return `<p class="prose">${rich(block.text)}${block.source?` <a class="inline-source" href="${safeURL(block.source.url)}" target="_blank" rel="noopener">${escapeHTML(block.source.title)} ↗</a>`:''}</p>`;
    case 'formula':return `<figure class="formula prose"><div role="math" aria-label="${escapeHTML(block.text)}">${escapeHTML(block.text)}</div><figcaption>${escapeHTML(block.caption)}</figcaption></figure>`;
    case 'diagram':return `<div class="prose">${diagram(block.kind,block.caption)}</div>`;
    case 'callout':return `<aside class="article-callout prose"><h3>${escapeHTML(block.title)}</h3><p>${rich(block.text)}</p></aside>`;
    case 'player':return `<section class="article-player" aria-label="${escapeHTML(block.title)}"><div class="embed-heading"><span>EXPLORE THE CODE</span><span>Live Python · pause to inspect</span></div><tensor-player ${block.lesson?`lesson="${escapeHTML(block.lesson)}"`:`sample="${escapeHTML(block.sample)}"`} title="${escapeHTML(block.title)}"></tensor-player><p class="embed-caption">${block.lesson?'The explanation is authored. Every displayed tensor value comes from execution.':'Run the code, then select a line to inspect its actual values.'}</p></section>`;
    case 'code':return '<figure class="article-code prose"><div>'+escapeHTML(block.title)+'</div><pre tabindex="0" aria-label="'+escapeHTML(block.language)+' code example"><code>'+escapeHTML(block.text)+'</code></pre><figcaption>'+escapeHTML(block.caption)+'</figcaption></figure>';
    case 'video':return videoHTML(block.media);
    case 'references':return `<section class="article-references prose"><div class="references-heading"><h3>Sources & further reading</h3><span>${block.items.length} references</span></div><div class="reference-links">${block.items.map(item=>{const [title,...description]=item.title.split(' · '),isCode=item.url.includes('github.com/');return `<a href="${safeURL(item.url)}" target="_blank" rel="noopener"><span class="reference-icon">${LensIcons.svg(isCode?'code':'document')}</span><span class="reference-copy"><strong>${escapeHTML(title)}</strong><small>${escapeHTML(description.join(' · '))}</small></span>${LensIcons.svg('external')}</a>`;}).join('')}</div></section>`;
  }
}
function videoHTML(media){return ArticleVideoMedia.validMedia(media)?`<article-video media="${escapeHTML(JSON.stringify(media))}"></article-video>`:'';}
function pauseArticle(section){section.querySelectorAll('tensor-player').forEach(p=>p.pause());}
function leaveWatchMode(){document.body.classList.remove('watch-mode');document.querySelectorAll('[data-read]').forEach(b=>b.setAttribute('aria-pressed','true'));document.querySelectorAll('[data-watch]').forEach(b=>b.setAttribute('aria-pressed','false'));}
function topicNavigation(article){
  if(!current.collection)return `<nav class="article-navigation independent-navigation" aria-label="Topic navigation"><a class="previous-topic" href="${$('staticArticle')?'/#home':'#home'}">${LensIcons.svg('arrowLeft')}<span><strong>Explore more topics</strong></span></a>${article.id==='cross-entropy'?'<a class="next-topic" href="/learn/pytorch-cross-entropy-logits/"><span><strong>Try the PyTorch logits debugging lab</strong></span></a>':article.id==='convolution'?'<a class="next-topic" href="/learn/grayscale-convolution/"><span><strong>Try grayscale with RGB weights</strong></span></a>':''}</nav>`;
  const index=current.articles.indexOf(article.id),previous=library.articles.find(a=>a.id===current.articles[index-1]),next=library.articles.find(a=>a.id===current.articles[index+1]);
  return `<nav class="article-navigation" aria-label="Previous and next topics">${previous?`<a class="previous-topic" href="${linkFor(previous.id)}">${LensIcons.svg('arrowLeft')}<span><small>Previous</small><strong>${escapeHTML(previous.title)}</strong></span></a>`:'<span></span>'}${next?`<a class="next-topic" href="${linkFor(next.id)}"><span><small>Up next · ${next.minutes} min read</small><strong>${escapeHTML(next.title)}</strong></span><span class="next-arrow">${LensIcons.svg('arrowRight')}</span></a>`:`<button class="next-topic" data-overview><span><small>Collection complete</small><strong>Back to all topics</strong></span><span class="next-arrow">${LensIcons.svg('arrowRight')}</span></button>`}</nav>`;
}
function articleControls(article){
  const hasText=article.blocks.some(b=>b.type!=='player'),hasPlayer=article.blocks.some(b=>b.type==='player'),hasExplainer=article.blocks.some(b=>b.type==='player'&&b.lesson);
  if(!hasText||!hasPlayer)return '';
  if(!hasExplainer)return `<div class="article-actions"><button data-jump>${LensIcons.svg('code')}Explore the code</button></div>`;
  return `<div class="reading-controls compact-controls"><button data-read aria-pressed="true">Read</button><button data-watch aria-pressed="false">${LensIcons.svg('play')}<span>Watch explanation</span></button></div>`;
}
function articleContent(article,standalone=false){
  return `${standalone?'':`<div class="article-heading prose"><p class="article-deck">${escapeHTML(article.subtitle)}</p>${articleControls(article)}</div>`}${article.blocks.map((block,index)=>blockHTML(block,index,article.id)).join('')}${topicNavigation(article)}`;
}
function mountArticle(section,article){
  const body=section.querySelector('.topic-body');if(body.dataset.loaded)return;
  const standalone=section.classList.contains('article-shell'),controls=standalone?$('collectionHeader'):body;
  body.innerHTML=articleContent(article,standalone);body.dataset.loaded='true';
  body.querySelectorAll('.entropy-demo').forEach(mountEntropy);
  const read=controls.querySelector('[data-read]');
  if(read)read.onclick=()=>{pauseArticle(section);leaveWatchMode();(standalone?$('collectionHeader'):section).scrollIntoView({behavior:'smooth',block:'start'});};
  const watch=controls.querySelector('[data-watch]');
  if(watch)watch.onclick=()=>{document.querySelectorAll('tensor-player').forEach(p=>p.pause());leaveWatchMode();document.body.classList.add('watch-mode');read?.setAttribute('aria-pressed','false');watch.setAttribute('aria-pressed','true');const player=body.querySelector('tensor-player');player.scrollIntoView({behavior:'smooth',block:'start'});player.play({explain:true});};
  controls.querySelector('[data-jump]')?.addEventListener('click',()=>body.querySelector('tensor-player').scrollIntoView({behavior:'smooth',block:'start'}));
  body.querySelector('[data-overview]')?.addEventListener('click',showOverview);
}
function openArticle(id,{navigate=false,scroll=true}={}){
  const article=library.articles.find(a=>a.id===id);if(!article||!current.articles.includes(id))return;
  document.querySelectorAll('article-video').forEach(video=>video.collapse());
  leaveWatchMode();
  document.querySelectorAll('.topic-accordion').forEach(section=>{if(section.dataset.article!==id){pauseArticle(section);section.open=false;}});
  current.article=article;document.title=article.title+' · Forget Code';
  const section=document.getElementById('topic-'+id);mountArticle(section,article);section.open=true;
  if(navigate&&location.hash!==linkFor(id))history.pushState(null,'',linkFor(id));
  if(scroll){section.querySelector('summary').focus({preventScroll:true});section.scrollIntoView({behavior:'smooth',block:'start'});}
}
function showOverview({navigate=true}={}){
  if(current.mode!=='collection'){location.hash=current.collection?'#collection/'+current.collection.id:'#home';return;}
  document.querySelectorAll('.topic-accordion').forEach(section=>{pauseArticle(section);section.open=false;});leaveWatchMode();
  current.article=null;if(navigate&&location.hash!=='#collection/'+current.collection.id)history.pushState(null,'','#collection/'+current.collection.id);document.title=current.collection.title+' · Forget Code';
  $('collectionHeading').focus({preventScroll:true});$('collectionHeader').scrollIntoView({behavior:'smooth',block:'start'});
}
function topicFormat(article){
  const hasCode=article.blocks.some(b=>b.type==='player'),hasText=article.blocks.some(b=>b.type!=='player');
  return hasCode?(hasText?'Read + code':'Code only'):'Reading';
}
const homePreviews={
  'tensor-shapes':{title:'Slicing & reshaping',description:'Follow the values. Change the shape.',art:'shape'},
  convolution:{title:'Convolution',description:'See what a sliding window sees.',art:'convolution'},
  'cross-entropy':{title:'Cross-entropy',description:'See how probability becomes a training loss.',art:'cross-entropy'},
  gradients:{title:'Gradients',description:'Follow the slope back to the input.',art:'gradient'},
  broadcasting:{title:'Broadcasting & top-k',description:'Expand a row. Find what matters.',art:'broadcast'}
};
function topicArtwork(kind){
  const cell=(x,y,value,fill='#e5edf2',ink='#63869b')=>`<rect x="${x}" y="${y}" width="22" height="22" rx="5" fill="${fill}"/><text x="${x+11}" y="${y+14.5}" text-anchor="middle" fill="${ink}" font-size="10">${value}</text>`;
  const arrow='<path d="M96 43h23m-6-5 6 5-6 5" fill="none" stroke="#9aa5ab" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
  let art='';
  if(kind==='shape')art=Array.from({length:6},(_,i)=>cell(14+i%3*25,19+Math.floor(i/3)*25,i+1)).join('')+arrow+Array.from({length:6},(_,i)=>cell(134+i%2*25,6+Math.floor(i/2)*25,i+1,i===2?'#b9d4c2':'#e5edf2')).join('');
  else if(kind==='convolution')art=Array.from({length:16},(_,i)=>cell(22+i%4*23,Math.floor(i/4)*23,i+1,i%4<2&&i<8?'#b9d4c2':'#e9eeea',i%4<2&&i<8?'#3d6850':'#9ca99f')).join('')+'<rect x="19" y="-3" width="50" height="50" rx="8" fill="none" stroke="#6e9c7d" stroke-width="1.5"/><path d="M130 42h22m-6-5 6 5-6 5" fill="none" stroke="#9aa5ab" stroke-width="1.5"/>'+cell(165,30,'−5','#b9d4c2','#3d6850');
  else if(kind==='gradient')art='<path d="M28 8v71h157" fill="none" stroke="#d4dce1" stroke-width="1.5"/><path d="M40 15Q103 129 173 14" fill="none" stroke="#759bb4" stroke-width="2.5"/><path d="M148 42l-27 21m9 0h-9v-9" fill="none" stroke="#a0b8c9" stroke-width="1.5"/><path d="M58 30l25 23m-9-1 9 1-2-9" fill="none" stroke="#3e7397" stroke-width="2"/><circle cx="58" cy="30" r="5" fill="#3e7397"/><circle cx="107" cy="71" r="4" fill="#a4c4b0"/>';
  else if(kind==='broadcast')art=[1,2,3].map((v,i)=>cell(12+i*25,30,v,'#e8e4dc','#897756')).join('')+arrow+Array.from({length:9},(_,i)=>cell(132+i%3*25,5+Math.floor(i/3)*25,i%3+1,i%3===2?'#cbd9bb':'#eef0e8',i%3===2?'#557044':'#8b9480')).join('');
  else if(kind==='clip')art='<rect x="17" y="12" width="57" height="44" rx="9" fill="#d9e9f2"/><path d="m27 45 12-15 9 9 7-8 10 14" fill="none" stroke="#7198ae" stroke-width="2"/><circle cx="58" cy="24" r="4" fill="#9ab9ca"/><rect x="145" y="12" width="57" height="44" rx="9" fill="#dce7dc"/><path d="M156 25h34m-34 9h25m-25 9h30" stroke="#84a28a" stroke-width="2" stroke-linecap="round"/><path d="M46 62q0 18 43 18m85-18q0 18-43 18" fill="none" stroke="#a2b7c2" stroke-width="1.5"/><circle cx="101" cy="80" r="6" fill="#7ba1b8"/><circle cx="119" cy="80" r="6" fill="#94b399"/>';
  else if(kind==='pairs')art=Array.from({length:16},(_,i)=>cell(60+i%4*24,Math.floor(i/4)*24,i%5===0?'✓':'·',i%5===0?'#b9d4c2':'#edf2f5',i%5===0?'#3d6850':'#9aafbd')).join('');
  else if(kind==='paper')art='<rect x="65" y="-2" width="89" height="96" rx="7" fill="#f4f6f7" stroke="#d6e0e5"/><path d="M81 16h42M81 26h56M81 36h51M81 70h56M81 80h39" stroke="#a2b7c2" stroke-width="3" stroke-linecap="round"/><rect x="81" y="47" width="22" height="13" rx="3" fill="#d0e2ed"/><rect x="116" y="47" width="22" height="13" rx="3" fill="#d5e5d7"/><path d="M104 53h10" stroke="#9bb2be" stroke-width="1.5"/>';
  else if(kind==='cross-entropy')art='<path d="M38 4v79h150" fill="none" stroke="#d4dce1" stroke-width="1.5"/><path d="M44 10C59 40 88 65 182 80" fill="none" stroke="#759bb4" stroke-width="2.5"/><circle cx="92" cy="62" r="5" fill="#3e7397"/>';
  else if(kind==='loss')art=[.1,.8,.9].map((v,i)=>cell(23,5+i*27,v,'#e5edf2','#63869b')).join('')+'<path d="M61 17Q89 17 98 43M61 43h37M61 71Q89 71 98 43m0 0h29m-6-5 6 5-6 5" fill="none" stroke="#9aaeb9" stroke-width="1.5"/><rect x="144" y="22" width="54" height="42" rx="9" fill="#e1ecdf"/><text x="171" y="49" text-anchor="middle" fill="#648563" font-size="15">0.6</text>';
  else art='<path d="m75 22-22 21 22 21m60-42 22 21-22 21m-21-49-15 56" fill="none" stroke="#a2b7c2" stroke-width="3" stroke-linecap="round"/>';
  return `<svg class="topic-artwork" viewBox="0 -8 220 108" aria-hidden="true" focusable="false" font-family="ui-monospace,monospace">${art}</svg>`;
}
function renderHomeResults(){
  const result=ArticleLibrary.search(library,homeQuery);
  $('homeCollections').hidden=!result.collections.length;
  $('collectionCards').innerHTML=result.collections.map(c=>`<section class="directory-collection"><a class="collection-cover" href="#collection/${c.id}"><span class="collection-kicker">A collection in ${c.articles.length} chapters</span><h3>${escapeHTML(c.title)}</h3><p>${c.id==='clip'?'Two worlds.<br>One shared language.':escapeHTML(c.description)}</p>${topicArtwork(c.id)}</a><ol>${c.articles.map(id=>{const a=library.articles.find(a=>a.id===id);return `<li><a href="#collection/${c.id}/${a.id}">${escapeHTML(a.title.replace(/\.$/,''))}${LensIcons.svg('arrowRight')}</a></li>`;}).join('')}</ol><a class="collection-start" href="#collection/${c.id}">Explore collection ${LensIcons.svg('arrowRight')}</a></section>`).join('');
  $('homeResultCount').textContent=homeQuery?`${result.articles.length} ${result.articles.length===1?'topic':'topics'} found`:'';
  $('clearSearch').hidden=!homeQuery;
  const learnLinks=new Map(Array.from($('staticDirectory')?.querySelectorAll('[data-learn-id]')??[],a=>[a.dataset.learnId,a.getAttribute('href')]));
  $('articleRows').innerHTML=result.articles.map(a=>{const preview=homePreviews[a.id];return `<a class="directory-topic" href="${learnLinks.get(a.id)??'#article/'+a.id}">${topicArtwork(preview?.art)}<div class="directory-topic-copy"><h3>${escapeHTML(preview?.title||a.title.replace(/\.$/,''))}</h3><p>${escapeHTML(preview?.description||a.subtitle)}</p></div><div class="directory-topic-meta"><span>${topicFormat(a)} <span aria-hidden="true">·</span> ${a.minutes} min</span><span class="directory-topic-arrow">${LensIcons.svg('arrowRight')}</span></div></a>`;}).join('')||'<div class="search-empty"><h3>No matching topics.</h3><p>Try slicing, gradients, convolution, or broadcasting.</p><button id="resetSearch">Show all topics</button></div>';
  $('resetSearch')?.addEventListener('click',()=>{homeQuery='';$('librarySearch').value='';renderHomeResults();$('librarySearch').focus();});
}
function renderHome(){
  document.title='Forget Code · Topics and collections';
  $('homePage').innerHTML=`<div class="directory-heading"><div><h1>See what your code is doing.</h1><p>Visual lessons and hands-on debugging for PyTorch.</p></div><div class="library-search directory-search"><label class="visually-hidden" for="librarySearch">Search topics and collections</label><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="librarySearch" type="search" placeholder="Find a topic" autocomplete="off" value="${escapeHTML(homeQuery)}"><button id="clearSearch" aria-label="Clear search" hidden>×</button></div></div><div class="home-directory"><section class="directory-topics" aria-labelledby="homeArticlesTitle"><div class="directory-section-heading"><h2 id="homeArticlesTitle">One idea at a time.</h2><span id="homeResultCount" aria-live="polite"></span></div><div id="articleRows"></div></section><aside class="directory-aside" aria-label="Collections"><section id="homeCollections"><div class="directory-section-heading"><h2>The bigger picture.</h2></div><div id="collectionCards"></div></section></aside></div>${$('staticDirectory')?'<a class="directory-playground" href="/learn/backpropagation/"><span class="playground-thumbnail">'+LensIcons.svg('code')+'</span><span class="playground-copy"><strong>Backpropagation: Change one weight</strong><span>Predict what happens to the loss, then check.</span></span><span class="playground-open">'+LensIcons.svg('arrowRight')+'</span></a>':''}<a class="directory-playground" href="/playground"><span class="playground-thumbnail">${LensIcons.svg('code')}</span><span class="playground-copy"><strong>Python playground</strong><span>Your code. Every value, visible.</span></span><span class="playground-open">${LensIcons.svg('arrowRight')}</span></a>`;
  const toolPanel=$('staticDirectory')?.querySelector('.home-tools');
  const directory=$('homePage').querySelector('.home-directory');
  if(toolPanel&&directory)directory.before(toolPanel.cloneNode(true));
  renderHomeResults();
  $('librarySearch').oninput=e=>{homeQuery=e.target.value;renderHomeResults();};
  $('clearSearch').onclick=()=>{homeQuery='';$('librarySearch').value='';renderHomeResults();$('librarySearch').focus();};
}
function render(){
  const entry=$('staticArticle')?.dataset.articleId;
  const axisLink=entry==='cross-entropy'&&location.hash==='#same-shape-wrong-loss';
  const route=axisLink?'#article/cross-entropy':location.hash||(entry?'#article/'+entry:'');
  const next=ArticleLibrary.resolve(library,route);
  if(!entry&&location.hash!==next.canonical)history.replaceState(null,'',next.canonical);
  $('readerError').hidden=!next.missing;$('readerError').textContent=next.missing?'That page is not available. Browse the library below.':'';
  if(current?.mode==='collection'&&next.mode==='collection'&&current.collection.id===next.collection.id){
    if(next.article)openArticle(next.article.id);else showOverview({navigate:false});return;
  }
  document.querySelectorAll('article-video').forEach(video=>video.pause());
  document.querySelectorAll('tensor-player').forEach(p=>p.pause());leaveWatchMode();current=next;
  $('homePage').hidden=current.mode!=='home';$('readingPage').hidden=current.mode==='home';$('contentsToggle').hidden=current.mode!=='collection';
  $('homeLink').setAttribute('aria-current',current.mode==='home'?'page':'false');document.body.classList.toggle('home-view',current.mode==='home');
  document.body.classList.toggle('code-topic',current.mode==='article'&&current.article.blocks.every(b=>b.type==='player'));
  document.body.classList.toggle('standalone-topic',current.mode==='article');
  document.body.classList.toggle('collection-view',current.mode==='collection');
  $('article').replaceChildren();$('homePage').replaceChildren();
  if(current.mode==='home'){renderHome();window.scrollTo({top:0});return;}
  const {article,collection,articles,mode}=current;
  const collectionCrumb=collection?'<span>/</span>'+(mode==='article'?`<a href="#collection/${collection.id}">${escapeHTML(collection.title)}</a>`:`<span>${escapeHTML(collection.title)}</span>`):'';
  $('readingBreadcrumb').innerHTML=collection&&mode==='article'?`<a href="#home">Home</a>${collectionCrumb}`:`<a href="${$('staticArticle')?'/#home':'#home'}">${LensIcons.svg('arrowLeft')}All topics</a>`;
  if(mode==='article'){
    document.title=article.title+' · Forget Code';
    $('collectionHeader').innerHTML=`<div class="article-heading article-intro"><h1>${escapeHTML(article.title)}</h1><p class="article-deck">${escapeHTML(article.subtitle)}</p></div>`;
    $('article').innerHTML=`<section class="article-shell" id="standalone-article"><article class="topic-body" aria-label="${escapeHTML(article.title)}"></article></section>`;
    $('staticArticle')?.querySelector('#same-shape-wrong-loss')?.removeAttribute('id');
    mountArticle($('standalone-article'),article);
  }else{
    document.title=collection.title+' · Forget Code';
    $('collectionHeader').innerHTML=`<h1 id="collectionHeading" tabindex="-1">${escapeHTML(collection.title)}</h1><div id="collectionDescription"><p>${escapeHTML(collection.description)}</p></div><div class="collection-meta"><span id="collectionCount">${articles.length} ${articles.length===1?'chapter':'chapters'}</span>${collection.source?`<a href="${safeURL(collection.source.url)}" target="_blank" rel="noopener">${escapeHTML(collection.source.title)} ${LensIcons.svg('external')}</a>`:''}</div>`;
    $('article').innerHTML=(collection.intro?videoHTML(collection.intro):'')+articles.map((id,i)=>{const a=library.articles.find(x=>x.id===id);return `<details class="topic-accordion" id="topic-${id}" data-article="${id}"><summary><span class="topic-number" aria-label="Chapter ${i+1}">${String(i+1).padStart(2,'0')}</span><span class="chapter-thumbnail">${topicArtwork({'clip-two-towers':'clip','clip-loss':'pairs','clip-reading':'paper','clip-lab':'loss'}[a.id])}</span><div class="topic-summary"><h2>${escapeHTML(a.title)}</h2><span class="topic-meta">${a.minutes} min read <span>·</span> ${a.kind==='notebook'?'Interactive notebook':'Reading note'}</span></div><span class="topic-chevron" aria-hidden="true"></span></summary><article class="topic-body" aria-label="${escapeHTML(a.title)}"></article></details>`;}).join('');
    document.querySelectorAll('.topic-accordion').forEach(section=>section.querySelector('summary').onclick=event=>{event.preventDefault();if(section.open){pauseArticle(section);section.open=false;leaveWatchMode();}else openArticle(section.dataset.article,{navigate:true});});
    if(article)openArticle(article.id,{scroll:false});
  }
  if(axisLink)requestAnimationFrame(()=>$('same-shape-wrong-loss')?.scrollIntoView());
  else window.scrollTo({top:0});
}
$('contentsToggle').onclick=showOverview;
window.addEventListener('hashchange',()=>{if(library)render();});
document.addEventListener('player-progress',event=>{if(event.detail.playing){document.querySelectorAll('article-video').forEach(video=>video.pause());const topic=event.target.closest('.topic-accordion');if(topic&&!topic.open){event.target.pause();return;}document.querySelectorAll('tensor-player').forEach(p=>{if(p!==event.target)p.pause();});}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){document.querySelectorAll('tensor-player').forEach(p=>p.pause());document.querySelectorAll('article-video').forEach(video=>video.pause());}});
document.addEventListener('article-video-play',event=>{document.querySelectorAll('tensor-player').forEach(p=>p.pause());document.querySelectorAll('article-video').forEach(video=>{if(video!==event.target)video.pause();});});
(async()=>{try{const [data,manifest]=await Promise.all([fetch('/library.json').then(r=>r.json()),fetch('/tutorials.json').then(r=>r.json())]);library=ArticleLibrary.validate(data,manifest.tutorials.map(t=>t.id));if(!location.hash&&!$('staticArticle'))history.replaceState(null,'','#'+data.default);render();for(const id of ['staticArticle','staticDirectory']){const fallback=$(id);if(fallback)fallback.hidden=true;}}catch(error){$('readerError').hidden=false;$('readerError').textContent=error.message;}})();
