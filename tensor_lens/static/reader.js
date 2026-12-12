'use strict';
const $=id=>document.getElementById(id);
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich=text=>escapeHTML(text).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
const safeURL=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:'#';}catch{return '#';}};
let library,current,homeQuery='';
const linkFor=article=>current.mode==='collection'?`#collection/${current.collection.id}/${article}`:`#article/${article}`;
function diagram(kind,caption){
  if(kind==='towers')return `<figure class="article-diagram towers-diagram"><div class="tower-path"><span>Image features</span><b>↓</b><strong>Image encoder<br><small>+ projection</small></strong><b>↓</b><span class="embedding">image vector <i>u</i></span></div><div class="tower-path"><span>Text tokens</span><b>↓</b><strong>Text encoder<br><small>+ projection</small></strong><b>↓</b><span class="embedding">text vector <i>v</i></span></div><div class="shared-space">normalize → compare directions → learn from pairs</div><figcaption>${escapeHTML(caption)}</figcaption></figure>`;
  return `<figure class="article-diagram pairs-diagram"><div class="pair-axis">CAPTIONS</div><div class="pair-grid"><span></span>${[0,1,2].map(j=>`<span>text ${j}</span>`).join('')}${[0,1,2].map(i=>`<span>image ${i}</span>${[0,1,2].map(j=>`<b class="${i===j?'positive':''}">${i===j?'match':'·'}</b>`).join('')}`).join('')}</div><figcaption>${escapeHTML(caption)}</figcaption></figure>`;
}
function blockHTML(block,index,articleId){
  switch(block.type){
    case 'heading':return `<h3 id="${articleId}-section-${index}" class="prose">${escapeHTML(block.text)}</h3>`;
    case 'paragraph':return `<p class="prose">${rich(block.text)}${block.source?` <a class="inline-source" href="${safeURL(block.source.url)}" target="_blank" rel="noopener">${escapeHTML(block.source.title)} ↗</a>`:''}</p>`;
    case 'formula':return `<figure class="formula prose"><div role="math" aria-label="${escapeHTML(block.text)}">${escapeHTML(block.text)}</div><figcaption>${escapeHTML(block.caption)}</figcaption></figure>`;
    case 'diagram':return `<div class="prose">${diagram(block.kind,block.caption)}</div>`;
    case 'callout':return `<aside class="article-callout prose"><h3>${escapeHTML(block.title)}</h3><p>${rich(block.text)}</p></aside>`;
    case 'player':return `<section class="article-player" aria-label="${escapeHTML(block.title)}"><div class="embed-heading"><span>EXPLORE THE CODE</span><span>Live Python · pause to inspect</span></div><tensor-player ${block.lesson?`lesson="${escapeHTML(block.lesson)}"`:`sample="${escapeHTML(block.sample)}"`} title="${escapeHTML(block.title)}"></tensor-player><p class="embed-caption">${block.lesson?'The explanation is authored. Every displayed tensor value comes from execution.':'Run the code, then select a line to inspect its actual values.'}</p></section>`;
    case 'video':return videoHTML(block.media);
    case 'references':return `<section class="article-references prose"><div class="references-heading"><h3>Sources & further reading</h3><span>${block.items.length} references</span></div><div class="reference-links">${block.items.map(item=>{const [title,...description]=item.title.split(' · '),isCode=item.url.includes('github.com/');return `<a href="${safeURL(item.url)}" target="_blank" rel="noopener"><span class="reference-icon">${LensIcons.svg(isCode?'code':'document')}</span><span class="reference-copy"><strong>${escapeHTML(title)}</strong><small>${escapeHTML(description.join(' · '))}</small></span>${LensIcons.svg('external')}</a>`;}).join('')}</div></section>`;
  }
}
function videoHTML(media){return ArticleVideoMedia.validMedia(media)?`<article-video media="${escapeHTML(JSON.stringify(media))}"></article-video>`:'';}
function pauseArticle(section){section.querySelectorAll('tensor-player').forEach(p=>p.pause());}
function leaveWatchMode(){document.body.classList.remove('watch-mode');document.querySelectorAll('[data-read]').forEach(b=>b.setAttribute('aria-pressed','true'));document.querySelectorAll('[data-watch]').forEach(b=>b.setAttribute('aria-pressed','false'));}
function topicNavigation(article){
  if(!current.collection)return `<nav class="article-navigation independent-navigation" aria-label="Topic navigation"><a class="previous-topic" href="#home">${LensIcons.svg('arrowLeft')}<span><strong>Explore more topics</strong></span></a></nav>`;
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
  $('articleRows').innerHTML=result.articles.map(a=>{const preview=homePreviews[a.id];return `<a class="directory-topic" href="#article/${a.id}">${topicArtwork(preview?.art)}<div class="directory-topic-copy"><h3>${escapeHTML(preview?.title||a.title.replace(/\.$/,''))}</h3><p>${escapeHTML(preview?.description||a.subtitle)}</p></div><div class="directory-topic-meta"><span>${topicFormat(a)} <span aria-hidden="true">·</span> ${a.minutes} min</span><span class="directory-topic-arrow">${LensIcons.svg('arrowRight')}</span></div></a>`;}).join('')||'<div class="search-empty"><h3>No matching topics.</h3><p>Try slicing, gradients, convolution, or broadcasting.</p><button id="resetSearch">Show all topics</button></div>';
  $('resetSearch')?.addEventListener('click',()=>{homeQuery='';$('librarySearch').value='';renderHomeResults();$('librarySearch').focus();});
}
function renderHome(){
  document.title='Forget Code · Topics and collections';
  $('homePage').innerHTML=`<div class="directory-heading"><div><h1>See what the code is doing.</h1><p>Small programs. Ideas you can explore.</p></div><div class="library-search directory-search"><label class="visually-hidden" for="librarySearch">Search topics and collections</label><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="librarySearch" type="search" placeholder="Find a topic" autocomplete="off" value="${escapeHTML(homeQuery)}"><button id="clearSearch" aria-label="Clear search" hidden>×</button></div></div><div class="home-directory"><section class="directory-topics" aria-labelledby="homeArticlesTitle"><div class="directory-section-heading"><h2 id="homeArticlesTitle">One idea at a time.</h2><span id="homeResultCount" aria-live="polite"></span></div><div id="articleRows"></div></section><aside class="directory-aside" aria-label="Collections"><section id="homeCollections"><div class="directory-section-heading"><h2>The bigger picture.</h2></div><div id="collectionCards"></div></section></aside></div><a class="directory-playground" href="/playground"><span class="playground-thumbnail">${LensIcons.svg('code')}</span><span class="playground-copy"><strong>Python playground</strong><span>Your code. Every value, visible.</span></span><span class="playground-open">${LensIcons.svg('arrowRight')}</span></a>`;
  renderHomeResults();
  $('librarySearch').oninput=e=>{homeQuery=e.target.value;renderHomeResults();};
  $('clearSearch').onclick=()=>{homeQuery='';$('librarySearch').value='';renderHomeResults();$('librarySearch').focus();};
}
function render(){
  const next=ArticleLibrary.resolve(library,location.hash);
  if(location.hash!==next.canonical)history.replaceState(null,'',next.canonical);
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
  $('readingBreadcrumb').innerHTML=collection&&mode==='article'?`<a href="#home">Home</a>${collectionCrumb}`:`<a href="#home">${LensIcons.svg('arrowLeft')}All topics</a>`;
  if(mode==='article'){
    document.title=article.title+' · Forget Code';
    $('collectionHeader').innerHTML=`<div class="article-heading article-intro"><h1>${escapeHTML(article.title)}</h1><p class="article-deck">${escapeHTML(article.subtitle)}</p></div>`;
    $('article').innerHTML=`<section class="article-shell" id="standalone-article"><article class="topic-body" aria-label="${escapeHTML(article.title)}"></article></section>`;
    mountArticle($('standalone-article'),article);
  }else{
    document.title=collection.title+' · Forget Code';
    $('collectionHeader').innerHTML=`<h1 id="collectionHeading" tabindex="-1">${escapeHTML(collection.title)}</h1><div id="collectionDescription"><p>${escapeHTML(collection.description)}</p></div><div class="collection-meta"><span id="collectionCount">${articles.length} ${articles.length===1?'chapter':'chapters'}</span>${collection.source?`<a href="${safeURL(collection.source.url)}" target="_blank" rel="noopener">${escapeHTML(collection.source.title)} ${LensIcons.svg('external')}</a>`:''}</div>`;
    $('article').innerHTML=(collection.intro?videoHTML(collection.intro):'')+articles.map((id,i)=>{const a=library.articles.find(x=>x.id===id);return `<details class="topic-accordion" id="topic-${id}" data-article="${id}"><summary><span class="topic-number" aria-label="Chapter ${i+1}">${String(i+1).padStart(2,'0')}</span><span class="chapter-thumbnail">${topicArtwork({'clip-two-towers':'clip','clip-loss':'pairs','clip-reading':'paper','clip-lab':'loss'}[a.id])}</span><div class="topic-summary"><h2>${escapeHTML(a.title)}</h2><span class="topic-meta">${a.minutes} min read <span>·</span> ${a.kind==='notebook'?'Interactive notebook':'Reading note'}</span></div><span class="topic-chevron" aria-hidden="true"></span></summary><article class="topic-body" aria-label="${escapeHTML(a.title)}"></article></details>`;}).join('');
    document.querySelectorAll('.topic-accordion').forEach(section=>section.querySelector('summary').onclick=event=>{event.preventDefault();if(section.open){pauseArticle(section);section.open=false;leaveWatchMode();}else openArticle(section.dataset.article,{navigate:true});});
    if(article)openArticle(article.id,{scroll:false});
  }
  window.scrollTo({top:0});
}
$('contentsToggle').onclick=showOverview;
window.addEventListener('hashchange',()=>{if(library)render();});
document.addEventListener('player-progress',event=>{if(event.detail.playing){document.querySelectorAll('article-video').forEach(video=>video.pause());const topic=event.target.closest('.topic-accordion');if(topic&&!topic.open){event.target.pause();return;}document.querySelectorAll('tensor-player').forEach(p=>{if(p!==event.target)p.pause();});}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){document.querySelectorAll('tensor-player').forEach(p=>p.pause());document.querySelectorAll('article-video').forEach(video=>video.pause());}});
document.addEventListener('article-video-play',event=>{document.querySelectorAll('tensor-player').forEach(p=>p.pause());document.querySelectorAll('article-video').forEach(video=>{if(video!==event.target)video.pause();});});
(async()=>{try{const [data,manifest]=await Promise.all([fetch('/library.json').then(r=>r.json()),fetch('/tutorials.json').then(r=>r.json())]);library=ArticleLibrary.validate(data,manifest.tutorials.map(t=>t.id));if(!location.hash)history.replaceState(null,'','#'+data.default);render();}catch(error){$('readerError').hidden=false;$('readerError').textContent=error.message;}})();
