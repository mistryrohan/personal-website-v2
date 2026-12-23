// Local preview. Serves dist/, rebuilds when src/ changes, then refreshes the browser.
import { spawn } from 'node:child_process';
import { readFileSync, watch } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const port = 3000;
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

// Added to the page as it is served, so the files in dist/ stay identical to the live site.
const reloadScript =
  '<script>new EventSource("/dev-reload").onmessage = () => location.reload()</script>';
const openPages = new Set();

let building = false;
let changedDuringBuild = false;

function rebuild() {
  if (building) {
    changedDuringBuild = true;
    return;
  }
  building = true;
  const build = spawn('npm', ['run', 'build', '--silent'], { stdio: 'inherit' });
  build.on('exit', (exitCode) => {
    building = false;
    if (changedDuringBuild) {
      changedDuringBuild = false;
      rebuild();
      return;
    }
    if (exitCode !== 0) {
      console.log('Build failed. Still showing the last working version.');
      return;
    }
    console.log('Built. Preview at http://localhost:' + port);
    for (const page of openPages) page.write('data: reload\n\n');
  });
}

const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');

  if (pathname === '/dev-reload') {
    response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    response.flushHeaders();
    openPages.add(response);
    request.on('close', () => openPages.delete(response));
    return;
  }

  let file = pathname;
  if (file === '/') file = '/index.html';

  try {
    // Normalizing an absolute path removes any "..", which keeps requests inside dist/.
    let body = readFileSync(join('dist', normalize(decodeURIComponent(file))));
    if (file === '/index.html') body = body.toString().replace('</body>', reloadScript + '</body>');
    const contentType = contentTypes[extname(file).toLowerCase()] ?? 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-store' });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end('Not found');
  }
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error('Port ' + port + ' is already in use. Is another preview running?');
  } else {
    console.error(error);
  }
  process.exit(1);
});

// Only this computer can open the preview.
server.listen(port, 'localhost', () => {
  // Editors often write a file in several steps, so wait for a short pause before building.
  let pause;
  watch('src', { recursive: true }, () => {
    clearTimeout(pause);
    pause = setTimeout(rebuild, 150);
  });
  rebuild();
});
