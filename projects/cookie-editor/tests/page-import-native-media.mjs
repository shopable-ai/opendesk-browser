import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {promisify} from 'node:util';

const exec = promisify(execFile);
const listWindows = `
import CoreGraphics
import Foundation
let args = CommandLine.arguments.dropFirst()
let windows = CGWindowListCopyWindowInfo(.optionAll, kCGNullWindowID) as? [[String: Any]] ?? []
let matches = args.dropFirst().map { label in
    windows.filter { window in
        String(window[kCGWindowOwnerPID as String] as? Int ?? -1) == args.first &&
        window[kCGWindowLayer as String] as? Int == 0 &&
        (window[kCGWindowName as String] as? String)?.contains(label) == true
    }.compactMap { $0[kCGWindowNumber as String] as? Int }
}
FileHandle.standardOutput.write(try JSONEncoder().encode(matches))
`;

export async function capturePanel({client, session, directory, name}) {
  if (!directory) return null;
  const file = path.join(directory, name + '.png');
  const {data} = await client.send('Page.captureScreenshot', {format: 'png', fromSurface: true}, session);
  await writeFile(file, Buffer.from(data, 'base64'));
  return file;
}

export async function recordWindows({pid, labels, directory, run}) {
  if (!directory) return run(() => {});
  const frames = await mkdtemp(path.join(directory, 'window-frames-'));
  let ids;
  try {
    const lookup = path.join(frames, 'list-windows.swift');
    await writeFile(lookup, listWindows);
    const {stdout} = await exec('/usr/bin/swift', [lookup, String(pid), ...labels]);
    const rows = JSON.parse(stdout);
    assert(rows.every(matches => matches.length === 1), 'Each synthetic test window must map to one capture window owned by CFT: ' + rows.map(matches => matches.length));
    ids = rows.flat();
    assert.notEqual(ids[0], ids[1]);
  } catch (error) {
    await rm(frames, {recursive: true, force: true});
    throw Error(error.stderr || error.message);
  }
  const started = performance.now();
  const samples = [], markers = [];
  let stopped = false;
  const sample = async () => {
    while (!stopped) {
      const at = performance.now() - started;
      const files = ids.map((_, i) => path.join(frames, (i + 1) + '-' + samples.length + '.png'));
      await Promise.all(ids.map((id, i) => exec('/usr/sbin/screencapture', ['-x', '-o', '-l' + id, files[i]])));
      samples.push({at, files});
      await delay(Math.max(0, 300 - (performance.now() - started - at)));
    }
  };
  let sampleError;
  const recording = sample().catch(error => { sampleError = error; });
  let result, testError;
  try {
    const mark = label => markers.push({label, seconds: Number(((performance.now() - started) / 1000).toFixed(3))});
    await delay(450);
    result = await run(mark);
  } catch (error) {
    testError = error;
  } finally {
    await delay(650);
    stopped = true;
    await recording;
  }
  try {
    if (sampleError) throw sampleError;
    assert(samples.length >= 3, 'Continuous capture must contain multiple native-window frames');
    const lists = ids.map((_, i) => path.join(frames, 'concat-' + i + '.txt'));
    for (const [i, list] of lists.entries()) {
      const contents = samples.flatMap((row, index) => {
        const duration = ((samples[index + 1]?.at ?? row.at + 300) - row.at) / 1000;
        return ["file '" + path.basename(row.files[i]) + "'", 'duration ' + duration.toFixed(3)];
      }).concat("file '" + path.basename(samples.at(-1).files[i]) + "'", '').join(String.fromCharCode(10));
      await writeFile(list, contents);
    }
    const name = 'P0-09-dual-window-focus' + (testError ? '-failure' : '');
    const file = path.join(directory, name + '.mp4');
    await exec('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '1', '-i', lists[0],
      '-f', 'concat', '-safe', '1', '-i', lists[1], '-filter_complex',
      '[0:v]scale=760:-2,pad=760:960:0:0,setsar=1[a];[1:v]scale=760:-2,pad=760:960:0:0,setsar=1[b];[a][b]hstack,fps=12',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file]);
    await writeFile(path.join(directory, name + '-timeline.json'), JSON.stringify({
      file, labels, capture: 'native CFT windows only, sampled every 300 ms', frames: samples.length, markers
    }, null, 2) + String.fromCharCode(10));
  } finally {
    await rm(frames, {recursive: true, force: true});
    if (testError) throw testError;
  }
  return result;
}
