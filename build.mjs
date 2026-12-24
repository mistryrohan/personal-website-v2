import { build } from 'esbuild';
import {
  mkdtempSync,
  renameSync,
  rmSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
  existsSync,
  unlinkSync,
} from 'node:fs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { writeResume } from './scripts/resume.mjs';

import { readContent } from './scripts/content.mjs';
const content = readContent();
const analyticsId = process.env.GA4_MEASUREMENT_ID?.trim();
if (analyticsId && !/^G-[A-Z0-9]+$/.test(analyticsId))
  throw new Error('Expected GA4_MEASUREMENT_ID in G-XXXXXXXXXX format');
const { profile } = content;
const licenses = readFileSync('src/assets/licenses.txt', 'utf8');
const resume = 'Rohan-Mistry-Resume.pdf';
// Your own PDF wins. Without it the build falls back to a handwritten one made from content.json.
const ownResume = 'src/assets/resume/' + resume;
function illustratedItems(data) {
  const marks = [data.education, ...data.certifications]
    .map((item) => item.decoration)
    .filter(Boolean);
  return [...data.projects, ...data.interests, ...marks];
}
const images = [
  profile.portrait,
  ...illustratedItems(content)
    .map((item) => item.image)
    .filter(Boolean),
];
const config = {
  bundle: true,
  write: false,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
};
const types = {
  svg: 'image/svg+xml',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  avif: 'image/avif',
  woff2: 'font/woff2',
  pdf: 'application/pdf',
};
function dataUrl(file) {
  const mime = types[file.split('.').pop().toLowerCase()];
  if (!mime) throw new Error('Unsupported asset ' + file);
  return 'data:' + mime + ';base64,' + readFileSync(file).toString('base64');
}
function copyAsset(path) {
  copyFileSync('src/assets/' + path, output + '/' + path);
}
const iconFiles = ['favicon.ico', 'favicon.svg', 'apple-touch-icon.png'];
function escape(text) {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}
function template({ html, style, script, icons, gaId }) {
  return `<!doctype html>
<html lang="en-CA" data-theme="light"${gaId ? ' data-ga-id="' + gaId + '"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(profile.siteTitle)}</title>
<meta name="description" content="${escape(profile.description)}">
${icons}
<script>try{if(localStorage.getItem("paper-theme")==="dark") document.documentElement.dataset.theme="dark"}catch{}</script>
${style}
</head>
<body><div id="site">${html}</div>${script}<!-- ${licenses} --></body></html>`;
}

// Both outputs use the same components. Only the offline export embeds the photos.
async function compile(offline) {
  const data = structuredClone(content);
  if (offline) {
    const photo = (name) => dataUrl('src/assets/images/' + name);
    data.profile.portrait = photo(data.profile.portrait);
    for (const item of illustratedItems(data)) if (item.image) item.image = photo(item.image);
  }
  const plugins = [
    {
      name: 'content',
      setup(builder) {
        builder.onLoad({ filter: /content\.json$/ }, () => ({
          contents: JSON.stringify(data),
          loader: 'json',
        }));
      },
    },
  ];
  const server = await build({
    ...config,
    plugins,
    entryPoints: ['src/Portfolio.tsx'],
    platform: 'node',
    format: 'esm',
    packages: 'external',
  });
  const client = await build({
    ...config,
    plugins,
    entryPoints: ['src/client.tsx'],
    minify: true,
    legalComments: 'inline',
  });
  const temp = offline ? './.offline.mjs' : './.hosted.mjs';
  writeFileSync(temp, server.outputFiles[0].contents);
  try {
    const { Portfolio } = await import(temp);
    const resumeUrl = offline ? dataUrl(output + '/' + resume) : resume;
    return {
      html: renderToString(createElement(Portfolio, { resumeUrl })),
      js: client.outputFiles[0].text,
    };
  } finally {
    unlinkSync(temp);
  }
}

// Start clean so a removed photo or an old prototype can never ride along.
const output = mkdtempSync('.dist-');
try {
  for (const dir of ['desk', 'images']) mkdirSync(output + '/' + dir);
  mkdirSync('exports', { recursive: true });
  for (const image of new Set(images)) copyAsset('images/' + image);
  const css = ['base', 'paper', 'stationery', 'profile', 'marks', 'gallery', 'print']
    .map((name) => readFileSync('src/styles/' + name + '.css', 'utf8'))
    .join('\n');
  const assetUrl = /url\(['"]([^'"]+)['"]\)/g;
  const embedAsset = (_, path) => 'url("' + dataUrl('src/assets/' + path) + '")';
  for (const [, path] of css.matchAll(assetUrl)) copyAsset(path);
  const embedded = css.replace(assetUrl, embedAsset);
  // On a slow connection a separate font file shares the line with every image. Text needs it first.
  const font = readFileSync('src/styles/font.css', 'utf8').replace(assetUrl, embedAsset);
  if (existsSync(ownResume)) {
    if (readFileSync(ownResume).subarray(0, 5).toString() !== '%PDF-')
      throw new Error(ownResume + ' is not a PDF');
    copyFileSync(ownResume, output + '/' + resume);
  } else await writeResume(content, output + '/' + resume);
  // GitHub Pages reads the domain from this file. Every deploy must include it.
  copyFileSync('src/assets/CNAME', output + '/CNAME');
  // The previous site served /resume.pdf, so old links keep working.
  copyFileSync(output + '/' + resume, output + '/resume.pdf');
  for (const icon of iconFiles) copyFileSync('src/assets/icons/' + icon, output + '/' + icon);
  const hosted = await compile(false);
  writeFileSync(output + '/portfolio.css', css);
  writeFileSync(output + '/portfolio.js', hosted.js);
  writeFileSync(
    output + '/index.html',
    template({
      html: hosted.html,
      gaId: analyticsId,
      icons:
        '<link rel="icon" href="favicon.ico" sizes="32x32">\n' +
        '<link rel="icon" href="favicon.svg" type="image/svg+xml">\n' +
        '<link rel="apple-touch-icon" href="apple-touch-icon.png">',
      style: '<link rel="stylesheet" href="portfolio.css">\n<style>' + font + '</style>',
      script: '<script defer src="portfolio.js"></script>',
    }),
  );
  const standalone = await compile(true);
  writeFileSync(
    'exports/Rohan-Mistry-V42.html',
    template({
      html: standalone.html,
      icons: '<link rel="icon" href="' + dataUrl('src/assets/icons/favicon.svg') + '">',
      style: '<style>' + font + embedded + '</style>',
      script: '<script>' + standalone.js.replaceAll('</script', '<\\/script') + '</script>',
    }),
  );

  // Replace the release only after both builds and the PDF have succeeded.
  rmSync('dist', { recursive: true, force: true });
  renameSync(output, 'dist');
} finally {
  rmSync(output, { recursive: true, force: true });
}
