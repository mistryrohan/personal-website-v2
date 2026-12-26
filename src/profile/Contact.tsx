import { track } from '../analytics';
import { useEffect, useRef, useState } from 'react';
import { labels, profile } from '../content';
import { Icon } from '../ui/Icon';

export function Contact() {
  const [feedback, setFeedback] = useState('');
  const address = useRef<HTMLAnchorElement>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setFeedback(labels.copied);
      track('email_copy');
    } catch {
      const selection = window.getSelection();
      if (!address.current || !selection) return;
      selection.selectAllChildren(address.current);
      setFeedback(labels.selected);
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFeedback(''), 2200);
  }
  return (
    <section id="contact" tabIndex={-1} className="reach-out">
      <h2>{labels.contact}</h2>
      <div className="email-line">
        <a
          ref={address}
          className="email-address"
          href={'mailto:' + profile.email}
          onClick={() => track('contact_email')}
        >
          {profile.email}
        </a>
        <button type="button" className="copy" aria-label="Copy email address" onClick={copyEmail}>
          <Icon name={feedback === labels.copied ? 'check' : 'copy'} />
          <span aria-hidden="true" className="copy-tip" data-active={Boolean(feedback)}>
            {feedback || labels.copy}
          </span>
        </button>
        <p className="contact-note" aria-hidden="true">
          {labels.contactNote}
        </p>
        <span className="sr-only" role="status">
          {feedback}
        </span>
      </div>
      <nav className="profiles" aria-label="Profiles">
        <a href={profile.linkedin} onClick={() => track('linkedin_click')}>
          <Icon name="linkedin" />
          LinkedIn
        </a>
        <a href={profile.github} onClick={() => track('github_click')}>
          <Icon name="github" />
          GitHub
        </a>
      </nav>
    </section>
  );
}
