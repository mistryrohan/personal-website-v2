import content from './content.json';

export interface Entry {
  role: string;
  company: string;
  city?: string;
  dates?: string;
  points?: string[];
  showOnResume?: boolean;
}

export interface Credential extends Entry {
  /** Handwritten note beside the entry, with an arrow pointing at it. */
  arrowNote?: string;
  decoration?: { finish: string; image: string };
}

export interface GalleryItem {
  title: string;
  body: string;
  image?: string;
  alt?: string;
  /** Which part of the photo the frame shows, such as "50% 75%". Enlarging shows all of it. */
  focus?: string;
  /** Small line under the description. */
  note?: string;
  tech?: string;
  /** Adds a GitHub icon beside the title. */
  repo?: string;
  url?: string;
  demo?: string;
  showOnResume?: boolean;
}

// Explicit types keep optional fields valid even when a collection is empty.
interface Content {
  profile: typeof content.profile;
  jobsPerSheet: number;
  jobs?: Entry[];
  education: Credential;
  certifications?: Credential[];
  tools?: Record<string, string>;
  projects?: GalleryItem[];
  interests?: GalleryItem[];
  labels: typeof content.labels;
  demo: typeof content.demo;
}

const data: Content = content;
export const {
  jobsPerSheet,
  profile,
  jobs = [],
  education,
  certifications = [],
  tools = {},
  projects = [],
  interests = [],
  labels,
  demo,
} = data;
