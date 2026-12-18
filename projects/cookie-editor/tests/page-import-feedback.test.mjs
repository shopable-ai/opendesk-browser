import assert from 'node:assert/strict';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {createCookiePageImportFeedback} from '../trusted/page-import-feedback.js';

test('page feedback uses the shared icon, concise message and dismissible five-second countdown',t=>{
  const {window}=new JSDOM('<!doctype html><html><body></body></html>');
  const {document}=window;
  t.after(()=>window.close());
  const timers=new Map();
  t.mock.method(window,'setTimeout',(callback,ms)=>{
    const timer=Symbol();timers.set(timer,{callback,ms});return timer;
  });
  t.mock.method(window,'clearTimeout',timer=>timers.delete(timer));
  const roots=[];
  const attachShadow=window.Element.prototype.attachShadow;
  window.Element.prototype.attachShadow=function(options){
    assert.equal(options.mode,'closed');
    const root=attachShadow.call(this,options);roots.push(root);return root;
  };
  const feedback=createCookiePageImportFeedback(document);
  feedback.show({outcome:'pending',verified:0,skipped:0});
  const [root]=roots;
  const message=()=>root.querySelector('.toast-text').textContent;
  assert.equal(root.host.shadowRoot,null);
  assert.equal(root.querySelector('.message').getAttribute('role'),'status');
  assert.match(message(),/侧栏/);
  const pendingTimer=[...timers.values()].find(timer=>timer.ms===5000).callback;
  feedback.show({outcome:'success',verified:1,skipped:1});
  pendingTimer();
  assert.equal(roots.length,1);
  assert.equal(root.host.isConnected,true);
  assert.equal(message(),'已核实写入 1 条，跳过已有 1 条。');
  assert.equal(root.querySelector('.toast').dataset.variant,'success');
  assert.equal(root.querySelector('.icon').textContent,'✓');
  assert.equal(root.querySelector('.countdown').textContent,'5s');
  assert.equal(root.querySelector('script'),null);
  const close=root.querySelector('button[aria-label="关闭提示"]');
  assert.ok(close);
  close.click();
  assert.equal(root.host.isConnected,false);
  assert.equal(timers.size,0);

  feedback.show({outcome:'failed',verified:2,skipped:0});
  const failure=roots[1];
  assert.equal(failure.querySelector('.toast').dataset.variant,'error');
  assert.equal(failure.querySelector('.toast-text').textContent,'操作失败');
  assert.equal(failure.querySelector('.icon').textContent,'!');
  [...timers.values()].find(timer=>timer.ms===5000).callback();
  assert.equal(failure.host.isConnected,false);
  assert.equal(timers.size,0);

  feedback.show({outcome:'unknown',verified:0,skipped:0});
  assert.equal(roots[2].querySelector('.toast').dataset.variant,'warning');
  assert.match(roots[2].querySelector('.toast-text').textContent,/结果未知.*Cookie Editor 核对/);
  feedback.clear();feedback.clear();
  assert.equal(roots[2].host.isConnected,false);
  assert.equal(timers.size,0);
});
