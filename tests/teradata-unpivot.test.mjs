import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {DatabaseSync} from 'node:sqlite';

const html=readFileSync(new URL('../tensor_lens/static/learn/teradata-unpivot/index.html',import.meta.url),'utf8');
const code=id=>html.match(new RegExp('<code id="'+id+'">([\\s\\S]*?)</code>'))[1];
test('visible NULL toggle and displayed SQL agree on the actual result',()=>{
  const items={
    'include-nulls':{checked:true,addEventListener(name,fn){assert.equal(name,'change');this.change=fn;}},
    'missing-quarter':{},controls:{hidden:true},'row-count':{},
    'teradata-sql':{textContent:code('teradata-sql')},
    'portable-sql':{textContent:code('portable-sql')}
  };
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>items[id]}});
  const db=new DatabaseSync(':memory:');
  db.exec("CREATE TABLE quarterly_sales(store_id TEXT, q1 INTEGER, q2 INTEGER); INSERT INTO quarterly_sales VALUES ('A', 10, 12), ('B', 6, NULL);");
  const rows=()=>db.prepare(items['portable-sql'].textContent).all().map(r=>[r.store_id,r.quarter_name,r.sales]);
  assert.equal(items.controls.hidden,false);
  assert.equal(items['missing-quarter'].hidden,false);
  assert.match(items['row-count'].textContent,/4 rows/);
  assert.deepEqual(rows(),[['A','Q1',10],['A','Q2',12],['B','Q1',6],['B','Q2',null]]);
  items['include-nulls'].checked=false;
  items['include-nulls'].change();
  assert.equal(items['missing-quarter'].hidden,true);
  assert.match(items['row-count'].textContent,/3 rows/);
  assert.match(items['teradata-sql'].textContent,/UNPIVOT EXCLUDE NULLS/);
  assert.deepEqual(rows(),[['A','Q1',10],['A','Q2',12],['B','Q1',6]]);
  items['include-nulls'].checked=true;
  items['include-nulls'].change();
  assert.match(items['teradata-sql'].textContent,/UNPIVOT INCLUDE NULLS/);
  assert.equal(rows().length,4);
  db.close();
});

test('legacy path points exactly to canonical lesson, not a broad catchall',()=>{
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
  assert.deepEqual(config.redirects.find(x=>x.source==='/teradata/1294-converting-columns-into-rows'),{
    source:'/teradata/1294-converting-columns-into-rows', destination:'/learn/teradata-unpivot/', permanent:true
  });
  assert.match(html,/<link rel="canonical" href="https:\/\/forgetcode\.com\/learn\/teradata-unpivot\/">/);
});
