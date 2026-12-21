// Run a local package's actual page entry with a tab-local test bridge and real WebM events.
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {prefix, startFixture} from './server.mjs';

const {id, version, pageModule} = JSON.parse(await readFile(process.argv[2], 'utf8'));
if (id !== 'video-auto-skip' || !pageModule.sourceUtf8) throw Error('Expected a local video-auto-skip package');
const directory = await mkdtemp(join(tmpdir(), 'web-player-'));
const pagePrefix = '/watch';
function renderPage(origin, episode) {
  const clip = ['one', 'two', 'three'][episode - 1];
  return `<!doctype html><meta charset="utf-8"><title>普通网页 · 真实视频 / 模拟桥</title>
    <video controls muted playsinline width="560" height="315" ${episode === 2 ? 'autoplay' : ''}
      src="${origin}${prefix}/media/${clip}.webm"></video>
    <a href="/watch/ep-${episode + 1}">下一集</a>
    <script>
      window.events = [];
      const video = document.querySelector('video');
      for (const type of ['play','seeked','ended']) video.addEventListener(type, e => {
        if (e.isTrusted) events.push([type, video.currentTime]);
      });
      window.OpenDeskAppPage = {
        onRequest(handler) { window.request = (operation, payload) => handler({operation, payload}); },
        storage: {
          async get({key}) { return JSON.parse(sessionStorage.getItem(key)) ?? {etag: '0'}; },
          async set({key, value, ifMatch}) {
            if ((await this.get({key})).etag !== ifMatch) return {state: 'conflict'};
            sessionStorage.setItem(key, JSON.stringify({value, etag: String(Number(ifMatch) + 1)}));
            return {saved: true};
          },
        },
      };
    </script>
    <script>${pageModule.sourceUtf8.replaceAll('</script', '<\\/script')}
      main().catch(error => window.fixtureError = error.message);
    </script>`;
}

let fixture;
try {
  fixture = await startFixture({directory, pagePrefix, durations: {one: 12, two: 14, three: 16}, renderPage});
  console.log(fixture.origin + pagePrefix + '/ep-1', version, pageModule.pageRules.matches);
  await Promise.race([once(process, 'SIGINT'), once(process, 'SIGTERM')]);
} finally {
  await fixture?.close();
  await rm(directory, {recursive: true, force: true});
}
