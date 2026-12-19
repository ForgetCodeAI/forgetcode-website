import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseArticle} from '../scripts/build-site.mjs';
import {writeLearnPages} from '../scripts/learn-pages.mjs';

test('cross-entropy entry contains meaningful HTML without JS and links to the existing reader',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'forgetcode-learn-'));
  try {
    const article=parseArticle(await readFile(new URL('../content/articles/cross-entropy.md',import.meta.url),'utf8'));
    const reader=await readFile(new URL('../tensor_lens/static/reader.html',import.meta.url),'utf8');
    await writeLearnPages(dir,reader,[article]);
    const [homepage,html,sitemap,robots]=await Promise.all([
      'index.html','learn/cross-entropy/index.html','sitemap.xml','robots.txt'
    ].map(path=>readFile(join(dir,path),'utf8')));
    assert.match(homepage,/href="\/learn\/cross-entropy\/"/);
    const tools=homepage.match(/<section class="home-tools"[^>]*>[\s\S]+?<\/section>/)?.[0];
    assert.ok(tools?.includes('Debug a real problem'));
    for(const slug of ['pytorch-linear-shape-debugger','pytorch-conv1d-shape-debugger','pytorch-validation-loss-auditor','time-series-label-leakage']){
      assert.ok(tools.includes('href="/learn/'+slug+'/"'));
    }
    assert.match(html,/<link rel="canonical" href="https:\/\/forgetcode\.com\/learn\/cross-entropy\/"/);
    assert.match(html,/<article id="staticArticle"[^>]*><h1>Cross-entropy/);
    assert.match(html,/<table class="ce-table">/);
    assert.match(html,/80%[\s\S]*60%[\s\S]*40%/);
    assert.match(html,/F\.cross_entropy/);
    assert.match(html,/href="\/#home"/);
    assert.match(sitemap,/https:\/\/forgetcode\.com\/learn\/cross-entropy\//);
    assert.match(robots,/Sitemap: https:\/\/forgetcode\.com\/sitemap\.xml/);
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test('the backprop lesson has a shareable route, working module path, and readable fallback',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'forgetcode-backprop-'));
  try {
    const article=parseArticle(await readFile(new URL('../content/articles/cross-entropy.md',import.meta.url),'utf8'));
    const reader=await readFile(new URL('../tensor_lens/static/reader.html',import.meta.url),'utf8');
    await writeLearnPages(dir,reader,[article]);
    const [homepage,html,script,sitemap]=await Promise.all([
      'index.html','learn/backpropagation/index.html','learn/backpropagation/backprop.mjs','sitemap.xml'
    ].map(path=>readFile(join(dir,path),'utf8')));
    assert.match(homepage,/href="\/learn\/backpropagation\/"/);
    assert.match(html,/rel="canonical" href="https:\/\/forgetcode\.com\/learn\/backpropagation\/"/);
    assert.match(html,/<noscript>.*4\.2436.*4\.0401/);
    assert.match(html,/loss\.backward\(\)/);
    assert.match(html,/from '\.\/backprop\.mjs'/);
    assert.equal(script,await readFile(new URL('../prototypes/backprop.mjs',import.meta.url),'utf8'));
    assert.match(sitemap,/https:\/\/forgetcode\.com\/learn\/backpropagation\//);
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test('logits lab is indexable and links from the cross-entropy lesson',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'forgetcode-logits-'));
  try {
    const article=parseArticle(await readFile(new URL('../content/articles/cross-entropy.md',import.meta.url),'utf8'));
    const reader=await readFile(new URL('../tensor_lens/static/reader.html',import.meta.url),'utf8');
    await writeLearnPages(dir,reader,[article]);
    const route='learn/pytorch-cross-entropy-logits/';
    const [lab,module,articleHtml,sitemap]=await Promise.all([route+'index.html',route+'logits-check.mjs','learn/cross-entropy/index.html','sitemap.xml'].map(path=>readFile(join(dir,path),'utf8')));
    assert.ok(lab.includes('https://forgetcode.com/'+route));
    assert.ok(lab.includes("from './logits-check.mjs'"));
    assert.ok(lab.includes('0.3412'));
    assert.ok(module.includes('export function compare'));
    assert.ok(articleHtml.includes('href="/'+route+'"'));
    assert.ok(sitemap.includes('https://forgetcode.com/'+route));
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test('four existing notebook lessons have crawlable standalone entry points',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'forgetcode-notebook-entry-'));
  try {
    const ids=['convolution','gradients','broadcasting','tensor-shapes'];
    const articles=await Promise.all(['cross-entropy',...ids].map(async id=>
      parseArticle(await readFile(new URL('../content/articles/'+id+'.md',import.meta.url),'utf8'))));
    const reader=await readFile(new URL('../tensor_lens/static/reader.html',import.meta.url),'utf8');
    await writeLearnPages(dir,reader,articles);
    const home=await readFile(join(dir,'index.html'),'utf8');
    const sitemap=await readFile(join(dir,'sitemap.xml'),'utf8');
    for(const id of ids){
      const route='/learn/'+id+'/';
      const html=await readFile(join(dir,'learn',id,'index.html'),'utf8');
      assert.ok(home.includes('data-learn-id="'+id+'" href="'+route+'"'));
      assert.ok(sitemap.includes('<loc>https://forgetcode.com'+route+'</loc>'));
      assert.ok(html.includes('rel="canonical" href="https://forgetcode.com'+route+'"'));
      assert.ok(html.includes('data-article-id="'+id+'"'));
      assert.ok(html.includes('<h2>A worked example</h2>'));
      assert.ok(html.includes('src="/reader.js"'));
    }
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test('the token-axis walkthrough has explanatory social metadata and an image',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'forgetcode-preview-'));
  try {
    const article=parseArticle(await readFile(new URL('../content/articles/cross-entropy.md',import.meta.url),'utf8'));
    const reader=await readFile(new URL('../tensor_lens/static/reader.html',import.meta.url),'utf8');
    await writeLearnPages(dir,reader,[article]);
    const tool=join(dir,'learn/pytorch-linear-shape-debugger');
    const [html,image]=await Promise.all([readFile(join(tool,'index.html'),'utf8'),readFile(join(tool,'word-tags-preview.png'))]);
    const [clip,poster]=await Promise.all([readFile(join(tool,'token-axis.mp4')),readFile(join(tool,'token-axis.webp'))]);
    assert.equal(clip.subarray(4,8).toString(),'ftyp');
    assert.equal(poster.subarray(8,12).toString(),'WEBP');
    assert.match(html,/<video[^>]*playsinline[^>]*preload="none"[^>]*poster=".\/token-axis.webp"/);
    assert.match(html,/<source src=".\/token-axis.mp4" type="video\/mp4"/);
    const lesson=html.slice(html.indexOf('id="study-challenge"'),html.indexOf('<form id="form"'));
    assert.match(lesson,/Dogs chase balls,[\s\S]+Keep the word rows[\s\S]+Join the word rows first/);
    assert.match(lesson,/nn\.Linear\(2, 2\)\(x\)[\s\S]+nn\.Linear\(6, 2\)\(x\.flatten\(\)\)/);
    assert.match(lesson,/untrained layers only demonstrate output shapes[\s\S]+<summary>Watch a different example/);
    assert.match(lesson,/id="challenge-case" href="#case=[^"]+"/);
    assert.equal((lesson.match(/class="word-output" role="group"/g)||[]).length,4);
    assert.match(lesson,/Two score slots for the whole sentence[^>]*><span>Noun<\/span><span>Verb<\/span>/);
    assert.match(lesson,/id="challenge-message"/);
    const tags=html.match(/<meta (?:property|name)="(?:og|twitter):[^>]+>/g).join('\n');
    assert.match(tags,/og:image" content="https:\/\/forgetcode\.com\/learn\/pytorch-linear-shape-debugger\/word-tags-preview\.png"/);
    assert.match(tags,/one prediction per sequence instead of per token/);
    assert.match(tags,/Maya is tagged Person and Paris Place/);
    assert.equal((await readFile(join(tool,'preview.png'))).subarray(1,4).toString(),'PNG');
    assert.equal(image.subarray(1,4).toString(),'PNG');
    assert.equal(image.readUInt32BE(16),1200);
    assert.equal(image.readUInt32BE(20),630);
  } finally { await rm(dir,{recursive:true,force:true}); }
});


test('the validation loss entry point includes keyboard-native re-batching without replacing the auditor',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'forgetcode-rebatch-'));
  try {
    const article=parseArticle(await readFile(new URL('../content/articles/cross-entropy.md',import.meta.url),'utf8'));
    const reader=await readFile(new URL('../tensor_lens/static/reader.html',import.meta.url),'utf8');
    await writeLearnPages(dir,reader,[article]);
    const route=join(dir,'learn','pytorch-validation-loss-auditor');
    const page=await readFile(join(route,'index.html'),'utf8');
    assert.match(page,/<link rel="canonical" href="https:\/\/forgetcode\.com\/learn\/pytorch-validation-loss-auditor\/"/);
    assert.match(page,/<legend>Split the same 10 examples<\/legend>[\s\S]+name="rebatch-split" value="5" checked[\s\S]+name="rebatch-split" value="8"/);
    assert.match(page,/<noscript>.*0\.55 vs\. 0\.35.*0\.34 vs\. 0\.38/);
    assert.match(page,/<textarea id="rows"[^>]+>64, 0\.4, 0\.55\n4, 1\.4, 0\.55<\/textarea>/);
    assert.match(page,/id="unequal">Short final batch[\s\S]+id="equal">Equal batch sizes/);
    const script=await readFile(join(route,'loss-audit.mjs'),'utf8');
    assert.equal(script,await readFile(new URL('../prototypes/loss-audit.mjs',import.meta.url),'utf8'));
  } finally { await rm(dir,{recursive:true,force:true}); }
});

