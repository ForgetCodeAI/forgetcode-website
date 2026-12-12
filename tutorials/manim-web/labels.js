// Browser-rendered SVG glyphs stay crisp at any device pixel ratio.
// Share the scene's fixed 12 × 9 world coordinates; never rasterize labels into WebGL.
export const project=([x,y])=>[(x+6)*100,(4.5-y)*100];
export function fontUnits(units,minPixels,width){return Math.max(units,minPixels*1200/Math.max(1,width));}
export function createLabels(host){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),labels=[];
 svg.setAttribute('viewBox','0 0 1200 900');svg.setAttribute('aria-hidden','true');svg.classList.add('manim-labels');
 host.append(svg);
 function add(value,position,{size=28,minPixels=10,color='#263c4a',weight=400,mono=false,anchor='middle'}={}){
  const element=document.createElementNS(ns,'text');element.textContent=String(value);
  element.setAttribute('fill',color);element.setAttribute('text-anchor',anchor);element.setAttribute('dominant-baseline','central');element.setAttribute('font-weight',weight);
  if(mono)element.classList.add('manim-label-mono');
  svg.append(element);
  const item={element,size,minPixels,move(point){const [x,y]=project(point);element.setAttribute('x',x);element.setAttribute('y',y);},opacity(value){element.setAttribute('opacity',value);},text(value){element.textContent=String(value);}};
  item.move(position);labels.push(item);return item;
 }
 function resize(width){labels.forEach(({element,size,minPixels})=>element.setAttribute('font-size',fontUnits(size,minPixels,width)));}
 return {add,resize,destroy(){svg.remove();}};
}
