import assert from 'node:assert/strict';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {nextWebEpisode} from '../src/page/web-next.js';

const href = 'https://video.example/watch/1';
const next = '<a href="2">下一集</a>';
function page(html) {
  const {document} = new JSDOM('<video></video>' + html, {url: href}).window;
  for (const link of document.querySelectorAll('a, button')) link.getClientRects = () => [{width: 32, height: 24}];
  return {href, media: document.querySelector('video'), context: {}};
}

test('returns the original anchor and resolved URL without activating or changing it', () => {
  for (const html of [next, '<a href="2">下一条视频</a>', '<a href="2" aria-label="Next video">▶</a>',
    '<a href="2" title="NEXT  episode" target="_self"></a>',
    '<span id="label">下一集</span><a href="2" aria-labelledby="label"></a>']) {
    const binding = page(html);
    const link = binding.media.ownerDocument.links[0];
    link.click = () => assert.fail('unexpected click');
    const before = link.outerHTML;
    const {target} = nextWebEpisode(binding);
    assert.equal(target?.link, link, html);
    assert.equal(target.href, 'https://video.example/watch/2');
    assert.equal(link.outerHTML, before);
  }
});

function reject(html, reason = 'next-not-confirmed') {
  assert.deepEqual(nextWebEpisode(page(html)), {reason}, html);
}

test('requires explicit video semantics and one unambiguous control', () => {
  for (const html of ['', '<button>下一集</button>', '<a rel="next" href="2">Next</a>',
    '<a href="2">下一页</a>', '<a href="2" aria-label="Next episode">广告</a>',
    '<a href="2">下一集预告</a>', next + next, next + '<a href="3">Next video</a>',
    next + '<button>Next episode</button>']) reject(html);
});

test('rejects unsafe destinations, ads, alternate actions and unavailable links', () => {
  for (const url of ['', '#part', href + '#part', '//other.example/2', 'http://video.example/2',
    'https://user:pass@video.example/2', 'javascript:void(0)', 'blob:' + href, '/ads/2', '/download/2']) {
    reject('<a href="' + url + '">下一集</a>');
  }
  for (const attr of ['download', 'target="_blank"', 'target="frame"', 'rel="sponsored"', 'role="button"',
    'onclick="return false"', 'hidden', 'aria-disabled="true"', 'style="pointer-events:none"']) {
    reject('<a href="2" ' + attr + '>下一集</a>');
  }
  for (const prefix of ['<base target="_blank">', '<base href="https://other.example/">', '<div inert>',
    '<div class="ad-slot">', '<div style="opacity:0">', '<div aria-hidden="true">']) reject(prefix + next);
  reject('<base href="/watch/2"><a href="#part">下一集</a>');
  const binding = page(next);
  binding.media.ownerDocument.links[0].getClientRects = () => [{width: 0, height: 0}];
  assert.deepEqual(nextWebEpisode(binding), {reason: 'next-not-confirmed'});
  binding.media.ownerDocument.links[0].getClientRects = () => [];
  assert.deepEqual(nextWebEpisode(binding), {reason: 'next-not-confirmed'});
});

test('yields to active site autoplay and checks the current state on every call', () => {
  reject(next + '<div data-od-native-next></div>', 'next-site-handling');
  const binding = page(next + '<button aria-label="自动连播" aria-pressed="true"></button>');
  assert.deepEqual(nextWebEpisode(binding), {reason: 'next-site-handling'});
  binding.media.ownerDocument.querySelector('button').setAttribute('aria-pressed', 'false');
  assert.ok(nextWebEpisode(binding).target);
});
