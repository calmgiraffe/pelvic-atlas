# Repository Guidelines

## Project Structure

Pelvic Lab is a static, bilingual 3D simulator. All source files and assets live in the repository root.

- `index.html`, `style.css`, and `icons.js` define the interface.
- `app.js` manages controls, playback, and view state. Edit scenarios, labels, and guide text in `content.js`.
- `scene.js` loads and animates meshes using the bundled `three.js`. `software.js` provides the fallback renderer when WebGL 2 is unavailable.
- Keep mesh data synchronized with its index. The pairs are `anatomy.bin` and `parts.json`, `female.bin` and `female.json`, and `abdomen.bin` and `abdomen.json`. Preserve model credits in the in-app guide when changing assets.

## Local Development

From the repository root, run

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open <http://127.0.0.1:8000/>. Serve over HTTP. No build is required.

## Coding Style

Use relative ES module imports with explicit `.js` extensions, single quotes, and camelCase identifiers. Omit trailing semicolons. Use four spaces. Keep translated strings in English-first order, such as `Play|Lire`. Biome formats staged JS, CSS, and HTML files except bundled `three.js` and minified JS/CSS.

## Hook Setup

On Windows x64, run `powershell -NoProfile -ExecutionPolicy Bypass -File .githooks/setup.ps1` to install Biome locally and set Git’s hooks path. Separate unstaged edits from files being formatted.

## Manual Testing

There is no automated test suite or coverage threshold. After a change, reload the page and check the browser console for module or mesh errors.

- Rotate the model, isolate a layer, and scrub the timeline. Confirm playback resumes from the selected position.
- Open `/#prolapse` and `/#abdomen` directly and verify the expected scenario or layers appear.
- Switch between English and French and check changed labels for missing translations or clipping.
- For rendering changes, also test with WebGL 2 disabled.

## Commits and Pull Requests

Follow the short, imperative subjects in Git history, such as “Document Pelvic Atlas setup and model credits.” Include changes, related issues, test results, and screenshots for visual changes in pull requests.
