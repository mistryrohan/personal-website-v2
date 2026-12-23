import { useRef, type MouseEvent, type PointerEvent } from 'react';

export function useSwipe(onSwipe: (direction: number) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  return {
    onPointerDown(event: PointerEvent) {
      if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
      dragged.current = false;
      if (event.target.closest('button:not(.picture),a,input')) return;
      const target = event.target.closest('.picture') ?? event.currentTarget;
      target.setPointerCapture(event.pointerId);
      start.current = { x: event.clientX, y: event.clientY };
    },
    onPointerCancel() {
      start.current = null;
    },
    onPointerUp(event: PointerEvent) {
      if (!event.isPrimary || !start.current) return;
      const dx = start.current.x - event.clientX;
      const dy = start.current.y - event.clientY;
      start.current = null;
      dragged.current = Math.hypot(dx, dy) > 12;
      if (Math.abs(dx) > Math.max(40, Math.abs(dy))) onSwipe(Math.sign(dx));
    },
    onClickCapture(event: MouseEvent) {
      // Keyboard activations have detail 0 and must still open the photo.
      if (dragged.current && event.detail > 0) event.stopPropagation();
      dragged.current = false;
    },
  };
}
