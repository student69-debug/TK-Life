import { validShot } from './shot-result.mjs';
import { createServer } from 'node:http';
import { readFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve, extname } from 'node:path';
import { tmpdir } from 'node:os';

const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  try {
    let path = new URL(req.url, 'http://localhost').pathname;
    if (path.endsWith('/')) path += 'index.html';
    path = path.replace(/^\/Student-Affairs---Thk\//, '/student-affairs-web/'); // the live folder name of Student Life
    if (!/^\/(THK-Student|THK-Academic|student-affairs-web|THK-Repair|TK-ONE_SERVICE|TK-HR)\/(index\.html|hub-menu\.json|tools\/(frame|shot)\.html|(?:js|css|img)\/[\w.-]+)$/.test(path)) throw Error();
    const type = types[extname(path)];
    if (!type) throw Error();
    const data = await readFile('..' + path);
    res.setHeader('Content-Type', type + '; charset=utf-8');
    res.setHeader('Content-Security-Policy', "default-src 'self' 'unsafe-inline' data: blob:");
    res.end(data);
  } catch { res.writeHead(404).end(); }
});
await mkdir('tools/shots', { recursive: true });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
try {
  for (const [name, query] of Object.entries({ signin: 'signin', staff: 'staff', student: 'student',
    slfail: 'student&slfail=1', cntfail: 'staff&cntfail=1&nosearch=1' })) {
    for (const width of [375, 768, 1280]) {
      const profile = await mkdtemp(resolve(tmpdir(), 'hub-shot-'));
      try {
        const url = `http://127.0.0.1:${server.address().port}/THK-Student/tools/frame.html?as=${query}&w=${width}`;
        const args = ['--headless=new', '--disable-gpu', '--disable-background-networking',
          '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--no-first-run', '--hide-scrollbars',
          '--user-data-dir=' + profile, '--window-size=1300,1400', '--virtual-time-budget=8000',
        ];
        const run = (...flags) => promisify(execFile)(chrome, [...args, ...flags, url], { timeout: 60000, windowsHide: true });
        const { stdout } = await run('--dump-dom');
        await run('--screenshot=' + resolve('tools/shots', name + '-' + width + '.png'));
        const line = stdout.match(/<pre id="out">([^<]+)/)?.[1] || '';
        console.log(name, width, line || 'missing result');
        if (!validShot(line, width)) process.exitCode = 1;
      } catch (e) { console.error(name, width, (e.stderr || e.message).slice(-300)); process.exitCode = 1; }
      finally { await rm(profile, { recursive: true, force: true, maxRetries: 4 }); }
    }
  }
} finally { server.close(); }
