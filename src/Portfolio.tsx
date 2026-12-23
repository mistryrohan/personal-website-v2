import { interests, jobs, jobsPerSheet, labels, projects } from './content';
import { Gallery } from './gallery/Gallery';
import { Photos } from './gallery/Photos';
import { Corner } from './paper/Corner';
import { Desk } from './paper/Desk';
import { Sheet } from './paper/Sheet';
import { Contact } from './profile/Contact';
import { Header } from './profile/Header';
import { Credentials, ResumeEntry } from './profile/Resume';

const hasProjects = projects.length > 0;
const groups = Array.from({ length: Math.ceil(jobs.length / jobsPerSheet) }, (_, index) =>
  jobs.slice(index * jobsPerSheet, (index + 1) * jobsPerSheet),
);
// With no jobs, education takes the cover and keeps the header on page one.
const projectsPage = Math.max(1, groups.length) + 1;
const total = groups.length + Number(hasProjects) + 2;

export function Portfolio({ resumeUrl }: { resumeUrl: string }) {
  return (
    <Photos>
      <main id="top" className="table" tabIndex={-1}>
        <a className="skip" href={jobs.length ? '#experience' : '#education'}>
          Skip to {jobs.length ? labels.experience : labels.education}
        </a>
        <Desk />
        {groups.map((group, index) => (
          <Sheet key={index} kind={index ? 'more' : 'experience'} number={index + 1} total={total}>
            {index === 0 && <Header resumeUrl={resumeUrl} />}
            {group.length > 0 && (
              <section className="work" id={index ? undefined : 'experience'} tabIndex={-1}>
                <h2>{labels.experience}</h2>
                {group.map((job, i) => (
                  <ResumeEntry key={i} {...job} />
                ))}
              </section>
            )}
          </Sheet>
        ))}
        {!jobs.length && (
          <Sheet kind="experience" number={1} total={total}>
            <Header resumeUrl={resumeUrl} />
            <Credentials />
          </Sheet>
        )}
        {hasProjects && (
          <Sheet kind="projects" id="projects" number={projectsPage} total={total}>
            <Gallery items={projects} name={labels.projects} showIndex />
          </Sheet>
        )}
        {jobs.length > 0 && (
          <Sheet kind="credentials" number={total - 1} total={total}>
            <Credentials />
          </Sheet>
        )}
        <Sheet kind="personal" id="interests" number={total} total={total}>
          <Gallery items={interests} name={labels.interests} />
          <Contact />
          <Corner />
        </Sheet>
      </main>
    </Photos>
  );
}
