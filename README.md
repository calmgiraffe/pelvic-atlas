# Pelvic Atlas

Pelvic Lab is an interactive 3D pelvic floor simulator in English and French. Rotate the model, isolate anatomical layers, and use the timeline to explore pelvic floor motion. This version includes the female model, pelvic organ prolapse scenarios and abdominal muscle layers.

## Run locally

From the repository root, run

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000). Use `python3` or `py` if needed. The browser loads JavaScript modules and fetches mesh files over HTTP. No package installation or build step is required.

## Contributing

Set up the pre-commit hook once in each new clone, from the repository root.

### Windows x64

```sh
powershell -NoProfile -ExecutionPolicy Bypass -File .githooks/setup.ps1
```

This downloads Biome into `.tools/formatter`, which Git ignores, and sets the clone's hooks path to `.githooks`.

### macOS

With [Node.js](https://nodejs.org/) installed, run

```sh
npm install -g @biomejs/biome@2.6.12
biome --version
git config --local core.hooksPath .githooks
```

This installs Biome globally, confirms that it is on your `PATH`, and sets the clone's hooks path. The same commands work on Linux.

### What the hook does

The hook formats staged JS, CSS and HTML files. See [AGENTS.md](AGENTS.md) for coding style, manual tests and commit guidelines.

## Project files

- `app.js` manages the controls and playback. `content.js` contains scenarios, labels and explanatory text.
- `scene.js` loads the meshes and animates them with Three.js. `software.js` provides a fallback when WebGL 2 is unavailable.
- `anatomy.bin`, `female.bin` and `abdomen.bin` contain the mesh data. Their indexes are `parts.json`, `female.json` and `abdomen.json`, respectively.

## Credits

See the in-app guide for model credits, clinical references and links to the mesh data. The guide identifies the selected meshes, modified geometry, shading and animation as [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

- [Marrow](https://marrow.akhan.me/credits/), [Z-Anatomy](https://www.z-anatomy.com/) (Gauthier Kervyn et al., CC BY-SA 4.0) and BodyParts3D © The Database Center for Life Science, Japan ([CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/)).
- [HuBMAP Human Reference Atlas, 3D Reference Organ Set for Female, United v1.5](https://doi.org/10.48539/HBM352.BTSQ.586), Kristen Browne and Heidi Schlehlein, 2023 ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- [Third-party notices](licenses.txt) cover Three.js, Inter and Lucide.
