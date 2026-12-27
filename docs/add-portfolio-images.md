# Adding images and diagrams

The portfolio already has space for original photographs, CAD images, plots, and diagrams without changing the layout. Empty galleries remain invisible rather than showing blank boxes or “coming soon” labels.

## 1. Upload the image

Add a public-release-approved image to the repository under `assets/project-media/` (or a relevant project directory). WebP or JPEG works well for photographs, PNG or SVG for diagrams. Use short lowercase filenames with hyphens. For raster images, aim for a maximum width of roughly 1600 pixels and a reasonable file size; retain enough resolution for graphs and equations.

## 2. Select its destination

Edit `data/media-slots.json`. Each of the 16 case studies has a `project-<slug>` gallery after its concise contribution and evidence summary. Research has dedicated slots for `regolith-analysis`, `contact-mechanics-testing`, and `instron-processing`. The About page uses `about-photos`; its three existing images can be replaced or supplemented. Galleries support up to six items.

Add an object to the selected slot's `items` array using this example structure (replace the example path and dimensions with the actual file):

```json
{
  "src": "assets/project-media/your-original-photo.webp",
  "alt": "Describe what the photograph or diagram actually shows",
  "caption": "Brief factual description and evidence status",
  "width": 1200,
  "height": 900
}
```

The images display in responsive grids, and selecting an image opens its full-size file. A single image is shown as a wide figure; a group uses a grid. Captions are required to distinguish actual hardware, model output, conceptual diagrams, and synthetic data.

## 3. Replace a homepage project image

The four featured project images are controlled by `data/featured-projects.json`. Set the existing entry's `image`, `alt`, `width`, `height`, and `provenance` fields. Do not add duplicate homepage cards. Run `node scripts/featured-projects.js --write`.

## 4. Publish

Run `npm run sync:layout`, `npm run sync:assets`, and `npm run check:static` from the repository root. Commit the uploaded files, JSON, and regenerated HTML together. If using GitHub's web editor, ask for help regenerating the HTML before merging.

Use personal project photographs, original simulation screenshots, and public plots where available. Do not upload internal NASA CAD, unpublished test data, non-public hardware photos, or restricted documents merely because the website has an image slot. No original NASA evidence is fabricated or inferred by the gallery.

## External reference images

The reference galleries use explicitly attributed source images and are separate from project evidence. Each reference record must provide an approved HTTPS image URL, the source page, credit, rights statement, license or use-policy link, descriptive alt text, and a caption that identifies it as external. The image loader only inserts a successfully loaded remote image. If a source is offline or blocks embedding, the original source link remains available. For an original project photograph, use a local file instead. Do not imply NASA endorsement or participation in a separate project. Maintain the attribution when replacing an externally hosted URL with a reviewed local copy.
