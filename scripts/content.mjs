import { existsSync, readFileSync } from 'node:fs';

function requireValue(valid, field, message) {
  if (!valid) throw new Error('src/content.json → ' + field + ': ' + message);
}

function text(value, field) {
  requireValue(typeof value === 'string' && value.trim(), field, 'enter non-empty text');
}
function https(value, field) {
  text(value, field);
  requireValue(
    URL.canParse(value) && /^https:\/\/[^/]/i.test(value) && !/\s/.test(value),
    field,
    'use a complete HTTPS URL',
  );
}
function image(name, field) {
  text(name, field);
  requireValue(
    /^[a-z0-9._-]+\.(svg|webp|png|jpe?g|avif)$/i.test(name),
    field,
    'use just the filename, without spaces or folders',
  );
  requireValue(
    existsSync('src/assets/images/' + name),
    field,
    'missing image src/assets/images/' + name,
  );
}
function record(item, field, allowed) {
  requireValue(
    item && typeof item === 'object' && !Array.isArray(item),
    field,
    'expected an object',
  );
  for (const key of Object.keys(item)) {
    requireValue(
      allowed.includes(key),
      field + '.' + key,
      'unknown field. Choose from ' + allowed.join(', '),
    );
  }
  if ('showOnResume' in item)
    requireValue(
      typeof item.showOnResume === 'boolean',
      field + '.showOnResume',
      'expected true or false',
    );
}
function entry(item, field, allowDecoration = false) {
  const fields = ['role', 'company', 'dates', 'city', 'points', 'showOnResume'];
  if (allowDecoration) fields.push('decoration', 'arrowNote');
  record(item, field, fields);
  if ('decoration' in item) {
    const mark = item.decoration;
    record(mark, field + '.decoration', ['finish', 'image']);
    requireValue(
      ['stamp', 'sticker', 'rubber'].includes(mark.finish),
      field + '.decoration.finish',
      'use stamp, sticker or rubber',
    );
    image(mark.image, field + '.decoration.image');
  }
  if ('arrowNote' in item) text(item.arrowNote, field + '.arrowNote');
  text(item.role, field + '.role');
  text(item.company, field + '.company');
  if ('points' in item) {
    requireValue(Array.isArray(item.points), field + '.points', 'expected a list of bullets');
    item.points.forEach((point, i) => text(point, field + '.points[' + i + ']'));
  }
}

function gallery(items, field) {
  const titles = new Set();
  items.forEach((item, i) => {
    const path = field + '[' + i + ']';
    record(item, path, [
      'title',
      'body',
      'note',
      'tech',
      'repo',
      'image',
      'url',
      'demo',
      'alt',
      'focus',
      'showOnResume',
    ]);
    text(item.title, path + '.title');
    text(item.body, path + '.body');
    const title = item.title.trim().toLowerCase();
    requireValue(!titles.has(title), path + '.title', 'duplicate title ' + item.title);
    titles.add(title);
    if ('demo' in item)
      requireValue(
        item.demo === 'lookup' && !item.image,
        path + '.demo',
        'choose the lookup demo or a photo',
      );
    if ('image' in item) image(item.image, path + '.image');
    if ('focus' in item)
      requireValue(
        /^\d{1,3}% \d{1,3}%$/.test(item.focus),
        path + '.focus',
        'use two percentages, such as "50% 75%"',
      );
    if ('url' in item) https(item.url, path + '.url');
    if ('repo' in item) https(item.repo, path + '.repo');
    if ('note' in item) text(item.note, path + '.note');
  });
}

export function readContent() {
  return validateContent(JSON.parse(readFileSync('src/content.json', 'utf8')));
}

export function validateContent(raw) {
  const content = { jobs: [], projects: [], interests: [], tools: {}, certifications: [], ...raw };
  const { profile, jobsPerSheet, education, tools } = content;
  for (const key of ['jobs', 'certifications', 'projects', 'interests']) {
    requireValue(Array.isArray(content[key]), key, 'use a list, or [] to hide it');
  }
  requireValue(
    Number.isSafeInteger(jobsPerSheet) && jobsPerSheet > 0,
    'jobsPerSheet',
    'expected a positive whole number',
  );
  for (const key of ['name', 'siteTitle', 'role', 'description', 'portraitAlt', 'tagline', 'email'])
    text(profile?.[key], 'profile.' + key);
  requireValue(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email),
    'profile.email',
    'check the email address',
  );
  for (const key of ['github', 'linkedin']) https(profile[key], 'profile.' + key);
  image(profile.portrait, 'profile.portrait');
  entry(education, 'education', true);
  content.certifications.forEach((item, i) => entry(item, 'certifications[' + i + ']', true));
  content.jobs.forEach((item, i) => entry(item, 'jobs[' + i + ']'));
  requireValue(
    tools && typeof tools === 'object' && !Array.isArray(tools),
    'tools',
    'use a group with text, or {} to hide it',
  );
  for (const [key, value] of Object.entries(tools)) {
    text(key, 'tools');
    text(value, 'tools.' + key);
  }
  for (const key of ['projects', 'interests']) gallery(content[key], key);
  return content;
}
