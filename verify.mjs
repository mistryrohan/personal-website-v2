import { join, relative, sep } from 'node:path';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';

const read = (file) => readFileSync(file, 'utf8');
import { readContent } from './scripts/content.mjs';
const data = readContent();
const hosted = read('dist/index.html');
const offline = read('exports/Rohan-Mistry-V42.html');
const resume = readFileSync('dist/Rohan-Mistry-Resume.pdf');

for (const document of [hosted, offline]) {
  const body = document.split('<body>')[1].split('<script')[0];
  const header = body.split('</header>')[0];
  assert.doesNotMatch(header, /href="#(?:projects|contact)"/);
  assert.equal(header.match(/download="Rohan-Mistry-Resume.pdf"/g)?.length, 1);
  const sheets = body.split('<article').slice(1);
  assert.equal(
    sheets.length,
    Math.ceil(data.jobs.length / data.jobsPerSheet) + 2 + Number(data.projects.length > 0),
  );
  const educationIndex = data.jobs.length ? sheets.length - 2 : 0;
  assert.ok(sheets[educationIndex].includes('id="education"'));
  if (data.projects.length) {
    const projectsIndex = data.jobs.length ? educationIndex - 1 : 1;
    assert.ok(sheets[projectsIndex].includes('id="projects"'));
  }
  assert.ok(sheets.at(-1).includes('id="contact"'));
  // "Back to top" belongs on the last sheet only.
  for (const [index, sheet] of sheets.entries())
    assert.equal(sheet.split('href="#top"').length - 1, Number(index === sheets.length - 1));
  for (const [index, sheet] of sheets.entries()) {
    assert.ok(sheet.includes('aria-label="Page ' + (index + 1) + ' of ' + sheets.length + '"'));
    assert.equal(sheet.split('data-side="left"').length - 1, 1);
    assert.equal(sheet.split('data-side="right"').length - 1, index === 0 ? 0 : 1);
  }
  for (const [, id] of body.matchAll(/href="#([^"]+)"/g))
    assert.ok(body.includes('id="' + id + '"'), id);
  const items = [...data.projects, ...data.interests];
  assert.equal(body.split('<figure').length - 1, items.length);
  assert.equal(
    body.split('aria-haspopup="dialog"').length - 1,
    1 + Number(Boolean(data.projects[0]?.image)) + Number(Boolean(data.interests[0]?.image)),
  );
  assert.equal(body.split('<dialog').length - 1, 1);
  assert.equal(
    body.split('<li>').length - 1,
    [...data.jobs, data.education, ...data.certifications].flatMap((job) => job.points ?? [])
      .length,
  );
  assert.ok(body.includes('aria-label="Copy email address"'));
  for (const note of [data.labels.contactNote, data.labels.styleNote])
    assert.ok(body.includes('class="contact-note" aria-hidden="true">' + note), note);
  assert.ok(!body.includes('[YEAR]'));
}
assert.ok(offline.includes('data:application/pdf;base64,' + resume.toString('base64')));
for (const document of [hosted, offline])
  assert.ok(
    document.includes('data:font/woff2;base64,'),
    'The handwriting belongs inside the page',
  );
assert.ok(!hosted.includes('data:application/pdf'));
assert.ok(hosted.includes('href="Rohan-Mistry-Resume.pdf"'));
assert.ok(!/(Arial|Georgia|Tinos|sans-serif)/i.test(read('dist/portfolio.css')));
const ownResume = 'src/assets/resume/Rohan-Mistry-Resume.pdf';
if (existsSync(ownResume)) assert.deepEqual(resume, readFileSync(ownResume));
else assert.match(resume.toString('latin1'), /RohanHandV9/);
console.log('Hosted and standalone portfolio, résumé PDF, content, navigation and staples passed.');

