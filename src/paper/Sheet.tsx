import { useEffect, useRef, type ReactNode } from 'react';
import { labels, profile } from '../content';

interface SheetProps {
  kind: 'experience' | 'more' | 'credentials' | 'projects' | 'personal';
  id?: string;
  number: number;
  total: number;
  children: ReactNode;
}

export function Staple({ side = 'left' }: { side?: 'left' | 'right' }) {
  return <span className="staple" data-side={side} aria-hidden="true" />;
}

export function Sheet({ kind, id, number, total, children }: SheetProps) {
  const sheet = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = sheet.current;
    if (!element || number === 1 || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          element.classList.add('settle');
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [number]);

  return (
    <article
      ref={sheet}
      className={'sheet ' + kind}
      id={id}
      aria-label={`Page ${number} of ${total}`}
      tabIndex={-1}
    >
      {/* Only the print is fastened on the cover. */}
      {number > 1 && (
        <>
          <Staple />
          <Staple side="right" />
        </>
      )}
      {children}
      <footer>
        <span>
          {profile.name} · {labels.page} {number} {labels.of} {total}
        </span>
        {kind === 'personal' && <a href="#top">{labels.top}</a>}
        {kind === 'personal' && <p className="analytics-note">{labels.analytics}</p>}
      </footer>
    </article>
  );
}
