const whole=(value,min,label)=>{
  if (!Number.isSafeInteger(value) || value<min || value>1_000_000) throw Error(label+' must be a whole number from '+min+' to 1,000,000.');
  return value;
};

export const cases=Object.freeze({
  sequence:Object.freeze({shape:'2, 128, 32',layout:'NLC',channelsPerGroup:32,outChannels:64,groups:1,kernel:4,stride:2,padding:2,dilation:1}),
  square:Object.freeze({shape:'1, 3, 3',layout:'NLC',channelsPerGroup:3,outChannels:1,groups:1,kernel:2,stride:1,padding:0,dilation:1}),
  grouped:Object.freeze({shape:'4, 8, 20',layout:'NCL',channelsPerGroup:2,outChannels:6,groups:3,kernel:3,stride:1,padding:0,dilation:1}),
});

// Ordinary Conv1d only: batched tensors and symmetric integer padding.
// The caller declares the axis order; matching dimensions cannot prove semantics.
export function inspectConv1d({shape,layout,channelsPerGroup,outChannels,groups,kernel,stride,padding,dilation}) {
  if (typeof shape!=='string'||shape.length>60||!/^\d+\s*,\s*\d+\s*,\s*\d+$/.test(shape.trim())) throw Error('Enter exactly three comma-separated dimensions for a batched input.');
  const [n,a,b]=shape.split(',').map(x=>whole(Number(x),1,'Input dimension'));
  if (layout!=='NCL'&&layout!=='NLC') throw Error('Choose the axis order produced by your data pipeline.');
  const expected=whole(channelsPerGroup,1,'Weight channels per group')*whole(groups,1,'Groups');
  whole(outChannels,1,'Output channels');
  if(outChannels%groups!==0) throw Error('Output channels must be divisible by groups.');
  const receptive=whole(dilation,1,'Dilation')*(whole(kernel,1,'Kernel size')-1)+1;
  whole(padding,0,'Padding'); whole(stride,1,'Stride');
  const raw=[n,a,b], prepared=layout==='NLC'?[n,b,a]:raw.slice();
  const [,channels,length]=prepared;
  const outputLength=Math.floor((length+2*padding-receptive)/stride)+1;
  return {
    raw,prepared,expected,rawRead:a,channels,length,
    transpose:layout==='NLC', rawMatches:a===expected, channelsMatch:channels===expected,
    output:channels===expected&&outputLength>0?[n,outChannels,outputLength]:null,
    tooShort:outputLength<1
  };
}

// One deliberately small numerical counterexample. The filter uses the first
// channel only and weights the next time point ten times as heavily.
export function squareExample() {
  const grid=[[1,2,3],[4,5,6],[7,8,9]];
  const firstRow=grid[0];
  const firstColumn=grid.map(row=>row[0]);
  const windows=xs=>xs.slice(0,-1).map((value,i)=>value+10*xs[i+1]);
  return {firstRow,firstColumn,unchanged:windows(firstRow),transposed:windows(firstColumn)};
}
