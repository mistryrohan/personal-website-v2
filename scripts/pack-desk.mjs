// Optional asset preparation. Normal content edits use the checked-in WebPs.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const temp = mkdtempSync(join(tmpdir(), 'desk-'));
try {
  for (const name of ['eraser', 'pencil']) {
    const source = 'artwork/desk/' + name;
    const svg = source + '-mask.svg';
    const mask = join(temp, name + '.png');
    const [, x, y, width, height] = readFileSync(svg, 'utf8').match(
      /viewBox="(\d+) (\d+) (\d+) (\d+)"/,
    );
    execFileSync('inkscape', [
      svg,
      '--export-type=png',
      '--export-width=' + width,
      '--export-height=' + height,
      '--export-filename=' + mask,
    ]);
    const rotate = name === 'eraser' ? ['-rotate', '-90'] : [];
    execFileSync('magick', [
      source + '.jpeg',
      '-crop',
      width + 'x' + height + '+' + x + '+' + y,
      '+repage',
      '-alpha',
      'off',
      '(',
      mask,
      '-alpha',
      'extract',
      ')',
      '-compose',
      'CopyOpacity',
      '-composite',
      '-background',
      'none',
      ...rotate,
      '-strip',
      '-quality',
      '94',
      '-define',
      'webp:method=6',
      'src/assets/desk/' + name + '.webp',
    ]);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
