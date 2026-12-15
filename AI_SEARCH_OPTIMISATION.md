# AI search optimisation (generative engine optimisation)

Last updated: 15 December 2026. Nothing here guarantees that any AI assistant will cite or link the site. The aim is to be the clearest, best-sourced public page on each question we cover, in a form machines can read.

## What the site already does

- **Answer first.** Articles open with a 2–3 sentence answer box; comparisons open with the pick and the reason.
- **Facts with provenance.** Every price carries its source URL and the date checked; tool pages list sources; unknowns are written "Not confirmed" instead of guessed. This is the strongest signal we can give an assistant that quotes figures.
- **Structured, plain HTML.** Comparison tables are real `<table>` elements, facts are `<dl>` lists, and JSON-LD matches what is visible (WebSite, Organization, Article, FAQPage, ItemList, BreadcrumbList, SoftwareApplication without ratings).
- **Clear ownership and methodology.** Author page, editorial policy, scoring methodology, "How we make money".
- **Accurate dates.** `updatedDate` only changes after re-checking facts; sitemap `lastmod` follows it.
- **llms.txt** at `/llms.txt` (experimental, generated from published data). It is a convenience map, not a ranking mechanism; few assistants are documented as reading it.

## Crawler access policy

Current `robots.txt` allows all crawlers (except `/preview/`). That keeps the site eligible for Google, Bing (which feeds Microsoft Copilot), ChatGPT search, Perplexity and Claude's search.

Owner decision available (not changed without approval): AI companies document separate user agents for model training and for search. If you want to appear in AI search answers but not in training data, `robots.txt` can disallow the training agents while allowing the search agents. Agent names change; check each provider's current crawler documentation before editing, and test with each provider's tools afterwards. Blocking a search agent removes the site from that assistant's answers.

## Content rules that help AI citation and people equally

1. One clear question per page, answered in the first paragraph, in plain UK English.
2. Original material others don't have: verified UK prices with dates, first-year cost calculations, calculators, and (when done) hands-on test logs.
3. Question-and-answer sections for real follow-up questions (FAQPage only where the Q&A is visible).
4. Consistent entity names: product names exactly as the provider writes them; the company as "Inclusive Inventions Limited" in legal and ownership text.
5. Update or mark `needs-update` when facts change; stale prices are worse than none.

## Brand mentions and links (no spam)

- Publish genuinely useful free tools and data (cost calculators, price tables) that others want to cite.
- Contribute to relevant communities and Q&A where the owner has real expertise (.NET, architecture, UK small-business software), linking only when it answers the question.
- Partnerships and guest articles only with relevant, editorially independent sites; mark sponsored placements.
- Never buy links, swap links in bulk, or post automated comments.

## Measuring

Search Console and Bing Webmaster Tools (once verified) for queries and clicks; referrer data from the analytics option the owner chooses (assistant referrals such as chatgpt.com or perplexity.ai show as referrers when they pass one). No invented citation counts.
