import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const origin='https://forgetcode.com';
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rich=text=>escapeHTML(text).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
const safeURL=value=>{try{const url=new URL(value);return url.protocol==='https:'?escapeHTML(url.href):'#';}catch{return '#';}};
export const learnRoute='/learn/cross-entropy/';
export const backpropRoute='/learn/backpropagation/';
export const logitsRoute='/learn/pytorch-cross-entropy-logits/';
const discoverable={
  convolution:{
    title:'2D Convolution in PyTorch: Follow a 2×2 Kernel',
    example:'A filter slides over a 5 × 5 grid. At the first window, the top-left value is 0 and the bottom-right is 6. With filter weights +1 and −1 in those corners (and zeros elsewhere), that window gives 0 − 6 = −6. Slide one column and it gives 1 − 7 = −6. A stride of one and no padding gives a 4 × 4 output.',
    code:'image = torch.arange(25.).reshape(1, 1, 5, 5)\nkernel = torch.tensor([[[[1., 0.], [0., -1.]]]])\nprint(torch.nn.functional.conv2d(image, kernel).shape)  # [1, 1, 4, 4]'
  },
  gradients:{
    title:'PyTorch Gradients: What Does x.grad Contain?',
    example:'Start with x = 3 and y = x². A tiny increase in x changes y about six times as much. Calling backward on y records that slope, 6, in x.grad. It does not move x from 3. A training step is a separate operation that uses the gradient to update a weight.',
    code:'x = torch.tensor(3.0, requires_grad=True)\n(x ** 2).backward()\nprint(x.grad)  # tensor(6.)'
  },
  broadcasting:{
    title:'PyTorch Broadcasting: Add a Row to Every Row',
    example:'Suppose one row is [1, 2, 3, 4] and the bias is [10, 20, 30, 40]. The result is [11, 22, 33, 44]. The same column-wise addition applies to each of the other rows. A matrix of shape (3, 4) plus a vector of shape (4,) still gives shape (3, 4).',
    code:'scores = torch.zeros(3, 4)\nbias = torch.tensor([10, 20, 30, 40])\nprint((scores + bias).shape)  # torch.Size([3, 4])'
  },
  'tensor-shapes':{
    title:'PyTorch Tensor Shapes: Slicing, Reshape and Transpose',
    example:'Reshaping [0, 1, 2, 3, 4, 5] into shape (2, 3) makes rows [0, 1, 2] and [3, 4, 5]. Transpose swaps axes: the first column [0, 3] becomes the first row. That is not the same as reshaping the original vector to shape (3, 2), which starts with [0, 1].',
    code:'x = torch.arange(6).reshape(2, 3)\nprint(x.T[0])  # tensor([0, 3])'
  }
};
const staticRoute=id=>'/learn/'+id+'/';
const shapeRoute='/learn/pytorch-linear-shape-debugger/';
const grayscaleRoute='/learn/grayscale-convolution/';
const convRoute='/learn/pytorch-conv1d-shape-debugger/';
const lossRoute='/learn/pytorch-validation-loss-auditor/';
const timeSplitRoute='/learn/time-series-label-leakage/';
const backpropTitle='Backpropagation: Change One Weight, See the Loss';
const backpropDescription='Predict how a weight change affects a tiny network, follow the numbers, and verify its gradients in PyTorch.';
const probabilityTable=`<table class="ce-table"><caption>Model A: read the probability in the true class’s column</caption><thead><tr><th scope="col">Photo</th><th scope="col">Cat</th><th scope="col">Dog</th></tr></thead><tbody><tr><th scope="row">Ginger cat</th><td><strong>80%</strong></td><td>20%</td></tr><tr><th scope="row">Floppy-eared dog</th><td>40%</td><td><strong>60%</strong></td></tr><tr><th scope="row">Striped cat</th><td><strong>40%</strong></td><td>60%</td></tr></tbody></table>`;

