import { track } from '../analytics';
import { labels, profile } from '../content';
import { Photo } from '../gallery/Photos';
import { Icon } from '../ui/Icon';

export function Header({ resumeUrl }: { resumeUrl: string }) {
  return (
    <header className="header">
      <Photo portrait image={profile.portrait} alt={profile.portraitAlt} />
      <div className="identity">
        <h1>{profile.name}</h1>
        <nav className="social" aria-label="Contact and profiles">
          <a
            href={'mailto:' + profile.email}
            onClick={() => track('contact_email')}
            aria-label={'Email ' + profile.name}
          >
            <Icon name="email" />
          </a>
          <a href={profile.github} onClick={() => track('github_click')} aria-label="GitHub">
            <Icon name="github" />
          </a>
          <a href={profile.linkedin} onClick={() => track('linkedin_click')} aria-label="LinkedIn">
            <Icon name="linkedin" />
          </a>
        </nav>
      </div>
      <div className="intro">
        <p className="bio">{profile.tagline}</p>
        <a
          className="quick"
          href={resumeUrl}
          onClick={() => track('resume_download')}
          download="Rohan-Mistry-Resume.pdf"
          aria-label="Download résumé (PDF)"
        >
          <Icon name="download" />
          {labels.resume}
        </a>
      </div>
      <p className="print-email">{profile.email}</p>
      <p className="contact-note" aria-hidden="true">
        {labels.styleNote}
      </p>
    </header>
  );
}
