'use strict';

// Run from the project using Node 22+ and Chrome. Pass a staging directory
// and then the IDs to render. Each completed creature has its own metadata.
const { createServer } = require('node:http');
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');

const project = path.resolve(__dirname, '..', '..');
const [output, ...ids] = process.argv.slice(2);
const chrome = process.env.MONSTER_BAKE_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const directions = 64;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const allowed = /^\/(?:tools\/monster-action-(?:baker\.(?:html|js)|poses\.js)|src\/(?:vendor\/three\.min\.js|rendering\/monster-models\.js)|assets\/art\/monsters\/(?:movement\/manifest\.js|models\/monster-\d{2}\.js))$/;

async function retry(operation) {
  for (let attempt = 0; attempt < 200; attempt++) {
    try {
      const result = await operation();
      if (result) return result;
    } catch {}
    await sleep(100);
  }
  throw new Error('Chrome did not start');
}

async function main() {
  if (!output || !ids.length || ids.some(id => !/^(0[1-9]|[1-3][0-9]|40)$/.test(id))) {
    throw new Error('Usage: node tools/asset-build/build-monster-actions.cjs <output-directory> <01> [02 ...]');
  }
  const folder = path.resolve(output);
  await fs.mkdir(folder, { recursive: true });
  const runFolder = await fs.mkdtemp(path.join(folder, 'chrome-'));
  const allowedIds = new Set(ids);
  const server = createServer(async (request, response) => {
    const requestPath = new URL(request.url, 'http://127.0.0.1').pathname;
    const update = requestPath.match(/^\/bake-output\/(\d{2})\/(attack|knockback)\/([0-7])$/);
    try {
      if (request.method === 'POST' && update && allowedIds.has(update[1])) {
        const [, id, action, page] = update;
        const chunks = [];
        let count = 0;
        for await (const chunk of request) {
          count += chunk.length;
          if (count > 8_000_000) throw new Error('Atlas exceeds the output limit');
          chunks.push(chunk);
        }
        const address = Buffer.concat(chunks).toString('ascii');
        const prefix = 'data:image/png;base64,';
        if (!address.startsWith(prefix)) throw new Error('Atlas is not a PNG');
        const dest = path.join(folder, id, action);
        await fs.mkdir(dest, { recursive: true });
        const filename = path.join(dest, 'atlas-' + page + '.png');
        await fs.writeFile(filename + '.tmp', Buffer.from(address.slice(prefix.length), 'base64'));
        await fs.rename(filename + '.tmp', filename);
        response.writeHead(201).end();
      } else if (request.method === 'GET' && allowed.test(requestPath)) {
        const type = requestPath.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript';
        const body = await fs.readFile(path.join(project, requestPath.slice(1)));
        response.writeHead(200, { 'Content-Type': type }).end(body);
      } else {
        response.writeHead(404).end();
      }
    } catch (error) {
      response.writeHead(500).end(error.message);
    }
  });
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).on('error', reject));
  const url = 'http://127.0.0.1:' + server.address().port + '/tools/monster-action-baker.html';
  const browser = spawn(chrome, ['--headless', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--no-sandbox', '--disable-background-networking', '--no-first-run', '--remote-debugging-port=0',
    '--user-data-dir=' + runFolder, url], { windowsHide: true, stdio: 'ignore' });
  browser.on('error', error => console.error(error.message));
  let socket;
  try {
    const port = await retry(async () => (await fs.readFile(path.join(runFolder, 'DevToolsActivePort'), 'utf8')).split(/\r?\n/)[0]);
    const page = await retry(async () => {
      const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
      return tabs.find(tab => tab.url === url);
    });
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
    let serial = 0;
    const pending = new Map();
    socket.addEventListener('message', event => {
      const reply = JSON.parse(event.data);
      if (!pending.has(reply.id)) return;
      const [resolve, reject] = pending.get(reply.id);
      pending.delete(reply.id);
      if (reply.error) reject(new Error(reply.error.message));
      else resolve(reply.result);
    });
    socket.addEventListener('close', () => {
      for (const [, reject] of pending.values()) reject(new Error('Chrome disconnected'));
      pending.clear();
    });
    function evaluate(expression) {
      return new Promise((resolve, reject) => {
        pending.set(++serial, [resolve, reject]);
        socket.send(JSON.stringify({ id: serial, method: 'Runtime.evaluate',
          params: { expression, awaitPromise: true, returnByValue: true } }));
      }).then(reply => {
        if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description ?? reply.exceptionDetails.text);
        return reply.result.value;
      });
    }
    await retry(() => evaluate('typeof runMonsterBake === "function"'));
    for (const id of ids) {
      try {
        await fs.access(path.join(folder, id, 'metadata.json'));
        console.log(id + ' already rendered');
        continue;
      } catch {}
      const data = await evaluate('runMonsterBake(' + JSON.stringify(id) + ')');
      if (data?.id !== id || data.directionCount !== directions) throw new Error('Incorrect bake result for ' + id);
      await fs.writeFile(path.join(folder, id, 'metadata.json'), JSON.stringify(data, null, 2) + '\n');
      console.log(id + ' ' + data.attack + ' rendered');
    }
  } finally {
    socket?.close();
    browser.kill();
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
