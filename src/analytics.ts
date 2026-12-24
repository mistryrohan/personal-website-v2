// Only the hosted build can opt in. No SDK, cookies or network calls by default.
type Action =
  | 'resume_download'
  | 'contact_email'
  | 'email_copy'
  | 'github_click'
  | 'linkedin_click'
  | 'project_open'
  | 'project_select';
type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

export function startAnalytics(id: string | undefined) {
  if (!id || !/^G-[A-Z0-9]+$/.test(id) || location.protocol !== 'https:') return;
  const target = window as AnalyticsWindow;
  if (target.gtag) return;
  const queue = (target.dataLayer ??= []);
  function tag(..._args: unknown[]) {
    queue.push(arguments);
  }
  target.gtag = tag;
  tag('js', new Date());
  tag('config', id, {
    page_location: location.origin + location.pathname,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  function loadGoogleTag() {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  // Google's script is a large download, so the page goes first. Clicks are queued until then.
  if (document.readyState === 'complete') loadGoogleTag();
  else window.addEventListener('load', loadGoogleTag, { once: true });
  send = (event, position) => tag('event', event, position ? { project_number: position } : {});
}

// No titles, addresses, external URLs or clipboard values enter these events.
let send: ((event: Action, position?: number) => void) | undefined;
export function track(event: Action, position?: number) {
  send?.(event, position);
}
