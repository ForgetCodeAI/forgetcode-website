const test=require('node:test'),assert=require('node:assert/strict');
const {validate,resolve,search}=require('../tensor_lens/static/library.js');
const library=require('../tensor_lens/static/library.json'),lessons=require('../tensor_lens/static/tutorials.json').tutorials.map(t=>t.id);
test('library supports prose-only, player-only, and mixed articles',()=>{
 const data=validate(library,lessons);
 assert.ok(data.articles.find(a=>a.id==='clip-reading').blocks.every(b=>b.type!=='player'));
 assert.ok(data.articles.find(a=>a.id==='clip-lab').blocks.every(b=>b.type==='player'));
 assert.ok(data.articles.find(a=>a.id==='clip-loss').blocks.some(b=>b.type==='player'));
});
test('home is the default and collection overview does not mount an article',()=>{
 assert.equal(resolve(library,'').mode,'home');
 const overview=resolve(library,'#collection/clip');assert.equal(overview.mode,'collection');assert.equal(overview.article,null);assert.equal(overview.articles.length,4);
});
test('every notebook has an independent article route and optional collection context',()=>{
 const article=resolve(library,'#article/clip-loss'),collection=resolve(library,'#collection/clip/clip-loss');
 assert.equal(article.article,collection.article);assert.equal(article.mode,'article');assert.equal(article.canonical,'#article/clip-loss');
 const standalone=structuredClone(library);standalone.collections=[];
 validate(standalone,lessons);const route=resolve(standalone,'#article/tensor-shapes');
 assert.equal(route.collection,null);assert.deepEqual(route.articles,['tensor-shapes']);
});
test('old paper and folder links resolve without restoring old modes',()=>{
 assert.equal(resolve(library,'#paper/clip/clip-loss').canonical,'#collection/clip/clip-loss');
 assert.equal(resolve(library,'#folder/learning/tensor-shapes').canonical,'#article/tensor-shapes');
});
test('missing and out-of-collection articles return home with a visible missing-page signal',()=>{
 for(const hash of ['#collection/missing','#article/missing','#collection/clip/tensor-shapes']){
  const route=resolve(library,hash);assert.equal(route.mode,'home');assert.equal(route.missing,true);
 }
 const bad=structuredClone(library);bad.articles[0].blocks.push({type:'player',lesson:'missing'});assert.throws(()=>validate(bad,lessons));
 const duplicate=structuredClone(library);duplicate.collections[0].articles.push(duplicate.collections[0].articles[0]);assert.throws(()=>validate(duplicate,lessons));
});
test('home separates collection members from independent topics, including during search',()=>{
 const result=search(library,'');
 assert.deepEqual(result.collections.map(c=>c.id),['clip']);
 assert.deepEqual(result.articles.map(a=>a.id),['tensor-shapes','convolution','gradients','broadcasting']);
 const members=new Set(library.collections.flatMap(c=>c.articles));
 assert.ok(result.articles.every(a=>!members.has(a.id)));
 const clip=search(library,'contrastive loss');assert.equal(clip.articles.length,0);assert.deepEqual(clip.collections.map(c=>c.id),['clip']);
 assert.deepEqual(search(library,'convolution').articles.map(a=>a.id),['convolution']);
 assert.deepEqual(search(library,'transpose').articles.map(a=>a.id),['tensor-shapes']);
 assert.equal(search(library,'nothing matches this').articles.length,0);
 assert.equal(search(library,'nothing matches this').collections.length,0);
});
test('independent topics can contain reading, runnable samples, or both',()=>{
 assert.ok(library.articles.find(a=>a.id==='gradients').blocks.every(b=>b.type==='player'));
 const convolution=library.articles.find(a=>a.id==='convolution');assert.ok(convolution.blocks.some(b=>b.type==='paragraph'));
 assert.equal(convolution.blocks.find(b=>b.type==='player').sample,'network');
 const unknown=structuredClone(library);unknown.articles.find(a=>a.id==='convolution').blocks.find(b=>b.type==='player').sample='missing';assert.throws(()=>validate(unknown,lessons));
 const both=structuredClone(library);both.articles.find(a=>a.id==='convolution').blocks.find(b=>b.type==='player').lesson='volume';assert.throws(()=>validate(both,lessons));
 const reading=structuredClone(library);reading.articles.push({id:'standalone-note',kind:'article',title:'A note',subtitle:'A plain reading topic',eyebrow:'NOTES',minutes:1,blocks:[{type:'paragraph',text:'Read this.'}]});
 validate(reading,lessons);assert.equal(search(reading,'plain reading').articles[0].id,'standalone-note');
});
test('teaching matrices display captured values rather than authored sample numbers',()=>{
 const {render}=require('../tensor_lens/static/teaching-scenes.js');
 const event={outputs:[{shape:[2,2],values:[[.125,.875],[.75,.25]]}]};
 const html=render(event,{caption:'Read the result',visual:{kind:'matrix',rowPrefix:'Image',columnPrefix:'Caption'}});
 assert.match(html,/0\.125/);assert.match(html,/0\.875/);assert.match(html,/Image 1/);assert.match(html,/2 × 2/);
 assert.doesNotMatch(render({outputs:[]},{caption:'No value',visual:{kind:'scalar'}}),/>0</);
});
