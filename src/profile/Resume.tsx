import type { CSSProperties } from 'react';
import { certifications, education, labels, tools, type Entry, type Credential } from '../content';

export function ResumeEntry({ role, dates, company, city, points }: Entry) {
  return (
    <div className="entry">
      <div className="entry-line">
        <h3>{role}</h3>
        {dates && <span className="dates">{dates}</span>}
      </div>
      <p>
        {company}
        {city && (
          <span className="city-name">
            <span className="city-divider"> · </span>
            {city}
          </span>
        )}
      </p>
      {points?.length ? (
        <ul>
          {points.map((point, index) => (
            <li key={index}>{point}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function CredentialEntry({ record, heading }: { record: Credential; heading?: string }) {
  const content = (
    <>
      {heading && <h2>{heading}</h2>}
      <ResumeEntry {...record} />
    </>
  );
  const mark = record.decoration;
  if (!mark && record.arrowNote)
    return (
      <div className="entry entry-with-note">
        <div>{content}</div>
        <span className="arrow-note">
          <svg viewBox="0 0 64 32" aria-hidden="true">
            <path d="M61 21.5 C49 27.5 27 26 5 13.5 M17.5 8.4 Q10.5 11.6 4.6 13.2 Q9 18 12.4 24.3" />
          </svg>
          {record.arrowNote}
        </span>
      </div>
    );
  if (!mark) return content;
  const src = mark.image.startsWith('data:') ? mark.image : 'images/' + mark.image;
  const style = { '--art': 'url("' + src + '")' } as CSSProperties;
  return (
    <div className="entry entry-with-mark" data-finish={mark.finish}>
      <div>{content}</div>
      <span className="paper-mark" aria-hidden="true" style={style} />
    </div>
  );
}

export function Credentials() {
  return (
    <div id="education" tabIndex={-1} className="credentials-content">
      <section>
        <CredentialEntry record={education} heading={labels.education} />
      </section>
      {certifications.length > 0 && (
        <section>
          <h2>{labels.certifications}</h2>
          {certifications.map((record, index) => (
            <CredentialEntry key={index} record={record} />
          ))}
        </section>
      )}
      {Object.keys(tools).length > 0 && (
        <section>
          <h2>{labels.tools}</h2>
          <dl>
            {Object.entries(tools).map(([group, items]) => (
              <div key={group}>
                <dt>{group}</dt>
                <dd>{items}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
