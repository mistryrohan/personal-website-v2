import { track } from '../analytics';
import { useRef, useState } from 'react';
import { type GalleryItem } from '../content';
import { Icon } from '../ui/Icon';
import { BloomDemo } from './BloomDemo';
import { Photo } from './Photos';
import { useSwipe } from './useSwipe';

interface GalleryProps {
  items: GalleryItem[];
  name: string;
  showIndex?: boolean;
}

const inlineLimit = 6;

export function Gallery({ items, name, showIndex = false }: GalleryProps) {
  const [current, setCurrent] = useState(0);
  function select(index: number) {
    if (index === current) return;
    setCurrent(index);
    if (showIndex) track('project_select', index + 1);
  }
  const title = useRef<HTMLHeadingElement>(null);
  const move = (step: number) => select((current + step + items.length) % items.length);
  const swipe = useSwipe((step) => {
    title.current?.focus({ preventScroll: true });
    move(step);
  });
  const active = items[current];
  if (!active) return null;
  return (
    <section className="gallery" aria-label={name}>
      <h2 tabIndex={-1} ref={title}>
        {name}
      </h2>
      {showIndex && items.length > inlineLimit && (
        <select
          className="project-picker"
          aria-label="Choose a project"
          value={current}
          onChange={(event) => select(Number(event.target.value))}
        >
          {items.map((item, i) => (
            <option key={item.title} value={i}>
              {i + 1}. {item.title}
            </option>
          ))}
        </select>
      )}
      {showIndex && items.length > 1 && items.length <= inlineLimit && (
        <div className="project-index" role="group" aria-label="Choose a project">
          {items.map((item, i) => (
            <button key={item.title} aria-pressed={current === i} onClick={() => select(i)}>
              {item.title}
            </button>
          ))}
        </div>
      )}
      <div className="slides" {...swipe}>
        {items.map((item, i) => (
          <figure
            className={item.demo || item.image ? undefined : 'text-only'}
            key={item.title}
            aria-hidden={current !== i}
          >
            {item.demo === 'lookup' ? (
              <BloomDemo />
            ) : (
              item.image &&
              (current === i ? (
                <Photo image={item.image} alt={item.alt || item.title} focus={item.focus} />
              ) : (
                <div className="picture reserved-print" />
              ))
            )}
            <figcaption>
              <h3>
                {item.url ? (
                  <a href={item.url} onClick={() => showIndex && track('project_open', i + 1)}>
                    {item.title}
                  </a>
                ) : (
                  item.title
                )}
                {item.repo && (
                  <a
                    className="repo"
                    href={item.repo}
                    aria-label={item.title + ' on GitHub'}
                    onClick={() => showIndex && track('project_open', i + 1)}
                  >
                    <Icon name="github" />
                  </a>
                )}
              </h3>
              <div className="description">
                <p>{item.body}</p>
                {item.note && <p className="item-note">{item.note}</p>}
                {item.tech && <p className="tech">{item.tech}</p>}
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
      {items.length > 1 && (
        <div className="slider">
          <button aria-label={'Previous item in ' + name} onClick={() => move(-1)}>
            <Icon name="left" />
          </button>
          <input
            type="range"
            min={1}
            max={items.length}
            value={current + 1}
            aria-label={'Browse ' + name}
            aria-valuetext={active.title}
            onChange={(event) => select(event.target.valueAsNumber - 1)}
          />
          <button aria-label={'Next item in ' + name} onClick={() => move(1)}>
            <Icon name="right" />
          </button>
          <output aria-live="polite">
            {current + 1} / {items.length}
            <span className="sr-only"> {active.title}</span>
          </output>
        </div>
      )}
    </section>
  );
}
