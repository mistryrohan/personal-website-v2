import { startAnalytics } from './analytics';
import { hydrateRoot } from 'react-dom/client';
import { Portfolio } from './Portfolio';

const root = document.getElementById('site');
const resumeUrl = root?.querySelector('a[download]')?.getAttribute('href');
if (root && resumeUrl) hydrateRoot(root, <Portfolio resumeUrl={resumeUrl} />);

startAnalytics(document.documentElement.dataset.gaId);
