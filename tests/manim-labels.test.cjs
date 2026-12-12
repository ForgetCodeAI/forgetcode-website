const test=require('node:test'),assert=require('node:assert/strict');

test('SVG labels follow the same world coordinates when seeking in either direction',async()=>{
 const {project}=await import('../tutorials/manim-web/labels.js');
 const {frameAt}=await import('../tutorials/manim-web/timeline.js');
 assert.deepEqual(project([0,0,0]),[600,450]);
 assert.deepEqual(project([-6,4.5,0]),[0,0]);
 assert.deepEqual(project([6,-4.5,0]),[1200,900]);
 const at=p=>project(frameAt('reshape',p).tiles[12].position);
 const midpoint=at(.7);at(1);assert.deepEqual(at(.7),midpoint);
 const end=at(1);assert.ok(Math.abs(end[0]-757.5)<1e-8);assert.equal(end[1],355);
});

test('labels preserve text, movement, opacity and readable size through resize',async()=>{
 const {createLabels}=await import('../tutorials/manim-web/labels.js');
 class Element{
  constructor(){this.attributes={};this.children=[];this.classList={add(){}};}
  setAttribute(name,value){this.attributes[name]=String(value);}
  append(child){child.parent=this;this.children.push(child);}
  remove(){this.parent.children=this.parent.children.filter(child=>child!==this);}
 }
 const previous=global.document;global.document={createElementNS:()=>new Element()};
 try{
  const host=new Element(),labels=createLabels(host),label=labels.add(12,[0,0,0],{size:31,minPixels:10});
  assert.equal(label.element.textContent,'12');
  label.move([1,2,0]);label.opacity(.25);
  assert.equal(label.element.attributes.x,'700');assert.equal(label.element.attributes.y,'250');
  assert.equal(label.element.attributes.opacity,'0.25');
  labels.resize(280);assert.ok(Math.abs(Number(label.element.attributes['font-size'])*280/1200-10)<1e-8);
  labels.resize(1200);assert.equal(label.element.attributes['font-size'],'31');
  label.text('volume[1, 0, 0]');assert.equal(label.element.textContent,'volume[1, 0, 0]');
  labels.destroy();assert.equal(host.children.length,0);
 }finally{global.document=previous;}
});
