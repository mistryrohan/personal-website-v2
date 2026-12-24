import { useRef, useEffect, useState, type PointerEvent } from 'react';
import { labels } from '../content';
import { clamp, closed, lifted, geometry } from './fold';

interface Drag {
  id: number;
  x: number;
  y: number;
  distance: number;
  skew: number;
  moved: boolean;
}

export function Corner() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null),
    shape = useRef<SVGPathElement>(null),
    shade = useRef<SVGLinearGradientElement>(null);
  const gesture = useRef<Drag | null>(null),
    pose = useRef({ distance: closed, skew: 0 });
  const frame = useRef<number | null>(null),
    blockClick = useRef(false);
  const start = geometry(closed, 0);
  function paint(distance: number, skew: number) {
    pose.current = { distance, skew };
    const g = geometry(distance, skew);
    const page = button.current?.closest('article');
    if (!page || !button.current || !shape.current || !shade.current) return;
    page.style.setProperty('--cut-x', g.x + 'px');
    page.style.setProperty('--cut-y', g.y + 'px');
    button.current.style.setProperty('--grip', Math.max(g.x, g.y, g.dx, g.dy) + 'px');
    shape.current.setAttribute('d', g.path);
    shade.current.setAttribute('x1', String(-g.dx));
    shade.current.setAttribute('y1', String(-g.dy));
    shade.current.setAttribute('x2', String(-g.dx / 2));
    shade.current.setAttribute('y2', String(-g.dy / 2));
  }
  function cancelFrame() {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }
  useEffect(() => cancelFrame, []);
  function settle(next: boolean) {
    cancelFrame();
    setOpen(next);
    const end = next ? lifted : closed;
    const { distance, skew } = pose.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return paint(end, 0);
    const startTime = performance.now();
    const duration = 160 + Math.abs(end - distance) * 1.85;
    function tick(now: number) {
      const u = clamp((now - startTime) / duration, 0, 1);
      const t = u * u * (3 - 2 * u);
      // Slight side drift as the paper curls, easing to a flat crease.
      paint(
        distance + (end - distance) * t,
        skew * (1 - t) + Math.sin(Math.PI * t) * (end - distance) * 0.052,
      );
      frame.current = u < 1 ? requestAnimationFrame(tick) : null;
    }
    frame.current = requestAnimationFrame(tick);
  }
  function down(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    cancelFrame();
    blockClick.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      ...pose.current,
      moved: false,
    };
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    if (!drag || e.pointerId !== drag.id) return;
    const x = drag.x - e.clientX,
      y = drag.y - e.clientY;
    if (Math.hypot(x, y) < 4 && !drag.moved) return;
    drag.moved = true;
    const distance = clamp(drag.distance + (x + y) / 2, closed, lifted);
    const cap = Math.min(distance * 0.15, (lifted - distance) * 0.55, (distance - closed) * 0.55);
    // Release needs the latest pointer position even before the next screen refresh.
    pose.current = { distance, skew: clamp(drag.skew + (x - y) * 0.26, -cap, cap) };
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      paint(pose.current.distance, pose.current.skew);
    });
  }
  function release(e: PointerEvent<HTMLButtonElement>) {
    const drag = gesture.current;
    if (!drag || drag.id !== e.pointerId) return;
    gesture.current = null;
    if (e.type !== 'pointerup') return settle(open);
    if (!drag.moved) return;
    blockClick.current = true;
    const change = pose.current.distance - drag.distance;
    settle(Math.abs(change) > 24 ? change > 0 : pose.current.distance > (closed + lifted) / 2);
  }
  return (
    <div className="fold">
      <div className="dedication" id="dedication" aria-hidden={!open}>
        <span>{labels.note.join('\n')}</span>
      </div>
      <button
        type="button"
        ref={button}
        className="corner"
        aria-controls="dedication"
        aria-expanded={open}
        aria-label={open ? labels.fold : labels.lift}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            // A pointer release can still dispatch click after the drag was cancelled.
            if (gesture.current) blockClick.current = true;
            gesture.current = null;
            settle(false);
          }
        }}
        onClick={(e) => {
          if (!blockClick.current || e.detail === 0) settle(!open);
          blockClick.current = false;
        }}
      >
        <svg aria-hidden="true" className="crease" viewBox="-280 -280 280 280">
          <defs>
            <linearGradient
              ref={shade}
              id="fold-light"
              gradientUnits="userSpaceOnUse"
              x1={-closed}
              y1={-closed}
              x2={-closed / 2}
              y2={-closed / 2}
            >
              <stop stopColor="var(--fold-high)" />
              <stop offset=".41" stopColor="var(--fold-mid)" />
              <stop offset=".74" stopColor="var(--fold-shade)" />
              <stop offset=".95" stopColor="var(--fold-mid)" />
              <stop offset="1" stopColor="var(--fold-edge)" />
            </linearGradient>
          </defs>
          <path
            ref={shape}
            d={start.path}
            fill="url(#fold-light)"
            strokeWidth=".65"
            stroke="var(--fold-edge)"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