function fallbackBlock(block){
  switch(block.type){
    case 'heading': return '<h2'+(block.text==="Optional: Same shape, wrong loss"?' id="same-shape-wrong-loss"':'')+'>'+escapeHTML(block.text)+'</h2>';
    case 'paragraph': return '<p>'+rich(block.text)+'</p>';
    case 'formula': return '<figure class="formula"><div>'+escapeHTML(block.text)+'</div><figcaption>'+escapeHTML(block.caption)+'</figcaption></figure>';
    case 'diagram': return block.kind==='ce-pick'?probabilityTable:block.kind==='ce-token-axis'?
      '<figure class="ce-axis-figure"><img src="/ce-token-axis.svg" width="360" height="282" alt="Same two token rows: 4, 0 and 3, 1. Correct compares 4 with 0 and 3 with 1: mean loss 1.072539. Wrong compares 4 with 3 and 0 with 1: mean loss 0.313262."><figcaption>'+escapeHTML(block.caption)+'</figcaption></figure>':'';
    case 'code': return '<figure class="article-code"><pre tabindex="0"><code>'+escapeHTML(block.text)+'</code></pre><figcaption>'+escapeHTML(block.caption)+'</figcaption></figure>';
    case 'references': return '<ul>'+block.items.map(item=>'<li><a href="'+safeURL(item.url)+'">'+escapeHTML(item.title)+'</a></li>').join('')+'</ul>';
    default: return '';
  }
}

const insert=(html,anchor,text)=>{if(!html.includes(anchor))throw Error('Missing reader template anchor: '+anchor);return html.replace(anchor,()=>text+anchor);};

