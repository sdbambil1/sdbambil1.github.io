# Dual implementation: editorial design and preservation contract

Status: full-route source candidates; isolated build and browser checks configured, not approved for deployment.

## Canonical content
The existing Quarto sources, the 19 original story files, approved CV PDFs, photographs and attribution records remain the authoritative content. The independent implementation must derive content from those sources rather than maintain a second editorial copy. Do not expose private research archives, unpublished evidence or repository links without authorization. Do not modify the source CV PDFs or story prose.

## Design
Academic editorial minimalism with the original live website's Menlo/Monaco/DejaVu Sans Mono stack, original type scale, white/navy light and dark palettes, blue links, restrained hierarchy and visible keyboard focus. No ornamental gradients, marketing copy, tracking, or fake metrics. Homepage: introduction and contact only. Research: titles, verified authors, status, precise abstracts, links only when authorized. Software: bambaganaCI and ridgeShift only. Exclude all other packages from public-facing pages, metadata, navigation, and software listings in both implementations. Preserve all legacy page paths and meaningful anchors, with tested redirects as needed.

## Independent site
Astro is the provisional independent implementation. A build-time Pandoc adapter imports canonical Quarto content, metadata and all 19 stories into independent components and routes. Its rendering, dependency resolution, path compatibility and content fidelity require build and browser verification. The prototype must not modify public/ or trigger the production workflow.

## Acceptance
Before merging: render Quarto; verify hardening and static validation; update stale validator assertions to reflect page routing; build independent site with lockfile and deterministic content import; validate all 19 story URLs and exact CV bytes; test links, hashes, keyboard navigation, contrast, mobile widths and both appearance modes; compare actual performance and maintainability; confirm all public software references meet the current policy. Preserve source evidence and historical public output. Production publication must render and validate the current source; never deploy a failed build.

## Rendered review
The second validation completed the Astro build and browser checks. Quarto passed the static build but preview navigation was observed opening a separate tab because of automatic external-link handling. First-round screenshots also exposed an extra generated footer and displaced archive category sidebar. The corrective review disables that link transformation, retains one footer, moves the archive category widget into reading order, restores explicit page headings and preserves story photograph aspect ratios. These latest changes require fresh validation.

## Personal photograph policy
Both website implementations must use a text-only academic identity and homepage. Do not render, reference or distribute the author's portrait in generated website output or metadata. Preserve the original source photograph and unrelated story illustrations; validate that the portrait is absent from the built sites.

## Reference-driven editorial revision
The public Unvibe example uses a distinctive hierarchy, specific content, flat color, zero ornamental cards, and practical tools. For this academic site, apply those principles as a text-only editorial masthead, original white/navy/blue palette, purpose-led introductory statements, linked research index, version/access software table, direct contact actions, and existing story filters. Retain the original Menlo typography and colors, original story content, and academic restraint. Do not imitate commercial content or fabricate quantitative claims. The dark-mode correction explicitly controls listing-card and code-token contrast. These changes need validation before production publication.

## Visual identity freeze
Per the user's correction, preserve the existing live site's exact core light/dark color tokens and Menlo font stack in both implementations. Do not introduce alternate fonts, palettes, or oversized type scales. Borrow only information architecture, presentation, usability and functional ideas from the reference. The production publishing workflow must pass static and browser validation before deploying the revised Quarto website and the independent noindex Astro preview under /astro/.

## Publication gate
The previous workflow deployed a stale committed public directory. The revised workflow builds the current main-branch source, tests both candidates, and makes deployment conditional on the successful build job. The independent preview is placed at /astro/ with its own base-aware navigation and asset paths. Historical public files remain untouched in Git; they are not included in the new deployment. The previous main commit remains available for rollback. The latest reported Quarto issue was the visibility of inline links; the fix uses underlining rather than altering the established color palette.

## Content and layout refinement
The prior screenshot showed an unnecessarily empty desktop right column. Home remains strictly biography and contact, now organized into a two-column layout that stacks on mobile. The public bambaganaCI v0.3.8 catalog and NAMESPACE establish the exact 40-method inventory and seven other exports; the searchable directory imports those names and purposes into canonical website content, replacing the single-dataset emphasis. The ridgeShift overview presents its verified public-facing methodological scope, without revealing private source. Original fonts, colors, story sources, CVs and package repositories remain unchanged.
