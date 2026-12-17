import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const origin='https://forgetcode.com';
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich=text=>escapeHTML(text).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
const safeURL=value=>{try{const url=new URL(value);return url.protocol==='https:'?escapeHTML(url.href):'#';}catch{return '#';}};
export const learnRoute='/learn/cross-entropy/';
export const backpropRoute='/learn/backpropagation/';
export const logitsRoute='/learn/pytorch-cross-entropy-logits/';
const backpropTitle='Backpropagation: Change One Weight, See the Loss';
const backpropDescription='Predict how a weight change affects a tiny network, follow the numbers, and verify its gradients in PyTorch.';
const probabilityTable=`<table class="ce-table"><caption>Model A: read the probability in the true class’s column</caption><thead><tr><th scope="col">Photo</th><th scope="col">Cat</th><th scope="col">Dog</th></tr></thead><tbody><tr><th scope="row">Ginger cat</th><td><strong>80%</strong></td><td>20%</td></tr><tr><th scope="row">Floppy-eared dog</th><td>40%</td><td><strong>60%</strong></td></tr><tr><th scope="row">Striped cat</th><td><strong>40%</strong></td><td>60%</td></tr></tbody></table>`;

function fallbackBlock(block){
  switch(block.type){
    case 'heading': return '<h2>'+escapeHTML(block.text)+'</h2>';
    case 'paragraph': return '<p>'+rich(block.text)+'</p>';
    case 'formula': return '<figure class="formula"><div>'+escapeHTML(block.text)+'</div><figcaption>'+escapeHTML(block.caption)+'</figcaption></figure>';
    case 'diagram': return block.kind==='ce-pick'?probabilityTable:'';
    case 'code': return '<figure class="article-code"><pre tabindex="0"><code>'+escapeHTML(block.text)+'</code></pre><figcaption>'+escapeHTML(block.caption)+'</figcaption></figure>';
    case 'references': return '<ul>'+block.items.map(item=>'<li><a href="'+safeURL(item.url)+'">'+escapeHTML(item.title)+'</a></li>').join('')+'</ul>';
    default: return '';
  }
}

const insert=(html,anchor,text)=>{if(!html.includes(anchor))throw Error('Missing reader template anchor: '+anchor);return html.replace(anchor,()=>text+anchor);};

export async function writeLearnPages(out,template,articles){
  const article=articles.find(a=>a.id==='cross-entropy');
  if(!article)throw Error('Missing the cross-entropy lesson.');
  const entry='<section id="staticDirectory" class="prose" aria-label="Featured lessons"><h1>Read the idea. See the computation.</h1><p>Visual lessons for engineers.</p><p><a href="'+learnRoute+'">'+escapeHTML(article.title)+'</a></p><p><a href="'+backpropRoute+'">'+backpropTitle+'</a></p></section>';
  const home=insert(template,'<section id="homePage"',entry);
  const title='Cross-Entropy Loss: A Visual Guide with PyTorch | Forget Code';
  const description='See why accuracy is not enough, calculate cross-entropy from three illustrated predictions, and verify the result with PyTorch.';
  const metadata='<link rel="canonical" href="'+origin+learnRoute+'"><meta name="description" content="'+description+'"><meta property="og:type" content="article"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+description+'"><meta property="og:url" content="'+origin+learnRoute+'">';
  const fallback='<article id="staticArticle" class="prose" data-article-id="cross-entropy"><h1>'+escapeHTML(article.title)+'</h1><p class="article-deck">'+escapeHTML(article.subtitle)+'</p>'+article.blocks.map(fallbackBlock).join('')+'<p><a href="'+logitsRoute+'">Try the PyTorch logits debugging lab</a></p></article>';
  const lesson=insert(template.replace(/<title>[^<]*<\/title>/,'<title>'+title+'</title>'+metadata).replaceAll('href="#home"','href="/#home"'),'<section id="homePage"',fallback);
  const directory=resolve(out,'learn','cross-entropy');
  const backpropDirectory=resolve(out,'learn','backpropagation');
  const prototype=new URL('../prototypes/backprop.html',import.meta.url);
  const backprop=(await readFile(prototype,'utf8')).replace(/<title>[^<]*<\/title>/,
    '<title>'+backpropTitle+' | Forget Code</title>'+
    '<link rel="canonical" href="'+origin+backpropRoute+'">'+
    '<meta name="description" content="'+backpropDescription+'">')
    .replace('<main>','<main><nav aria-label="Lesson navigation"><a href="/">All Forget Code topics</a></nav>')
    .replace('</main>','<p>Next: <a href="'+learnRoute+'">See how cross-entropy scores a classification prediction</a>.</p></main>');
  const logitsDirectory=resolve(out,'learn','pytorch-cross-entropy-logits');
  const logits=await readFile(new URL('../prototypes/logits-check.html',import.meta.url),'utf8');
  await Promise.all([directory,backpropDirectory,logitsDirectory].map(path=>mkdir(path,{recursive:true})));
  await Promise.all([
    writeFile(resolve(out,'index.html'),home),
    writeFile(resolve(directory,'index.html'),lesson),
    writeFile(resolve(backpropDirectory,'index.html'),backprop),
    readFile(new URL('./backprop.mjs',prototype),'utf8').then(source=>writeFile(resolve(backpropDirectory,'backprop.mjs'),source)),
    writeFile(resolve(logitsDirectory,'index.html'),logits),
    readFile(new URL('../prototypes/logits-check.mjs',import.meta.url),'utf8').then(source=>writeFile(resolve(logitsDirectory,'logits-check.mjs'),source)),
    writeFile(resolve(out,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n'),
    writeFile(resolve(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>'+origin+'/</loc></url><url><loc>'+origin+learnRoute+'</loc></url><url><loc>'+origin+backpropRoute+'</loc></url><url><loc>'+origin+logitsRoute+'</loc></url></urlset>\n')
  ]);
}
