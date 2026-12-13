# Independent Astro implementation

This non-deployed static implementation uses its own layout, stylesheet, navigation, theme controls and story archive. At build time the content adapter reads the original Quarto source files, using the Pandoc executable bundled with Quarto to preserve scholarly Markdown, figures, metadata and mathematical notation. No second biography or story text is maintained.

Requirements: Node 22 and Quarto (for Pandoc conversion). From prototype/: npm install, npm run build, npm run preview. The preview is deliberately marked noindex. Generated content, public copies of approved assets and dist are ignored. Do not deploy this candidate or remove preview restrictions until both sites have passed verification and the user selects a permanent implementation.

The CI dependency resolution is provisional until a reviewed lockfile is committed. The build includes all public source pages and the 19 canonical stories, subject to verification.
