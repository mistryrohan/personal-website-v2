# Rohan on paper · V42

This portfolio uses React 18, strict TypeScript, CSS and esbuild. React renders the initial HTML during the build and hydrates it in the browser. The deployed files need only static hosting. Analytics are off.

## Edit the site

Start in **src/content.json**. Make one change there, then run `npm run build` to update the site and offline HTML together.

### Your résumé PDF

The Résumé button downloads `src/assets/resume/Rohan-Mistry-Resume.pdf` exactly as supplied. To update it, replace that file, keep the filename and rebuild. The site text does not come from the PDF, so update `src/content.json` too when the wording changes. If you delete the PDF, the build generates a handwritten one from the JSON. The `showOnResume` settings and `scripts/resume.mjs` only affect that generated version.

| Key | What to change |
| --- | --- |
| `profile` | Name, browser tab title (`siteTitle`), role, tagline, contact details, description, portrait filename and alt text |
| `jobs` | Copy an entry and edit its details and bullet points. Jobs appear in file order, with the number per sheet set by `jobsPerSheet` (currently 5). Set `showOnResume` to `false` to keep a job on the site only. |
| `education`, `certifications` | Edit the degree or add credentials. An empty certifications array hides the section. |
| `tools` | Edit a group's text or add a new key and value. The key becomes its heading. |
| `projects`, `interests` | Copy an image entry, give it a unique title and update its text, image, alt text and optional HTTPS link. Set `showOnResume` to `true` to include a project in the PDF. |
| `labels`, `demo` | Section names, button labels, corner message and interactive Bloom filter copy |

Put new images in **src/assets/images**. Use just the filename in JSON, for example `portrait.webp`. Supported extensions include WebP, JPEG, PNG, AVIF and SVG. Use a square crop for the portrait. The gallery shares one area across slides, so the longest caption controls how much room it needs.

The generated PDF includes selectable text. It adds pages when needed. Use `showOnResume` to choose what belongs on the PDF without changing what appears online.

### Browser tab icon

The icons are in `src/assets/icons/`. Replace `favicon.svg`, `favicon.ico` and the 180px `apple-touch-icon.png` together, keep the filenames and rebuild.

### Education and certification marks

The CPR entry uses the original blue Lifesaving Society seal. Its `rubber` finish follows the text and clips the white backing with `src/assets/desk/rubber-edge.svg`. The matching outline is specific to this seal.

To remove a mark, delete its optional `decoration` field in `src/content.json`. A mark stays with its entry when the list is reordered. For a new one, place a transparent image in `src/assets/images/` and use a field like `"decoration": { "finish": "stamp", "image": "lifesaving-ink.webp" }`. Use `sticker` for a die-cut image or `stamp` for an ink impression. Stamps use the alpha channel as the ink pattern. Adjust the light and dark finishes in `src/styles/marks.css`. Marks are screen-only.

### Change experience

Add a new object inside `jobs`, separated by a comma from its neighbour. Replace the example values. Each string in `points` is one bullet. Remove any bullet or the entire object to delete that content. Only `role` and `company` are required. The first job appears first.

```json
{
  "role": "Software Engineer",
  "company": "Company name",
  "city": "Toronto, ON",
  "dates": "Month Year — Present",
  "points": ["What you built.", "What changed for users."],
  "showOnResume": true
}
```

### Change a project

Add an object to `projects`. Only `title` and `body` are required. For a photo, put the file in `src/assets/images/` and match its name exactly, including capitalization. Use a short filename without spaces. This example uses an existing image.

```json
{
  "title": "Project name",
  "body": "What it does and why you built it.",
  "tech": "React · TypeScript",
  "image": "notebook.svg",
  "alt": "An open notebook",
  "showOnResume": false
}
```

Add `repo` for a GitHub icon beside the title, `note` for a small line under the description, or `url` for a clickable HTTPS title. Remove `image` and `alt` for a text-only slide. The optional `demo` field is for the existing interactive project and takes the place of an image. Remove the project object to drop it from the gallery. The build excludes unused images from the current site and leaves original files in the source folder. The optional `focus` field, such as `"50% 75%"`, sets which part of a tall photo shows in the frame: across, then down. Clicking the photo always opens the full image. One project hides the slider. Remove the `projects` key or set it to `[]` to hide its sheet and PDF section. At seven projects, a dropdown replaces the row of project titles. Only the visible gallery images are mounted.

## Build and preview

With Node.js 22 and npm installed, run these commands from the project directory.

```sh
npm ci
npm test
```

Open `exports/Rohan-Mistry-V42.html` directly for an offline preview. For a hosted site, serve the contents of `dist/` together, including `Rohan-Mistry-Resume.pdf`. Each successful build replaces the entire generated `dist/` directory. Keep your own edits in `src/`.

- `npm run dev` previews the site at http://localhost:3000. It rebuilds and refreshes the browser when you save a file in `src/`. Press Ctrl+C to stop it.
- `npm run check` checks TypeScript.
- `npm run build` checks types and builds the static site, PDF and offline file.
- `npm test` builds and checks both outputs, including the page fold and staple placement.
- `npm run format` formats the React source and build scripts.

