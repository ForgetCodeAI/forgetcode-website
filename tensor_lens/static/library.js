/* Articles are independent documents; collections supply an optional reading order. */
(function(root){
  const id=/^[a-z0-9-]+$/;
  function validateVideo(media){const api=typeof module!=='undefined'?require('./article-video.js'):root.ArticleVideoMedia;if(!api?.validMedia(media))throw Error('Invalid article video.');}
  function validate(data,lessonIds,sampleIds=['volume','network','gradients','broadcast']){
    if(data?.version!==2||!Array.isArray(data.articles)||!Array.isArray(data.collections))throw Error('Unsupported library.');
    const ids=new Set();
    for(const article of data.articles){
      if(!id.test(article.id)||ids.has(article.id)||typeof article.title!=='string'||!Array.isArray(article.blocks)||!article.blocks.length||!['notebook','article'].includes(article.kind))throw Error('Invalid article.');
      ids.add(article.id);
      for(const block of article.blocks){
        if(!['paragraph','heading','callout','formula','diagram','player','references','video','code'].includes(block.type))throw Error('Unknown article block.');
        if(block.type==='video')validateVideo(block.media);
        if(block.type==='code'&&(!id.test(block.language)||typeof block.text!=='string'||!block.text.trim()||typeof block.title!=='string'||typeof block.caption!=='string'))throw Error('Invalid article code block.');
        if(block.type==='player'){
          if(Boolean(block.lesson)===Boolean(block.sample))throw Error('A player needs exactly one lesson or sample.');
          if(block.lesson&&!lessonIds.includes(block.lesson))throw Error('Article references an unknown lesson.');
          if(block.sample&&!sampleIds.includes(block.sample))throw Error('Article references an unknown sample.');
        }
      }
    }
    const collections=new Set();
    for(const collection of data.collections){
      if(!id.test(collection.id)||collections.has(collection.id)||typeof collection.title!=='string'||!collection.articles?.length||new Set(collection.articles).size!==collection.articles.length||collection.articles.some(a=>!ids.has(a)))throw Error('Invalid collection.');
      if(collection.intro)validateVideo(collection.intro);
      collections.add(collection.id);
    }
    return data;
  }
  function resolve(data,hash){
    let [mode,key,articleId]=hash.replace(/^#\/?/,'').split('/');
    // Existing shared links keep working while the old modes disappear from the UI.
    if(mode==='paper')mode='collection';
    if(mode==='folder'){mode='article';key=articleId;}
    if(!mode||mode==='home')return {mode:'home',canonical:'#home'};
    if(mode==='collection'&&key==='tensor-foundations'){mode='article';key='tensor-shapes';}
    if(mode==='article'){
      const article=data.articles.find(a=>a.id===key);
      if(!article)return {mode:'home',canonical:'#home',missing:true};
      const collection=data.collections.find(c=>c.articles.includes(key))||null;
      return {mode,article,collection,articles:collection?.articles||[key],canonical:`#article/${key}`};
    }
    if(mode==='collection'){
      const collection=data.collections.find(c=>c.id===key);
      if(!collection||articleId&&!collection.articles.includes(articleId))return {mode:'home',canonical:'#home',missing:true};
      return {mode,collection,articles:collection.articles,article:data.articles.find(a=>a.id===articleId)||null,canonical:`#collection/${key}${articleId?'/'+articleId:''}`};
    }
    return {mode:'home',canonical:'#home',missing:true};
  }
  function search(data,query='',kind='all'){
    const terms=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    const matches=text=>terms.every(term=>text.toLocaleLowerCase().includes(term));
    const collected=new Set(data.collections.flatMap(c=>c.articles));
    const articles=data.articles.filter(a=>!collected.has(a.id)&&(kind==='all'||a.kind===kind)&&matches([a.title,a.subtitle,a.eyebrow,...data.collections.filter(c=>c.articles.includes(a.id)).map(c=>c.title)].join(' ')));
    const collections=data.collections.filter(c=>matches([c.title,c.description,c.eyebrow,...c.articles.map(id=>{const a=data.articles.find(a=>a.id===id);return a.title+' '+a.subtitle;})].join(' ')));
    return {articles,collections};
  }
  const api={validate,resolve,search};if(typeof module!=='undefined')module.exports=api;else root.ArticleLibrary=api;
})(typeof window==='undefined'?globalThis:window);
