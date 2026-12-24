// Measures the built site on a simulated phone. Run "npm run build" first, then "npm run perf".
// It drives the installed Chrome directly, so it needs no extra packages.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const folder = process.argv[2] ?? 'dist';
const chromePath =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const phone = { width: 390, height: 844, deviceScaleFactor: 3, mobile: true };
const cpuSlowdown = 4;

// Download speed in kilobits per second, delay in milliseconds.
const networks = [
  { name: 'Slow 4G', kilobits: 1600, delay: 150, runs: 3 },
  { name: '3G', kilobits: 500, delay: 400, runs: 1 },
];

// The test fails above these limits. Lower them as the site gets faster.
const limits = {
  'Slow 4G text visible (ms)': 900,
  'Slow 4G fully loaded (ms)': 2600,
  'Download size (KB)': 380,
  'Scroll drawing work (ms)': 550,
  'Corner drag drawing work (ms)': 750,
};

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};
const compressedTypes = ['.html', '.css', '.js', '.svg'];

function startServer() {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url, 'http://localhost');
    let file = pathname;
    if (file === '/') file = '/index.html';
    const extension = extname(file);
    try {
      let body = readFileSync(join(folder, normalize(file)));
      const headers = {
        'Content-Type': contentTypes[extension] ?? 'application/octet-stream',
        'Cache-Control': 'max-age=600',
      };
      // GitHub Pages compresses text too, so the sizes match the live site.
      if (compressedTypes.includes(extension)) {
        body = gzipSync(body);
        headers['Content-Encoding'] = 'gzip';
      }
      headers['Content-Length'] = body.length;
      response.writeHead(200, headers);
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end();
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function startChrome(profileFolder) {
  const chrome = spawn(
    chromePath,
    [
      '--headless',
      '--remote-debugging-port=0',
      '--user-data-dir=' + profileFolder,
      '--no-first-run',
      '--hide-scrollbars',
      // Drawing on the processor makes the timings repeatable from one computer to the next.
      '--disable-gpu',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  const portFile = join(profileFolder, 'DevToolsActivePort');
  for (let attempt = 0; attempt < 100; attempt++) {
    if (existsSync(portFile)) {
      const port = readFileSync(portFile, 'utf8').split('\n')[0];
      if (port) return { chrome, port };
    }
    await wait(100);
  }
  chrome.kill();
  throw new Error('Chrome did not start. Set CHROME_PATH to its location.');
}

// Sends commands to one browser tab and collects the events it reports.
async function openTab(port) {
  const reply = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
  const target = await reply.json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener('open', resolve));
  const waiting = new Map();
  const listeners = new Map();
  let nextId = 1;
  socket.addEventListener('message', (message) => {
    const data = JSON.parse(message.data);
    if (data.id) {
      const { resolve, reject } = waiting.get(data.id);
      waiting.delete(data.id);
      if (data.error) reject(new Error(data.error.message));
      else resolve(data.result);
      return;
    }
    listeners.get(data.method)?.(data.params);
  });
  return {
    send(method, params = {}) {
      const id = nextId++;
      return new Promise((resolve, reject) => {
        waiting.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      });
    },
    on(event, listener) {
      listeners.set(event, listener);
    },
    async evaluate(expression) {
      const { result } = await this.send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      return result.value;
    },
    async close() {
      await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`);
      socket.close();
    },
  };
}

async function openPhone(port) {
  const tab = await openTab(port);
  await tab.send('Page.enable');
  await tab.send('Network.enable');
  await tab.send('Network.clearBrowserCache');
  await tab.send('Emulation.setDeviceMetricsOverride', phone);
  await tab.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await tab.send('Emulation.setCPUThrottlingRate', { rate: cpuSlowdown });
  return tab;
}

async function load(tab, url) {
  const loaded = new Promise((resolve) => tab.on('Page.loadEventFired', resolve));
  await tab.send('Page.navigate', { url });
  await loaded;
}

async function measureLoad(port, url, network) {
  const tab = await openPhone(port);
  await tab.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: network.delay,
    downloadThroughput: (network.kilobits * 1000) / 8,
    uploadThroughput: (network.kilobits * 1000) / 8,
  });
  await tab.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      window.perf = { largest: 0, shift: 0, font: 0 };
      // Text shows once its heading exists and the handwriting font has loaded.
      function checkFont() {
        const fontReady = [...document.fonts].some((font) => font.status === 'loaded');
        if (fontReady && document.querySelector('h1')) window.perf.font = performance.now();
        else requestAnimationFrame(checkFont);
      }
      requestAnimationFrame(checkFont);
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.perf.largest = entry.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.perf.shift += entry.value;
      }).observe({ type: 'layout-shift', buffered: true });`,
  });
  const files = new Map();
  let bytes = 0;
  tab.on('Network.responseReceived', (event) => files.set(event.requestId, event.response.url));
  const sizes = [];
  tab.on('Network.loadingFinished', (event) => {
    // Files embedded in the page were already counted with it.
    if (files.get(event.requestId).startsWith('data:')) return;
    bytes += event.encodedDataLength;
    sizes.push({
      file: new URL(files.get(event.requestId)).pathname,
      kilobytes: Math.round(event.encodedDataLength / 1024),
    });
  });
  await load(tab, url);
  await wait(400);
  const times = await tab.evaluate(`({
    text: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0,
    font: window.perf.font,
    largest: window.perf.largest,
    shift: window.perf.shift,
    loaded: performance.getEntriesByType('navigation')[0].loadEventStart,
  })`);
  await tab.close();
  return { ...times, kilobytes: bytes / 1024, sizes };
}

// Adds up the time Chrome spends painting and filling in pixels while "action" runs.
async function measureDrawing(tab, action) {
  const events = [];
  tab.on('Tracing.dataCollected', ({ value }) => events.push(...value));
  const finished = new Promise((resolve) => tab.on('Tracing.tracingComplete', resolve));
  await tab.send('Tracing.start', {
    transferMode: 'ReportEvents',
    traceConfig: { includedCategories: ['devtools.timeline', 'viz', 'cc'] },
  });
  await action();
  await tab.send('Tracing.end');
  await finished;
  const drawing = ['Paint', 'Layerize', 'RasterTask', 'DirectRenderer::DrawFrame'];
  const totals = {};
  for (const event of events) {
    if (event.ph !== 'X') continue;
    if (drawing.includes(event.name)) {
      totals[event.name] = (totals[event.name] ?? 0) + event.dur / 1000;
    }
  }
  return totals;
}

function sum(totals) {
  let total = 0;
  for (const milliseconds of Object.values(totals)) total += milliseconds;
  return total;
}

async function measureScroll(port, url) {
  const tab = await openPhone(port);
  await load(tab, url);
  await wait(500);
  const height = await tab.evaluate('document.documentElement.scrollHeight - innerHeight');
  const totals = await measureDrawing(tab, async () => {
    await tab.send('Input.synthesizeScrollGesture', {
      x: 195,
      y: 700,
      yDistance: -height,
      speed: 2500,
      gestureSourceType: 'touch',
    });
    await wait(300);
  });
  await tab.close();
  return totals;
}

async function measureCorner(port, url) {
  const tab = await openPhone(port);
  await load(tab, url);
  await tab.evaluate(`document.documentElement.scrollTop = 1e6`);
  await wait(600);
  const corner = await tab.evaluate(`(() => {
    const box = document.querySelector('.corner').getBoundingClientRect();
    return { x: box.right - 14, y: box.bottom - 14 };
  })()`);
  const totals = await measureDrawing(tab, async () => {
    const pointer = { button: 'left', buttons: 1, clickCount: 1 };
    await tab.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...corner, ...pointer });
    for (let step = 1; step <= 30; step++) {
      await tab.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: corner.x - step * 6,
        y: corner.y - step * 6,
        ...pointer,
      });
      await wait(16);
    }
    await tab.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: corner.x - 180,
      y: corner.y - 180,
      ...pointer,
    });
    await wait(700);
  });
  await tab.close();
  return totals;
}

