import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdirSync,
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { readContent, validateContent } from '../scripts/content.mjs';

const base = {
  ...readContent(),
  jobsPerSheet: 4,
  education: { role: 'Degree', company: 'University' },
  certifications: [],
  tools: {},
  interests: [],
};
const make = (n, fn) => Array.from({ length: n }, (_, i) => fn(i + 1));
const minimal = { ...base };
for (const key of ['jobs', 'tools', 'projects', 'interests', 'certifications']) delete minimal[key];

test('Invalid edits stop before producing a release', () => {
  const project = { title: 'A', body: 'Notes' };
  for (const [change, match] of [
    [
      { education: { ...base.education, decoration: { finish: 'badge', image: 'a.png' } } },
      /finish/,
    ],
    [
      {
        education: { ...base.education, decoration: { finish: 'stamp', image: 'missing-ink.png' } },
      },
      /missing image/,
    ],
    [{ jobsPerSheet: 0 }, /jobsPerSheet/],
    [{ jobsPerSheet: 2.7 }, /jobsPerSheet/],
    [{ jobs: [{ role: 'A' }] }, /company/],
    [{ jobs: [{ role: 'A', company: 'B', points: [' '] }] }, /points/],
    [{ jobs: [{ role: 'A', company: 'B', point: ['oops'] }] }, /unknown field/],
    [{ projects: [{ ...project, image: 'missing-image-fixture.png' }] }, /missing image/],
    [{ projects: [{ ...project, image: '..\/img.jpg' }] }, /filename/],
    [{ projects: [project, { ...project, title: ' a ' }] }, /duplicate title/],
    [{ projects: [{ ...project, url: 'https://' }] }, /HTTPS/],
    [{ projects: [{ ...project, url: 'javascript:alert(1)' }] }, /HTTPS/],
    [{ projects: [{ ...project, showOnResume: 'false' }] }, /true or false/],
    [{ projects: [{ ...project, demo: 'lookup', image: 'game.svg' }] }, /lookup/],
    [{ projects: {} }, /list/],
    [{ tools: { Languages: '' } }, /Languages/],
  ])
    assert.throws(() => validateContent({ ...base, ...change }), match);
});

// Run the real compiler and PDF generator in a disposable copy. Never rewrite the user's JSON.
test('Removing, adding and reordering content', { timeout: 240000 }, async (t) => {
  const dir = mkdtempSync(join(process.cwd(), '.test-portfolio-'));
  const read = (name) => readFileSync(join(dir, name), 'utf8');
  try {
    mkdirSync(join(dir, 'dist'));
    writeFileSync(join(dir, 'dist/obsolete.html'), 'Old prototype');
    for (const f of [
      'src',
      'scripts',
      'type',
      'build.mjs',
      'verify.mjs',
      'tsconfig.json',
      'package.json',
    ])
      cpSync(f, join(dir, f), { recursive: true });
    // These fixtures cover the generated fallback. The main build already checks the supplied PDF.
    rmSync(join(dir, 'src/assets/resume'), { recursive: true, force: true });
    writeFileSync(
      join(dir, 'src/assets/images/fixture-qa.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="60"><circle cx="50" cy="30" r="21"/></svg>',
    );
    const run = (args, ga = '') =>
      execFileSync(process.execPath, args, {
        cwd: dir,
        encoding: 'utf8',
        timeout: 90000,
        env: { ...process.env, GA4_MEASUREMENT_ID: ga },
      });
    async function check(name, content, inspect, ga = '') {
      await t.test(name, () => {
        writeFileSync(join(dir, 'src/content.json'), JSON.stringify(content));
        run([join(process.cwd(), 'node_modules/typescript/bin/tsc'), '--noEmit']);
        run(['build.mjs'], ga);
        run(['verify.mjs'], ga);
        const html = read('dist/index.html');
        const pages = (
          readFileSync(join(dir, 'dist/Rohan-Mistry-Resume.pdf'))
            .toString('latin1')
            .match(/\/Type \/Page\b/g) ?? []
        ).length;
        assert(pages > 0);
        inspect(html, pages);
        if (process.env.PREVIEW_FIXTURES === '1') {
          const preview = join(process.cwd(), 'qa', 'fixtures', name);
          rmSync(preview, { recursive: true, force: true });
          cpSync(join(dir, 'dist'), preview, { recursive: true });
          writeFileSync(
            join(preview, 'index.html'),
            html.replace(' data-ga-id="G-TEST123456"', ''),
          );
        }
      });
    }
    await check(
      'many',
      {
        ...base,
        jobsPerSheet: 3,
        jobs: make(60, (n) => ({
          role:
            n === 2
              ? 'Software Engineer for Cloud Operations, Observability and Data Infrastructure'
              : 'Engineer ' + n,
          company: 'Company ' + n,
          dates: 'September 2019 — August 2024',
          points: make(
            n === 3 ? 65 : 3,
            (i) => 'Implemented feature ' + i + ' in department ' + n + '.',
          ),
        })),
        projects: make(100, (n) => ({
          title: 'Project ' + n,
          body: 'Project notes for ' + n + '.',
          image: 'fixture-qa.svg',
          alt: 'Notebook ' + n,
          showOnResume: n % 5 === 0,
        })),
      },
      (html, pages) => {
        assert.equal(html.match(/<option /g)?.length, 100);
        assert.equal(html.match(/src="images\/fixture-qa.svg"/g)?.length, 1);
        assert.match(html, /Page 23 of 23/);
        assert.match(html, /Company 60/);
        assert.match(html, /Project 100/);
        assert(pages > 5);
        assert.match(html, /data-ga-id="G-TEST123456"/);
      },
      'G-TEST123456',
    );
    await check('minimal', minimal, (html, pages) => {
      assert.equal(pages, 1);
      assert.match(html, /Page 2 of 2/);
      assert.doesNotMatch(html, /class="work"|class="slider"|href="#projects"|<figure/);
      assert.match(html, /href="#education"/);
      assert(!existsSync(join(dir, 'dist/images/fixture-qa.svg')));
    });
    await check(
      'single',
      {
        ...minimal,
        jobs: [{ role: 'Builder', company: 'Studio' }],
        projects: [{ title: 'Small project', body: 'Text only', url: 'https://example.com/' }],
      },
      (html) => {
        assert.match(html, /class="text-only"/);
        assert.doesNotMatch(html, /class="slider"|class="project-index"/);
      },
    );
    await check(
      'empty',
      { ...base, projects: [], jobs: [], interests: [], tools: {}, certifications: [] },
      (html) => {
        assert.doesNotMatch(html, /href="#projects"|<figure|<dl>/);
        assert.match(html, /id="contact"/);
      },
    );
    await check(
      'mixed',
      {
        ...base,
        jobs: make(5, (i) => ({
          role: 'Role ' + i,
          company: 'New company',
          points: [String(i)],
        })).reverse(),
        projects: [
          { title: 'Text', body: 'One' },
          { title: 'Image', image: 'fixture-qa.svg', body: 'Two' },
        ],
      },
      (html) => {
        assert(html.indexOf('Role 5') < html.indexOf('Role 1'));
        assert.match(html, /Page 5 of 5/);
        assert.match(html, /class="project-index"/);
        assert(existsSync(join(dir, 'dist/images/fixture-qa.svg')));
      },
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
