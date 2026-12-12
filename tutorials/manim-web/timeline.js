// Pure authored scene state: seeking backwards reconstructs the same frame.
export const clamp=x=>Math.max(0,Math.min(1,x));
export function beat(p,a,b){const t=clamp((p-a)/(b-a));return t*t*(3-2*t);}
export const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export const vector=i=>[-4.4+(i%12)*.8,1.05-Math.floor(i/12)*1.4,0];
export function volume(i,transpose=false){const l=Math.floor(i/12),r=Math.floor(i%12/4),c=i%4;return transpose?[-2.85+l*5.7+(r-1)*.85,1.25-c*.85,0]:[-2.85+l*5.7+(c-1.5)*.85,.95-r*.85,0];}
export function frameAt(id,progress){
 const p=clamp(progress),tiles=[];
 for(let i=0;i<24;i++){
  let position=volume(i),opacity=1,target=null,highlight=false;
  if(id==='sequence'){position=vector(i);opacity=beat(p,.02+i/60,.13+i/60);}
  if(id==='reshape'){position=mix(vector(i),volume(i),beat(p,.55,.83));target=[Math.floor(i/12),Math.floor(i%12/4),i%4];highlight=i===12&&p>=.83;}
  if(id==='layer'){
   if(i<12)opacity=1-beat(p,.33,.7);else{position=mix(volume(i),[volume(i)[0]-2.85,volume(i)[1],0],beat(p,.52,.85));target=[Math.floor(i%12/4),i%4];}
  }
  if(id==='row'){
   position=[volume(i)[0]-2.85,volume(i)[1],0];
   if(i<12)opacity=0;else if(i<16||i>19)opacity=1-beat(p,.13,.7);else{position=mix(position,[(i-17.5)*1.05,0,0],beat(p,.37,.7));target=[i-16];highlight=p>=.13;}
  }
  if(id==='slice'){
   const selected=i%2===0;
   if(!selected)opacity=1-beat(p,.18,.55);else{position=mix(position,[-2.85+Math.floor(i/12)*5.7+(Math.floor(i%4/2)-.5)*.85,.95-Math.floor(i%12/4)*.85,0],beat(p,.45,.82));target=[Math.floor(i/12),Math.floor(i%12/4),Math.floor(i%4/2)];highlight=p>=.18&&p<.82;}
  }
  if(id==='transpose'){position=mix(position,volume(i,true),beat(p,.25,.67));target=[Math.floor(i/12),i%4,Math.floor(i%12/4)];highlight=i===6&&p>=.7;}
  tiles.push({value:i,position,opacity,target,highlight});
 }
 let note='';
 if(id==='sequence')note='shape (24,) · one vector, wrapped to fit';
 if(id==='reshape')note=p<.83?'24 = 2 layers × 3 rows × 4 columns':'values[12] → volume[1, 0, 0] → 12';
 if(id==='layer')note=p<.85?'(2, 3, 4) → (3, 4)':'One layer selected. The layer axis disappears.';
 if(id==='row')note='(3, 4) → (4,) · values 16, 17, 18, 19';
 if(id==='slice')note=p<.82?'Keep all layers and rows. Select columns 0 and 2.':'(2, 3, 4) → (2, 3, 2)';
 if(id==='transpose')note=p<.7?'(2, 3, 4) → (2, 4, 3)':'[0, 1, 2] → [0, 2, 1] · still the value 6';
 return {tiles,note};
}