function median(numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

const server = await startServer();
const url = 'http://127.0.0.1:' + server.address().port + '/';
const profileFolder = mkdtempSync(join(tmpdir(), 'portfolio-perf-'));
const { chrome, port } = await startChrome(profileFolder);
const results = {};
let largestFiles = [];

try {
  for (const network of networks) {
    const runs = [];
    for (let run = 0; run < network.runs; run++) runs.push(await measureLoad(port, url, network));
    results[network.name + ' text visible (ms)'] = median(
      runs.map((run) => Math.max(run.text, run.font)),
    );
    results[network.name + ' largest item shown (ms)'] = median(runs.map((run) => run.largest));
    results[network.name + ' fully loaded (ms)'] = median(runs.map((run) => run.loaded));
    results['Layout shift'] = runs[0].shift;
    results['Download size (KB)'] = runs[0].kilobytes;
    largestFiles = runs[0].sizes.sort((a, b) => b.kilobytes - a.kilobytes).slice(0, 6);
  }
  const scrolls = [];
  const corners = [];
  for (let run = 0; run < 3; run++) {
    scrolls.push(await measureScroll(port, url));
    corners.push(await measureCorner(port, url));
  }
  results['Scroll drawing work (ms)'] = median(scrolls.map(sum));
  results['Corner drag drawing work (ms)'] = median(corners.map(sum));
} finally {
  const closed = new Promise((resolve) => chrome.on('exit', resolve));
  chrome.kill();
  await closed;
  server.close();
  rmSync(profileFolder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

console.log('Simulated phone, processor slowed ' + cpuSlowdown + 'x, folder: ' + folder + '\n');
let failed = false;
for (const [name, value] of Object.entries(results)) {
  const limit = limits[name];
  let verdict = '';
  if (limit !== undefined) {
    verdict = 'ok, limit ' + limit;
    if (value > limit) {
      verdict = 'TOO HIGH, limit ' + limit;
      failed = true;
    }
  }
  let shown = Math.round(value).toString();
  if (name === 'Layout shift') shown = value.toFixed(3);
  console.log(name.padEnd(34) + shown.padStart(7) + '   ' + verdict);
}
console.log('\nLargest downloads:');
for (const { file, kilobytes } of largestFiles) {
  console.log((kilobytes + ' KB').padStart(8) + '  ' + file);
}
if (failed) process.exitCode = 1;
