import PDFDocument from 'pdfkit';
import { createWriteStream } from 'node:fs';
import { finished } from 'node:stream/promises';

// PDFKit only runs at build time. Text and contact links remain selectable.
export async function writeResume(content, file) {
  const { profile, labels, jobs, education, certifications, tools, projects } = content;
  const doc = new PDFDocument({
    size: 'LETTER',
    margin: 25,
    font: 'type/RohanHandV9-Regular.ttf',
    info: { Title: profile.name + ' | ' + profile.role, Author: profile.name },
  });
  const output = doc.pipe(createWriteStream(file));
  const ink = '#1a212f',
    accent = '#633920';
  const left = 35,
    right = 577,
    width = right - left;
  const bottom = doc.page.height - 25;
  let y = 25;
  let pages = 1;
  doc.on('pageAdded', () => pages++);

  function reserve(height) {
    if (y + height <= bottom || y === 25) return;
    doc.addPage();
    y = 25;
  }

  function heightOf(text, indent = 0, size = 11.5) {
    return doc.fontSize(size).heightOfString(text, { width: width - indent, lineGap: 0 });
  }
  function pairHeight(title, detail = '', size = 13) {
    const detailWidth = doc.fontSize(11).widthOfString(detail);
    return doc.fontSize(size).widthOfString(title) + detailWidth > width - 10
      ? heightOf(title, 0, size) + heightOf(detail)
      : size + 3;
  }

  function line(text, x = left, size = 11.6, color = ink) {
    doc.fontSize(size).fillColor(color).text(text, x, y, { lineBreak: false });
  }
  function pair(title, detail = '', size = 13) {
    const detailWidth = doc.fontSize(11).widthOfString(detail);
    if (pairHeight(title, detail, size) > size + 3) {
      paragraph(title, 0, size);
      paragraph(detail);
      return;
    }
    line(title, left, size);
    if (detail) line(detail, right - detailWidth, 11, accent);
    y += size + 3;
  }
  function paragraph(text, indent = 0, size = 11.5) {
    reserve(heightOf(text, indent, size));
    doc
      .fontSize(size)
      .fillColor(ink)
      .text(text, left + indent, y, { width: width - indent, lineGap: 0 });
    y = doc.y;
  }
  function section(title, firstHeight) {
    // Move the heading with its first entry when a new page is needed.
    reserve(30 + firstHeight);
    y += 5;
    line(title, left, 16, accent);
    y += 20;
    doc
      .strokeColor('#967e68')
      .lineWidth(0.5)
      .moveTo(left, y)
      .lineTo(right, y - 0.3)
      .stroke();
    y += 5;
  }
  function employer(item) {
    return [item.company, item.city].filter(Boolean).join(' · ');
  }
  function entryHeight(item) {
    const heading = pairHeight(item.role, item.dates) + heightOf(employer(item));
    const bullets = (item.points ?? []).map((point) => heightOf(point, 10));
    const total = heading + bullets.reduce((sum, h) => sum + h, 0);
    return total > bottom - 55 ? heading + (bullets[0] ?? 0) : total;
  }
  function entry(item) {
    reserve(entryHeight(item));
    pair(item.role, item.dates);
    paragraph(employer(item));
    for (const point of item.points ?? []) {
      reserve(heightOf(point, 10));
      doc.circle(left + 3, y + 6, 1.1).fill(ink);
      paragraph(point, 10);
    }
    y += 5;
  }
  pair(profile.name, profile.role, 24);
  let x = left;
  for (const [label, url] of [
    [profile.email, 'mailto:' + profile.email],
    ['GitHub', profile.github],
    ['LinkedIn', profile.linkedin],
  ]) {
    line(label, x, 11.5, accent);
    doc.link(x, y, doc.widthOfString(label), 15, url);
    doc.underline(x, y, doc.widthOfString(label), 14, { color: accent });
    x += doc.widthOfString(label) + 18;
  }
  y += 17;
  const experience = jobs.filter((job) => job.showOnResume !== false);
  if (experience.length) {
    section(labels.experience, entryHeight(experience[0]));
    experience.forEach(entry);
  }
  section(labels.education, entryHeight(education));
  entry(education);

  function list(title, rows) {
    if (!rows.length) return;
    section(title, heightOf(rows[0]));
    for (const row of rows) paragraph(row);
  }
  list(
    labels.certifications,
    certifications.map((item) =>
      [item.role, item.company, item.dates, item.arrowNote].filter(Boolean).join(' · '),
    ),
  );
  list(
    labels.tools,
    Object.entries(tools).map(([key, values]) => key + '   ' + values),
  );

  const selected = projects.filter((project) => project.showOnResume);
  if (selected.length) {
    const heights = selected.map(
      (project) => pairHeight(project.title, project.tech) + heightOf(project.body),
    );
    const total = heights.reduce((sum, h) => sum + h, 0);
    section(labels.pdfProjects, total <= bottom - 55 ? total : heights[0]);
    selected.forEach((project, index) => {
      reserve(heights[index]);
      pair(project.title, project.tech);
      paragraph(project.body);
    });
  }
  doc.end();
  await finished(output);
  console.log('Résumé pages', pages);
}