test('token/class axis example gives a different loss without changing the 2×2 shape',async()=>{
  const article=parseArticle(await readFile(new URL('../content/articles/cross-entropy.md',import.meta.url),'utf8'));
  const svg=await readFile(new URL('../tensor_lens/static/ce-token-axis.svg',import.meta.url),'utf8');
  const loss=(pairs)=>pairs.reduce((sum,[a,b],i)=>sum+Math.log1p(Math.exp(i===0?b-a:a-b)),0)/2;
  assert.equal(loss([[4,0],[3,1]]).toFixed(6),'1.072539');
  assert.equal(loss([[4,3],[0,1]]).toFixed(6),'0.313262');
  assert.match(svg,/across each token row[\s\S]+1\.072539[\s\S]+down each column[\s\S]+0\.313262/);
  const code=article.blocks.find(x=>x.type==='code'&&x.title.includes('class axis')).text;
  assert.match(code,/F\.cross_entropy\(logits, labels\)[\s\S]+logits\.transpose\(1, 2\)[\s\S]+logits\.reshape\(-1, 2\)[\s\S]+torch\.testing\.assert_close\(right, flat\)/);
  const dir=await mkdtemp(join(tmpdir(),'forgetcode-token-axis-loss-'));
  try{
    const reader=await readFile(new URL('../tensor_lens/static/reader.html',import.meta.url),'utf8');
    await writeLearnPages(dir,reader,[article]);
    const page=await readFile(join(dir,'learn/cross-entropy/index.html'),'utf8');
    const guide=await readFile(join(dir,'learn/pytorch-linear-shape-debugger/index.html'),'utf8');
    assert.match(page,/<h2 id="same-shape-wrong-loss">Optional: Same shape, wrong loss<\/h2>[\s\S]+<img src="\/ce-token-axis\.svg"/);
    assert.match(guide,/href="\/learn\/cross-entropy\/#same-shape-wrong-loss"/);
    assert.match(page,/href="\/learn\/pytorch-cross-entropy-logits\//);
  }finally{await rm(dir,{recursive:true,force:true});}
});
