// Display advertising settings for this build (see src/lib/ads.ts and docs/monetisation-setup.md §7).
import { adsConfig } from '../lib/ads.ts';

export const ads = adsConfig({
  PUBLIC_ADSENSE_CLIENT: import.meta.env.PUBLIC_ADSENSE_CLIENT,
  PUBLIC_ADSENSE_SLOT_ARTICLE: import.meta.env.PUBLIC_ADSENSE_SLOT_ARTICLE,
  PUBLIC_ADSENSE_SLOT_COMPARISON: import.meta.env.PUBLIC_ADSENSE_SLOT_COMPARISON,
  PUBLIC_ADS_CONSENT_READY: import.meta.env.PUBLIC_ADS_CONSENT_READY,
});