export async function writeLearnPages(out,template,articles){
  const article=articles.find(a=>a.id==='cross-entropy');
  if(!article)throw Error('Missing the cross-entropy lesson.');
  const extra=articles.filter(a=>Object.hasOwn(discoverable,a.id)).map(article=>({article,...discoverable[article.id],route:staticRoute(article.id)}));
  const catalogLinks=extra.map(({article,title,route})=>'<p><a data-learn-id="'+article.id+'" href="'+route+'">'+escapeHTML(title)+'</a></p>').join('');
  const entry='<section id="staticDirectory" class="prose" aria-label="Featured lessons"><h1>Read the idea. See the computation.</h1><p>Visual lessons for engineers.</p><p><a data-learn-id="cross-entropy" href="'+learnRoute+'">'+escapeHTML(article.title)+'</a></p><p><a href="'+backpropRoute+'">'+backpropTitle+'</a></p>'+catalogLinks+'</section>';
  const tools=[
    [shapeRoute,'Why won’t these shapes multiply?','Paste a Linear shape error and test whether flattening fixes it.'],
    [convRoute,'Which axis is Conv1d reading?','Check whether PyTorch sees channels or time steps.'],
    [lossRoute,'Am I averaging validation loss correctly?','See whether batch size changes which checkpoint wins.'],
    [timeSplitRoute,'Did a future label leak into training?','Check when each label became known, not just when its row starts.']
  ];
  const toolPanel='<section class="home-tools" aria-label="Debug a real problem"><h2>Debug a real problem</h2><div class="home-tool-grid">'+tools.map(([route,title,description])=>'<a class="directory-playground" href="'+route+'"><span class="playground-copy"><strong>'+escapeHTML(title)+'</strong><span>'+escapeHTML(description)+'</span></span><span class="playground-open" aria-hidden="true">↗</span></a>').join('')+'</div></section>';
  const home=insert(template,'<section id="homePage"',entry.replace('</section>',()=>toolPanel+'</section>'));
  const title='Cross-Entropy Loss: A Visual Guide with PyTorch | Forget Code';
  const description='See why accuracy is not enough, calculate cross-entropy from three illustrated predictions, and verify the result with PyTorch.';
  const metadata='<link rel="canonical" href="'+origin+learnRoute+'"><meta name="description" content="'+description+'"><meta property="og:type" content="article"><meta property="og:title" content="'+title+'"><meta property="og:description" content="'+description+'"><meta property="og:url" content="'+origin+learnRoute+'">';
  const fallback='<article id="staticArticle" class="prose" data-article-id="cross-entropy"><h1>'+escapeHTML(article.title)+'</h1><p class="article-deck">'+escapeHTML(article.subtitle)+'</p>'+article.blocks.map(fallbackBlock).join('')+'<p><a href="'+logitsRoute+'">Try the PyTorch logits debugging lab</a></p><p><a href="'+lossRoute+'">Compare checkpoints without averaging batches incorrectly</a></p></article>';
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
  await Promise.all(extra.map(async ({article,title,example,code,route})=>{
    const heading=escapeHTML(title+' | Forget Code'), canonical=origin+route;
    const meta='<link rel="canonical" href="'+canonical+'"><meta name="description" content="'+escapeHTML(article.subtitle)+'"><meta property="og:type" content="article"><meta property="og:title" content="'+heading+'"><meta property="og:description" content="'+escapeHTML(article.subtitle)+'"><meta property="og:url" content="'+canonical+'">';
    const summary='<article id="staticArticle" class="prose" data-article-id="'+article.id+'"><h1>'+escapeHTML(title)+'</h1><p>'+escapeHTML(article.subtitle)+'</p><h2>A worked example</h2><p>'+escapeHTML(example)+'</p><figure class="article-code"><pre tabindex="0"><code>'+escapeHTML(code)+'</code></pre></figure>'+article.blocks.map(fallbackBlock).join('')+(article.id==='convolution'?'<p><a href="'+grayscaleRoute+'">Try a grayscale image with RGB convolution weights</a></p>':'')+'<p><a href="/">Browse all Forget Code lessons</a></p></article>';
    const page=insert(template.replace(/<title>[^<]*<\/title>/,'<title>'+heading+'</title>'+meta).replaceAll('href="#home"','href="/#home"'),'<section id="homePage"',summary);
    const output=resolve(out,'learn',article.id);
    await mkdir(output,{recursive:true});
    await writeFile(resolve(output,'index.html'),page);
  }));
  const shapeDir=resolve(out,'learn','pytorch-linear-shape-debugger');
  await mkdir(shapeDir,{recursive:true});
  const fibDir=resolve(out,'learn','fibonacci-recursion');
  await mkdir(fibDir,{recursive:true});
  const lossDir=resolve(out,'learn','pytorch-validation-loss-auditor');
  await mkdir(lossDir,{recursive:true});
  const allRoutes=['/','/learn/fibonacci-recursion/','/learn/teradata-unpivot/','/learn/teradata-identity/','/learn/teradata-bteq-logon/','/learn/teradata-view-grant-option/','/learn/sftp-remove-file/',learnRoute,backpropRoute,logitsRoute,shapeRoute,convRoute,grayscaleRoute,lossRoute,timeSplitRoute,...extra.map(({route})=>route)];
  await Promise.all([
    ...[['loss-audit.html','index.html'],['loss-audit.mjs','loss-audit.mjs']].map(([source,target])=>
      readFile(new URL('../prototypes/'+source,import.meta.url),'utf8').then(body=>writeFile(resolve(lossDir,target),body))),
    ...[['fibonacci-trace.html','index.html'],['fibonacci-trace.mjs','fibonacci-trace.mjs']].map(([source,target])=>
      readFile(new URL('../prototypes/'+source,import.meta.url),'utf8').then(body=>writeFile(resolve(fibDir,target),body))),
    ...[['linear-shape.html','index.html'],['linear-shape.mjs','linear-shape.mjs']].map(([source,target])=>
      readFile(new URL('../prototypes/'+source,import.meta.url),'utf8').then(body=>writeFile(resolve(shapeDir,target),body))),
    readFile(new URL('../prototypes/linear-shape-preview.png',import.meta.url)).then(body=>writeFile(resolve(shapeDir,'preview.png'),body)),
    readFile(new URL('../prototypes/linear-shape-word-tags-preview.png',import.meta.url)).then(body=>writeFile(resolve(shapeDir,'word-tags-preview.png'),body)),
    ...['mp4','webp'].map(ext=>readFile(new URL('../prototypes/linear-shape-token-axis.'+ext,import.meta.url)).then(body=>writeFile(resolve(shapeDir,'token-axis.'+ext),body))),
    readFile(new URL('../prototypes/linear-shape-challenge.png',import.meta.url)).then(body=>writeFile(resolve(shapeDir,'challenge-preview.png'),body)),
    writeFile(resolve(out,'index.html'),home),
    writeFile(resolve(directory,'index.html'),lesson),
    writeFile(resolve(backpropDirectory,'index.html'),backprop),
    readFile(new URL('./backprop.mjs',prototype),'utf8').then(source=>writeFile(resolve(backpropDirectory,'backprop.mjs'),source)),
    writeFile(resolve(logitsDirectory,'index.html'),logits),
    readFile(new URL('../prototypes/logits-check.mjs',import.meta.url),'utf8').then(source=>writeFile(resolve(logitsDirectory,'logits-check.mjs'),source)),
    writeFile(resolve(out,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n'),
    writeFile(resolve(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+allRoutes.map(route=>'<url><loc>'+origin+route+'</loc></url>').join('')+'</urlset>\n')
  ]);
}
