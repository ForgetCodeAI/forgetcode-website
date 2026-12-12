import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {issueSession,verifySession,sameOrigin} from '../lib/session.mjs';
import {parseArticle} from '../scripts/build-site.mjs';

test('signed player sessions reject tampering and expiry',()=>{
  const key='s'.repeat(64),token=issueSession(key,'a'.repeat(32),100);
  assert.match(verifySession(token,key,101).name,/^fc-/);
  assert.throws(()=>verifySession(token+'x',key,101));
  assert.throws(()=>verifySession(token,'different',101));
  assert.throws(()=>verifySession(token,key,100+3600000));
});
test('cross-origin execution requests are rejected',()=>{
  assert.ok(sameOrigin({headers:{host:'forgetcode.com',origin:'https://forgetcode.com'}}));
  assert.equal(sameOrigin({headers:{host:'forgetcode.com',origin:'https://other.test'}}),false);
  assert.equal(sameOrigin({headers:{host:'forgetcode.com','sec-fetch-site':'cross-site'}}),false);
});
test('Markdown migration preserves every existing article block',async()=>{
  const baseline=JSON.parse(await readFile(new URL('../tensor_lens/static/library.json',import.meta.url),'utf8'));
  for(const article of baseline.articles){
    const parsed=parseArticle(await readFile(new URL(`../content/articles/${article.id}.md`,import.meta.url),'utf8'));
    assert.deepEqual(parsed,article);
  }
});
test('unfinished content directives fail instead of silently dropping content',()=>{
  assert.throws(()=>parseArticle('---\n{}\n---\n```forgetcode\n{}'));
});
