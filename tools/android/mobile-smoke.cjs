const { createServer } = require('node:http');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const project = path.resolve(__dirname, '..', '..');
const root = process.argv[2] ? path.resolve(process.argv[2]) : project;
const dir = path.join(project, 'build', 'android', 'test-results');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const types = { '.html':'text/html; charset=utf-8', '.js':'application/javascript', '.css':'text/css',
  '.json':'application/json', '.png':'image/png', '.webp':'image/webp', '.woff2':'font/woff2', '.jpg':'image/jpeg' };
const missing = new Set();
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const filename = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (!filename.startsWith(root + path.sep) || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) {
    missing.add(url.pathname);
    res.writeHead(404).end();
    return;
  }
  res.setHeader('Content-Type', types[path.extname(filename)] || 'application/octet-stream');
  fs.createReadStream(filename).pipe(res);
});
async function until(check, label) {
  const deadline = Date.now() + 70000;
  while (Date.now() < deadline) {
    const value = await check();
    if (value) return value;
    await delay(150);
  }
  throw new Error('Timed out: ' + label);
}
async function main() {
  await fsp.mkdir(path.join(dir, 'screenshots'), { recursive: true });
  await fsp.mkdir(path.join(dir, 'browser-profiles'), { recursive: true });
  const screenshots = await fsp.mkdtemp(path.join(dir, 'screenshots', 'run-'));
  const profile = await fsp.mkdtemp(path.join(dir, 'browser-profiles', 'browser-'));
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).on('error', reject));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = spawn(process.env.MOBILE_SMOKE_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless', '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run',
    '--disable-background-networking', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'
  ], { windowsHide: true, stdio: 'ignore' });
  let socket;
  try {
    const devtools = path.join(profile, 'DevToolsActivePort');
    const port = await until(() => fs.existsSync(devtools) && fs.readFileSync(devtools, 'utf8').split(/\r?\n/)[0], 'Chrome');
    const page = await until(async () => {
      const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
      return tabs.find(tab => tab.type === 'page' && tab.url === 'about:blank');
    }, 'game test tab');
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, {once:true});
      socket.addEventListener('error', reject, {once:true});
    });
    let serial = 0;
    const pending = new Map();
    const errors = [];
    socket.addEventListener('message', e => {
      const msg = JSON.parse(e.data);
      if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
      if (!pending.has(msg.id)) return;
      const {resolve, reject} = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    });
    function call(method, params = {}) {
      return new Promise((resolve, reject) => {
        pending.set(++serial, {resolve, reject});
        socket.send(JSON.stringify({ id:serial, method, params }));
      });
    }
    async function evalInPage(expression) {
      const result = await call('Runtime.evaluate', {expression, returnByValue:true});
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    }
    const touch = (type, touchPoints = []) => call('Input.dispatchTouchEvent', {type, touchPoints});
    const point = async selector => {
      const rect = await evalInPage('document.querySelector(' + JSON.stringify(selector) + ').getBoundingClientRect().toJSON()');
      assert(rect.width && rect.height, selector + ' must be visible');
      return { x: Math.round(rect.x + rect.width / 2), y: Math.round(rect.y + rect.height / 2), id: 1 };
    };
    const tap = async selector => { await touch('touchStart', [await point(selector)]); await touch('touchEnd'); };
    const size = (width, height) => call('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor:2, mobile:true});
    const layout = () => evalInPage('({w:innerWidth,h:innerHeight,coarse:matchMedia("(pointer: coarse)").matches,controls:[...document.querySelectorAll("#adventure-move, .adventure-actions button, .combat-actions button")].filter(x=>!x.hidden).map(x=>[x.id,x.getBoundingClientRect().toJSON()])})');
    function checkLayout(view) {
      assert(view.coarse, 'device must emulate touch');
      for (const [id, rect] of view.controls) {
        assert(rect.left >= 0 && rect.top >= 0 && rect.right <= view.w && rect.bottom <= view.h, id + ' must fit');
        assert(rect.width >= 48 && rect.height >= 44, id + ' target too small');
      }
    }
    const waitForRender = () => until(() => evalInPage('window.__OCTO?.renderer?.info?.render?.frame > 1'), 'WebGL world');
    const screenshot = async name => {
      const png = await call('Page.captureScreenshot', {format:'png'});
      await fsp.writeFile(path.join(screenshots, name), Buffer.from(png.data, 'base64'));
    };
    await call('Runtime.enable');
    await call('Emulation.setTouchEmulationEnabled', {enabled:true, maxTouchPoints:5});
    await size(844, 390);
    await call('Page.navigate', {url:base + '/index.html'});
    await waitForRender();
    checkLayout(await layout());
    await tap('#adventure-map-button');
    await until(() => evalInPage('!document.querySelector("#adventure-map").hidden'), 'open map');
    await tap('#adventure-map-button');
    await until(() => evalInPage('document.querySelector("#adventure-map").hidden'), 'close map');
    await tap('#combat-open-inventory');
    await until(() => evalInPage('document.querySelector("#adventure-inventory").open'), 'open bag');
    await tap('#adventure-inventory form button');
    await until(() => evalInPage('!document.querySelector("#adventure-inventory").open'), 'close bag');
    const coordinates = () => evalInPage('[__OCTO.hero.x,__OCTO.hero.y]');
    const start = await coordinates();
    const stick = await point('#adventure-move');
    await touch('touchStart', [stick]);
    await touch('touchMove', [{ ...stick, x:stick.x + 34 }]);
    await until(async () => {
      const [x, z] = await coordinates();
      return Math.hypot(x - start[0], z - start[1]) > 0.22;
    }, 'joystick moves the hero');
    await touch('touchEnd');
    await until(() => evalInPage('Math.hypot(__OCTO.hero.vx,__OCTO.hero.vy) < 0.025'), 'joystick release');
    await screenshot('mobile-landscape.png');
    await size(320, 650);
    await until(() => evalInPage('innerWidth === 320'), 'portrait resize');
    checkLayout(await layout());
    await screenshot('mobile-portrait.png');
    console.log('PASS surface WebGL, landscape and 320px portrait, map, bag, joystick and release');
    await size(740, 350);
    await call('Page.navigate', {url:base + '/index.html?floor=2&practice=1'});
    await until(() => evalInPage('window.__OCTO?.inspectCombat?.().tick > 1'), 'dungeon combat');
    checkLayout(await layout());
    const anchor = await evalInPage('__OCTO.adventureMap.layout.encounterAnchors.find(x => x.roster.length && !__OCTO.adventureMap.isBlocked(x.x, x.z))');
    assert(anchor, 'floor encounter is present');
    await evalInPage('__OCTO.transitionTo(' + anchor.x + ',' + anchor.z + ')');
    await until(() => evalInPage('__OCTO.inspectCombat().enemies.length > 0'), 'spawn packed monster models');
    const skill = {...await point('#combat-basic'), id:2};
    const left = {...await point('#adventure-move'), id:1};
    await touch('touchStart', [left]);
    await touch('touchStart', [left, skill]);
    await touch('touchEnd');
    await until(() => evalInPage('__OCTO.inspectCombat().action === "basic"'), 'second-finger skill');
    await screenshot('mobile-dungeon.png');
    console.log('PASS dungeon, monster models, expanded skill grid and two-finger combat');
    await call('Emulation.setTouchEmulationEnabled', {enabled:false});
    await call('Emulation.clearDeviceMetricsOverride');
    await call('Page.navigate', {url:base + '/index.html'});
    await waitForRender();
    assert.equal(await evalInPage('getComputedStyle(document.querySelector("#adventure-move")).display'), 'none');
    assert.equal(await evalInPage('getComputedStyle(document.querySelector(".adventure-dock")).display'), 'grid');
    console.log('PASS desktop controls and layout');
    if (missing.size) console.log('Missing requests:', [...missing]);
    assert.deepEqual(errors, []);
  } finally {
    socket?.close();
    browser.kill();
    server.closeAllConnections();
    server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });



