import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../tensor_lens/static/learn/teradata-identity/index.html',import.meta.url),'utf8');
const manifest=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
test('old Teradata identity link lands on the exact worked example',()=>{
  assert.deepEqual(manifest.redirects.find(r=>r.source==='/teradata/1244-identity-column'),{
    source:'/teradata/1244-identity-column',destination:'/learn/teradata-identity/',permanent:true
  });
  assert.match(html,/<link rel="canonical" href="https:\/\/forgetcode\.com\/learn\/teradata-identity\/">/);
  assert.match(html,/signup_id INTEGER GENERATED ALWAYS AS IDENTITY\s+\(START WITH 1 INCREMENT BY 1 NO CYCLE\)/);
  assert.match(html,/INSERT INTO signup \(display_name\)/);
  assert.match(html,/Illustrative rows/);
});
