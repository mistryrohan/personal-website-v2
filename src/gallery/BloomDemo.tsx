import { useState } from 'react';
import { demo } from '../content';

// Two precomputed positions per key keep the eight-bit example reproducible.
const positions: Record<string, number[]> = { map: [1, 4], log: [3, 6], pen: [1, 5], ink: [3, 4] };
const stored = ['map', 'log'];
const bits = Array.from({ length: 8 }, (_, index) =>
  Number(stored.some((key) => positions[key]?.includes(index))),
);

export function BloomDemo() {
  const [key, select] = useState('pen');
  const marked = positions[key] ?? [];
  const present = marked.every((index) => bits[index]);
  const result = !present ? demo.miss : stored.includes(key) ? demo.hit : demo.falsePositive;
  return (
    <div className="lookup">
      <p className="note">{demo.title}</p>
      <p>{demo.summary}</p>
      <div className="choices" role="group" aria-label="Choose a key">
        {Object.keys(positions).map((choice) => (
          <button key={choice} aria-pressed={choice === key} onClick={() => select(choice)}>
            {choice}
          </button>
        ))}
      </div>
      <div className="bits" aria-hidden="true">
        {bits.map((bit, index) => (
          <span key={index} className={marked.includes(index) ? 'marked' : ''}>
            {bit}
          </span>
        ))}
      </div>
      <div className="result">
        {[demo.miss, demo.hit, demo.falsePositive].map((text) => (
          <p key={text} aria-hidden="true">
            {text}
          </p>
        ))}
        <p aria-live="polite">{result}</p>
      </div>
    </div>
  );
}
