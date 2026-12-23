import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { build } from 'esbuild';

// Exercise the component's pointer handlers against a manually stepped frame clock.
const bundle = await build({
  entryPoints: ['src/paper/Corner.tsx'],
  bundle: true,
  write: false,
  format: 'cjs',
  external: ['react'],
  jsx: 'automatic',
});

function fixture(reducedMotion = false) {
  const frames = new Map();
  const paths = [];
  let open = false,
    now = 0,
    id = 0,
    cleanup;
  const hooks = {
    useState: () => [
      open,
      (value) => {
        open = value;
      },
    ],
    useEffect: (effect) => {
      cleanup = effect();
    },
    useRef: (current) => ({ current }),
  };
  const jsx = (_, props) => props;
  const context = {
    module: { exports: {} },
    require: (name) => (name === 'react' ? hooks : { jsx, jsxs: jsx }),
    performance: { now: () => now },
    window: { matchMedia: () => ({ matches: reducedMotion }) },
    requestAnimationFrame: (cb) => {
      frames.set(id, cb);
      return id++;
    },
    cancelAnimationFrame: (key) => frames.delete(key),
  };
  runInNewContext(bundle.outputFiles[0].text, context);
  const button = context.module.exports.Corner().children[1];
  const [defs, path] = button.children.children;
  const style = { setProperty() {} };
  button.ref.current = { style, closest: () => ({ style }), setPointerCapture() {} };
  defs.children.ref.current = { setAttribute() {} };
  path.ref.current = { setAttribute: (_, d) => paths.push(d) };
  const pointer = { isPrimary: true, button: 0, pointerId: 42, currentTarget: button.ref.current };
  button.onPointerDown({ ...pointer, clientX: 0, clientY: 0 });
  return {
    button,
    paths,
    frames,
    cleanup,
    isOpen: () => open,
    move: (d) => button.onPointerMove({ ...pointer, clientX: -d, clientY: -d }),
    up: () => button.onPointerUp({ ...pointer, type: 'pointerup' }),
    tick(ms = 1000 / 60) {
      now += ms;
      const callbacks = [...frames.values()];
      frames.clear();
      for (const cb of callbacks) cb(now);
    },
  };
}

test('Drag paints the latest pointer position once per frame', () => {
  const f = fixture();
  for (let i = 0; i < 60; i++) {
    for (let j = 0; j < 4; j++) f.move(5 + i * 2 + j * 0.5);
    f.tick();
    assert.ok(f.paths.at(-1).startsWith('M -' + (46 + 5 + i * 2 + 1.5) + ' '));
  }
  assert.equal(f.paths.length, 60);
  assert.equal(f.frames.size, 0);
});

test('Release between frames uses the last move and suppresses the synthetic click', () => {
  const f = fixture();
  f.move(10);
  f.move(70);
  f.up();
  f.button.onClick({ detail: 1 });
  assert.equal(f.isOpen(), true);
  f.tick(1000);
  assert.equal(f.frames.size, 0);
  assert.match(f.paths.at(-1), /^M -246 /);
});

test('Escape, pointer cancellation and unmount discard queued work', () => {
  for (const cancel of [
    (f) => f.button.onKeyDown({ key: 'Escape' }),
    (f) => f.button.onPointerCancel({ type: 'pointercancel', pointerId: 42 }),
  ]) {
    const f = fixture(true);
    f.move(95);
    cancel(f);
    f.tick();
    assert.equal(f.paths.length, 1);
    assert.match(f.paths[0], /^M -46 /);
  }
  const f = fixture();
  f.move(50);
  f.cleanup();
  assert.equal(f.frames.size, 0);
});
