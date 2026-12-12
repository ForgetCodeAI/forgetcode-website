const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../tensor_lens/static/runtime-app.js'),'utf8');
const start=source.indexOf('function previewCoverage('),end=source.indexOf('function snapshotCard(',start);
const context={escapeHTML:String};vm.createContext(context);vm.runInContext(source.slice(start,end),context);
const {previewCoverage,previewNotice}=context;
const plane=(rows,cols)=>Array.from({length:rows},()=>Array(cols).fill(1));
test('recorded table reports actual rows and columns, with current-versus-historical guidance',()=>{
 const c=previewCoverage({shape:[8,12],values:plane(4,4)});
 assert.equal(c.partial,true);assert.equal(c.shown,16);assert.equal(c.summary,'Showing 4 of 8 rows · 4 of 12 columns');
 assert.match(c.hint,/saved at this step/);assert.match(c.hint,/current values/);assert.match(previewNotice(c),/Partial preview/);
});
test('recorded layers report layer omissions and higher fixed axes',()=>{
 const c=previewCoverage({shape:[2,5,8,12],values:plane(4,4),depth_axis:1,fixed:[0,0,0,0],layers:[0,1,2].map(index=>({index,values:plane(4,4)}))},{layered:true});
 assert.equal(c.shown,48);assert.match(c.summary,/3 of 5 layers \(axis 1\)/);assert.match(c.summary,/axis 0 = 0/);
});
test('complete layers are not marked partial just because the server plane is partial',()=>{
 const c=previewCoverage({shape:[2,2,2],partial:true,values:plane(2,2),depth_axis:0,layers:[0,1].map(index=>({index,values:plane(2,2)}))},{layered:true});
 assert.equal(c.partial,false);assert.equal(c.shown,8);assert.equal(previewNotice(c),'');
});
test('live Layers counts the six visible columns, not the sixteen fetched columns',()=>{
 const c=previewCoverage({shape:[2,8,10],row_axis:1,col_axis:2,depth_axis:0,values:plane(8,10),layers:[0,1].map(index=>({index,values:plane(8,10)}))},{live:true,layered:true});
 assert.equal(c.shown,72);assert.match(c.summary,/6 of 8 rows · 6 of 10 columns/);assert.match(c.hint,/Switch to Matrix/);
});
test('live Matrix supports swapped axes, last pages and fixed slices',()=>{
 const c=previewCoverage({shape:[3,20,7],row_axis:2,col_axis:1,row_start:0,col_start:16,fixed:[2,0,0],values:plane(7,4)},{live:true});
 assert.match(c.summary,/7 of 7 rows · 4 of 20 columns · axis 0 = 2/);assert.match(c.hint,/page arrows/);
});
test('vectors, scalars, empty tensors and unavailable values do not produce misleading warnings',()=>{
 assert.equal(previewCoverage({shape:[20],values:plane(1,16)}).summary,'Showing 16 of 20 values');
 assert.equal(previewCoverage({shape:[],values:[[1]]}).partial,false);
 assert.equal(previewCoverage({shape:[0,8],values:[]}).summary,'Empty tensor');
 assert.equal(previewCoverage({shape:[8,8],notice:'Metadata only'}),null);
 assert.equal(previewCoverage({value:'text'}),null);
});