// The fold line must bisect the distance from the paper tip to the pointer.
const result = await build({
  entryPoints: ['src/paper/fold.ts'],
  bundle: true,
  format: 'esm',
  write: false,
});
const { geometry } = await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64')
);
for (let d = 46; d <= 246; d++) {
  const cap = Math.min(d * 0.15, (246 - d) * 0.55, (d - 46) * 0.55);
  for (const k of [-1, -0.5, 0, 0.5, 1]) {
    const { x, y, dx, dy } = geometry(d, k * cap);
    assert(Math.max(x, y, dx, dy) < 280);
    assert(Math.abs(Math.hypot(x - dx, dy) - x) < 1e-6);
    assert(Math.abs(Math.hypot(y - dy, dx) - y) < 1e-6);
  }
}
console.log('Checked 1,005 paper fold positions.');

assert.doesNotMatch(offline, /data-ga-id=/);
assert.equal(hosted.includes('data-ga-id='), Boolean(process.env.GA4_MEASUREMENT_ID?.trim()));
assert.doesNotMatch(hosted + offline, /class="stapler"/);
assert.equal(hosted.includes('id="experience"'), data.jobs.length > 0);
assert.equal(hosted.includes('class="project-picker"'), data.projects.length > 6);
assert.equal(hosted.includes('id="projects"'), data.projects.length > 0);
const published = new Set([
  'index.html',
  'portfolio.js',
  'portfolio.css',
  'Rohan-Mistry-Resume.pdf',
]);
for (const icon of ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png']) {
  published.add(icon);
  assert.ok(hosted.includes('href="' + icon + '"'));
  assert.deepEqual(readFileSync('dist/' + icon), readFileSync('src/assets/icons/' + icon));
}
assert.ok(offline.includes('rel="icon" href="data:image/svg+xml'));
published.add('CNAME').add('resume.pdf');
assert.equal(read('dist/CNAME').trim(), 'rohanmistry.tech');
assert.deepEqual(readFileSync('dist/resume.pdf'), readFileSync('dist/Rohan-Mistry-Resume.pdf'));
published.add('images/' + data.profile.portrait);
for (const item of [...data.projects, ...data.interests]) {
  if (item.image) published.add('images/' + item.image);
}
const decorations = [data.education, ...data.certifications].flatMap(
  (item) => item.decoration ?? [],
);
for (const doc of [hosted, offline]) {
  assert.deepEqual(
    Array.from(doc.matchAll(/data-finish="([^"]+)"/g), (match) => match[1]),
    decorations.map((mark) => mark.finish),
  );
  assert.doesNotMatch(doc, /finish-picker/);
}
for (const mark of decorations) {
  const path = 'images/' + mark.image;
  published.add(path);
  assert.ok(hosted.includes(path));
  const source = readFileSync('src/assets/' + path);
  assert.deepEqual(readFileSync('dist/' + path), source);
  assert.ok(offline.includes(source.toString('base64')));
}
const stylesheet = read('dist/portfolio.css');
for (const [, path] of stylesheet.matchAll(/url\(['"]([^'"]+)['"]\)/g)) {
  published.add(path);
  const bytes = readFileSync('src/assets/' + path);
  assert.deepEqual(readFileSync('dist/' + path), bytes, path);
  assert.ok(offline.includes(bytes.toString('base64')), 'Missing embedded ' + path);
}
for (const item of ['eraser', 'pencil']) {
  assert.equal(hosted.split('class="' + item + '"').length - 1, 1);
  assert.ok(stylesheet.includes('desk/' + item + '.webp'));
}
assert.equal(hosted.split('class="light-switch"').length - 1, 1);
assert.ok(stylesheet.includes('desk/switch.webp'));
assert.doesNotMatch(hosted, /lift-label|return-label/);
assert.ok(hosted.includes('id="dedication"'));
assert.ok(hosted.includes('id="contact"'));
console.log('Desk assets match the source in both builds.');

const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative('dist', join(entry.parentPath, entry.name)).split(sep).join('/'));
assert.deepEqual(files.sort(), [...published].sort(), 'Only current files belong in dist');
console.log('Public file list verified.');
