import assert from 'node:assert/strict';
import {remoteCommand} from '../lib/cloud-runtime.mjs';
import {issueSession,verifySession} from '../lib/session.mjs';
const secret=process.env.SESSION_SIGNING_KEY;
const claims=()=>verifySession(issueSession(secret,'a'.repeat(32)),secret);
const first=claims(),second=claims();
try{
  const code='import torch\nx = torch.arange(48).reshape(3, 4, 4)\ny = x[:, :, 1]\nprint(y)\n';
  let state=await remoteCommand(first,'command',{action:'start',code});
  assert.equal(state.status,'paused');
  state=await remoteCommand(first,'command',{action:'continue'});
  assert.equal(state.status,'finished',state.error);
  assert.ok(state.trace.events.some(e=>e.kind==='operation'));
  let value=await remoteCommand(first,'command',{action:'inspect',expression:'x'});
  assert.deepEqual(value.inspection.shape,[3,4,4]);
  assert.equal(value.inspection.layers[0].values[0][0],0);
  console.log('Remote PyTorch traces and layered tensor inspection passed.');
  await remoteCommand(second,'command',{action:'start',code:'x = 99\n'});
  await remoteCommand(second,'command',{action:'continue'});
  value=await remoteCommand(first,'command',{action:'inspect',expression:'x.shape'});
  assert.ok(!value.error);
  console.log('Independent player sessions passed.');
  await remoteCommand(first,'command',{action:'start',code:'import torch\nx = torch.arange(120).reshape(5, 4, 6)\n'});
  await remoteCommand(first,'command',{action:'continue'});
  value=await remoteCommand(first,'command',{action:'inspect',expression:'x'});
  assert.deepEqual(value.inspection.shape,[5,4,6]);
  console.log('Edited source replaces previous tensor values and shape.');
  const formatted=await remoteCommand(first,'format',{code:'x=[1,2,3]\n',breakpoints:[]});
  assert.equal(formatted.code,'x = [1, 2, 3]\n');
  console.log('Remote Python formatting passed.');
}finally{
  await Promise.allSettled([remoteCommand(first,'close',{}),remoteCommand(second,'close',{})]);
}
