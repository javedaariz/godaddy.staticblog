// Astro-side wrapper around src/lib/editorial.ts. Use `live` in every getCollection filter
// for posts, suggestions and reviews so unpublished pages never reach the live site.
import { isLive, type Lifecycle } from './editorial';

/** Local editorial preview: `SHOW_UNPUBLISHED=1 npm run dev`. Never set in CI or deploy. */
export const previewMode = import.meta.env.SHOW_UNPUBLISHED === '1';

export const live = (entry: { data: Lifecycle }) => isLive(entry.data, { preview: previewMode });