For browser checks serve the project root locally, then open `qa/sweep.html` and `qa/gallery-check.html`. Keep QA files out of the public deployment.

## Where the design lives

- `src/Portfolio.tsx` sets page order and pagination.
- `src/profile/` contains the header, experience, credentials and contact sections.
- `src/paper/` handles the desk, sheets, staples, light and dark mode, and corner fold.
- `src/gallery/` contains the photo viewer, swipe handling, project navigation and demo.
- `src/ui/Icon.tsx` holds the hand-drawn SVG paths. Change a path once to update every instance.
- `src/styles/` groups CSS by feature. Start with `base.css` for ink, paper and theme colours.
- `scripts/resume.mjs` sets the PDF layout. PDFKit runs only during the build.
- `src/assets/fonts/rohan.woff2` and `type/RohanHandV9-Regular.ttf` are the web and PDF versions of Rohan Hand. They include contextual alternates and connected letters. The optional Python sources in `type/` are for editing the font itself. The regular build needs no Python.

## The desk

The pencil and eraser are transparent WebPs in `src/assets/desk/`. The original photos and matching SVG outlines are in `artwork/desk/`. Only if you change those originals, install Inkscape and ImageMagick 7 and run `npm run assets:desk` before building. Regular edits need only Node and npm.

Use `src/styles/stationery.css` for size, angle, lighting and shadow. The wide layout puts the eraser on the left and the pencil on the right. The narrow layout groups them above the sheet. Decorative items ignore clicks and stay out of print and the PDF.

For the eraser, adjust `--thickness` to scale it while keeping its proportions. The desktop `--turn` controls its tilt and rise as the window widens.

### The light switch

The theme button is a photo of the switch in Rohan's room. `src/assets/desk/switch.webp` holds both positions side by side: up (light mode) on the left, down (dark mode) on the right. The page's `data-theme` picks the half, so it flips instantly and is correct before React loads. It sits inside a 46px round button. The button is styled in `src/styles/paper.css`, and the switch size, lighting and shadow in `src/styles/stationery.css`. The original photos are `artwork/desk/switch-on.jpeg` and `switch-off.jpeg`. To rebuild the image, see the top of `scripts/pack-switch.py`. Regular builds need no Python.

## Deploy

Run `npm install` once, then `npm run deploy`. It stops if any test fails. The live site updates a few minutes later. To undo a deploy, revert the latest commit on the `gh-pages` branch.

## Common edits

- Remove all jobs by setting `jobs` to `[]` or deleting the key. Education moves to the cover. Jobs are grouped by count. Each sheet grows with its content.
- You can remove `interests`, `certifications` or `tools` without breaking the contact section. Keep the profile, education, labels, demo strings and jobsPerSheet.
- Long roles can wrap above their dates. The handwritten font has a limited character set, so preview new names and symbols in the browser and PDF.
- For the current data, every project and job appears on the website. Use `showOnResume` to control PDF inclusion. Selected projects default to off and jobs default to on.
- After editing, run `npm test`. This includes five isolated builds and validation of invalid edits. On macOS or Linux, `PREVIEW_FIXTURES=1 npm run test:content` also writes demos under `qa/fixtures/`. Serve the project locally and open `qa/variants.html` to check the long résumé, the project picker, empty sections and a mixture of slide types. Keep this directory private.

## Hosting and analytics

Use Node 22 or 24. On a static host, use `npm ci && npm test` as the build command and `dist` as the publish directory from this ZIP. Upload only the current build. Keep previous prototypes, the source, tests and offline export out of the public directory. Use HTTPS. Revalidate the HTML, JS, CSS and PDF on deploy because their filenames stay stable.

GA4 is off by default. To turn it on, set the build environment variable `GA4_MEASUREMENT_ID` to your web stream ID and rebuild. The optional loader in `src/analytics.ts` runs only on HTTPS and only with a configured ID. The standalone file has no ID. Before activation, review your site's privacy notice and consent requirements. If opt-in is needed, move the `startAnalytics` call in `src/client.tsx` to your consent-granted handler. No consent interface is included.

The Google tag handles the initial page view. Do not install a second tag. Review Enhanced Measurement in GA4, particularly history changes, outbound clicks and downloads. Use one metric for each outcome. The custom events below count actions, not completed downloads or sent messages.

| Event | Trigger |
| --- | --- |
| resume_download | Click on the résumé link |
| contact_email, email_copy | Mail link click or successful clipboard write |
| linkedin_click, github_click | Profile link click |
| project_select, project_open | Change the active project or follow its optional link. The event includes its one-based project_number in JSON order. |

The event wrapper sends no addresses, URLs, clipboard values or titles as custom parameters. Reordering projects changes the meaning of a project number. The mock test checks the queue without contacting Google. After configuring the live tag, confirm events in your own GA4 property.
