// Form endpoint checks. A form only switches on when its endpoint is a plain https URL:
// no credentials in the URL and no localhost. Tested in tests/analytics.test.ts.
export function safeFormAction(url: string | undefined): string {
  if (!url) return '';
  try {
    const u = new URL(url.trim());
    if (u.protocol !== 'https:' || u.username || u.password) return '';
    if (/^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(u.hostname)) return '';
    return u.href;
  } catch {
    return '';
  }
}
