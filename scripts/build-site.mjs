import {readFile,writeFile,mkdir,cp,rm} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export function parseArticle(source) {
  const match=source.match(/^---\n([\s\S]*?)\n---\n/);
  if(!match)throw Error('Article needs JSON front matter between --- lines.');
  const article=JSON.parse(match[1]);
  const lines=source.slice(match[0].length).trim().split('\n'),blocks=[];
  for(let i=0;i<lines.length;){
    if(!lines[i].trim()){i++;continue;}
    if(lines[i]==='```forgetcode'){
      const start=++i;while(i<lines.length&&lines[i]!=='```')i++;
      if(i===lines.length)throw Error('Unclosed Forget Code block.');
      blocks.push(JSON.parse(lines.slice(start,i++).join('\n')));
    }else if(lines[i].startsWith('## ')){blocks.push({type:'heading',text:lines[i++].slice(3)});}
    else{
      const paragraph=[];
      while(i<lines.length&&lines[i].trim()&&!lines[i].startsWith('## ')&&lines[i]!=='```forgetcode')paragraph.push(lines[i++]);
      blocks.push({type:'paragraph',text:paragraph.join('\n')});
    }
  }
  return {...article,blocks};
}

export async function build(root=process.cwd()) {
  const read=async name=>JSON.parse(await readFile(resolve(root,name),'utf8'));
  const index=await read('content/index.json');
  const articles=await Promise.all(index.articles.map(async id=>parseArticle(await readFile(resolve(root,`content/articles/${id}.md`),'utf8'))));
  const collections=await Promise.all(index.collections.map(id=>read(`content/collections/${id}.json`)));
  const tutorials=await Promise.all(index.lessons.map(async id=>{
    const {codeFile,...lesson}=await read(`content/lessons/${id}.json`);
    if(!/^[a-z0-9-]+\.py$/.test(codeFile))throw Error('Invalid lesson code filename.');
    return {...lesson,code:await readFile(resolve(root,'content/lessons',codeFile),'utf8')};
  }));
  // These browser modules use CommonJS only under Node. Evaluate with their own
  // isolated wrapper because the repository itself is an ES module project.
  const {runInNewContext}=await import('node:vm');
  const load=async name=>{const module={exports:{}};runInNewContext(await readFile(resolve(root,'tensor_lens/static',name),'utf8'),{module,URL,require:n=>{if(n==='./article-video.js')return video;throw Error(n);}});return module.exports;};
  const video=await load('article-video.js');
  const library={version:2,default:'home',articles,collections};
  (await load('library.js')).validate(library,tutorials.map(t=>t.id));
  const out=resolve(root,'dist');await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
  await cp(resolve(root,'tensor_lens/static'),out,{recursive:true});
  // The local server maps the player and reader to different URLs.
  await cp(resolve(out,'index.html'),resolve(out,'player.html'));
  await cp(resolve(out,'reader.html'),resolve(out,'index.html'));
  await writeFile(resolve(out,'library.json'),JSON.stringify(library));
  await writeFile(resolve(out,'tutorials.json'),JSON.stringify({version:1,tutorials}));
  await writeFile(resolve(out,'robots.txt'),'User-agent: *\nAllow: /\n');
  await mkdir(resolve(root,'lib'),{recursive:true});
  const modules=['__init__','server','worker','inspection','lesson','runtime_trace','motion','formatting','speech','cloud_gateway'];
  const files=await Promise.all(modules.map(async name=>({path:`tensor_lens/${name}.py`,content:await readFile(resolve(root,`tensor_lens/${name}.py`),'utf8')})));
  await writeFile(resolve(root,'lib/python-bundle.json'),JSON.stringify(files));
  console.log(`Built ${articles.length} articles, ${collections.length} collection, ${tutorials.length} lessons.`);
  return library;
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await build();
