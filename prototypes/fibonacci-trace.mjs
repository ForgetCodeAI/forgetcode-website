export function fibonacciTrace(n, memoized=false) {
  if (!Number.isInteger(n) || n<0 || n>9) throw new RangeError('Choose an integer between 0 and 9.');
  const stack=[], cache=new Map(), steps=[];
  let calls=0, maxDepth=0, hits=0;
  const record=(type,n=null,value=null)=>steps.push({
    type,n,value,stack:[...stack],calls,hits,maxDepth,cached:[...cache].sort(([a],[b])=>a-b)
  });
  function visit(k) {
    calls++;
    stack.push(k);
    maxDepth=Math.max(maxDepth,stack.length);
    record('call',k);
    let value;
    if (memoized && cache.has(k)) {
      hits++;
      value=cache.get(k);
      record('hit',k,value);
    } else {
      value=k<2?k:visit(k-1)+visit(k-2);
      if (memoized) cache.set(k,value);
    }
    stack.pop();
    record('return',k,value);
    return value;
  }
  record('start');
  const value=visit(n);
  return {value,calls,maxDepth,hits,steps};
}
