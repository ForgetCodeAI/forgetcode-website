const positive=n=>Number.isSafeInteger(n)&&n>0;
export function diagnose(error) {
  const text=String(error);
  const match=text.match(/mat1 and mat2 shapes cannot be multiplied\s*\(\s*(\d+)\s*[x×]\s*(\d+)\s+and\s+(\d+)\s*[x×]\s*(\d+)\s*\)/i);
  if(!match&&/^\s*(?:RuntimeError:\s*)?mat1 and mat2 must have the same dtype\b/im.test(text))
    throw Error('This is a dtype mismatch, not a shape mismatch. Check x.dtype and the failing layer’s weight.dtype; flattening won’t change either.');
  if(!match)throw Error('Paste the PyTorch line with both shapes, e.g. (56x28 and 784x10).');
  const [rows,actual,expected,outputs]=match.slice(1).map(Number);
  if(![rows,actual,expected,outputs].every(positive))throw Error('All dimensions must be positive safe integers.');
  if(actual===expected)throw Error('These inner dimensions already match. Check that you pasted the exact error.');
  return {rows,actual,expected,outputs};
}

export function compareShape(error, shape) {
  const e=diagnose(error);
  const input=String(shape).trim().replace(/^\[([^\[\]]*)\]$|^\(([^()]*)\)$/,'$1$2');
  if(!/^\d+(?:\s*,\s*\d+)+$/.test(input))throw Error('Enter at least two comma-separated dimensions, as shown by x.shape.');
  const dims=input.split(',').map(Number);
  const prefix=dims.slice(0,-1).reduce((a,b)=>a*b,1), features=dims.slice(1).reduce((a,b)=>a*b,1);
  if(!dims.every(positive)||!positive(prefix)||!positive(features))throw Error('Use positive dimensions with safe integer products.');
  if(dims.at(-1)!==e.actual||prefix!==e.rows)throw Error('That input shape does not reproduce the first matrix in the error.');
  return {dims, features, keepsAxes:[...dims.slice(0,-1),e.outputs], flattensTo:[dims[0],features], flattenOutput:[dims[0],e.outputs], flattenFits:features===e.expected, singleItemFits:prefix*e.actual===e.expected};
}

// Fragment only: no traceback, model names, file paths, or query parameters.
export function caseFragment(error, shape='') {
  const e=diagnose(error);
  const dims=String(shape).trim()?compareShape(error,shape).dims:[];
  return '#case='+[e.rows,e.actual,e.expected,e.outputs].join(',')+(dims.length?';'+dims.join(','):'');
}

export function readCase(fragment) {
  if(typeof fragment!=='string'||fragment.length>230||!/^#case=\d+(,\d+){3}(;\d+(,\d+)+)?$/.test(fragment))throw Error('This diagnosis link is invalid.');
  const [base,shape='']=fragment.slice(6).split(';');
  const [a,b,c,d]=base.split(',');
  const error='RuntimeError: mat1 and mat2 shapes cannot be multiplied ('+a+'x'+b+' and '+c+'x'+d+')';
  caseFragment(error,shape);
  return {error,shape:shape.replaceAll(',',', ')};
}
