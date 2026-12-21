# Five Shores · Gardens on Water

[**Download the playable gardens**](./index.html?raw=true) · [Five Shores film](./docs/Five-Shores.mp4?raw=true) · [Five Gardens on Water film](./docs/Five-Gardens.mp4?raw=true)

Save `index.html` and open it in a browser. If GitHub shows the source, choose **Download raw file**. All ten gardens, their sounds, fonts and artwork are in this one file. No server, install or internet connection is needed. Use a browser with WebGL 2 for the interactive scenes. Without it, you can browse stills of all ten.

![A timber hall lit by a bonfire under the oak at Ember Grove](assets/covers/ember.webp)

## Five Shores

Start at Ember Grove. Drag to turn the island, scroll or pinch to zoom, then tap the hall to send candlelit wreaths out onto the water. Turn on sound to hear each island's music.

| Garden | Inspiration | Try this |
| --- | --- | --- |
| [Ember Grove](docs/Ember-Grove.jpg) | Proto-Slavic | Tap the fire to launch the wreaths. |
| [Lotus Stepwell](docs/Lotus-Stepwell.jpg) | Rajasthan, India | Light the lamps down the terraces at dusk. |
| [The Laurel Temple](docs/The-Laurel-Temple.jpg) | Ancient Greece | Release doves above the olive tree. |
| [Four Rivers](docs/Four-Rivers.jpg) | Persia | Touch the tiled arch to raise the fountains. |
| [The Sun Barque](docs/The-Sun-Barque.jpg) | Ancient Egypt | Tap the sail to cross the river, then again to return. |

These are imagined landscapes, not historical reconstructions. The garden names above link to full-size pictures. Both films are 41-second recordings with original scores and are optional downloads.

## Five Gardens on Water · 山水五境

Open the **book** in the top right or press **B** for the original five islands. Ring the bell at **Cloudbell Pagoda**, send a skiff under **Jade Belt Bridge**, turn the waterwheel at **The Tea Mill**, release butterflies at **The Moon Gate** or spin the bronze rings at **Star Terrace**.

![A skiff beneath the arch of Jade Belt Bridge](assets/covers/jade.webp)

## Controls

- **1–5** or **← / →**: change islands in the current collection. **B**: browse all ten. **G**: open the guide.
- **Drag** to orbit, **Shift + drag** to pan, **scroll or pinch** to zoom. **R** or a double tap resets the view.
- Tap a building or press **Enter** to play its animation. Tap a tree or press **S** to change the season. Tap the water to call the fish or a lotus to open its flowers.
- **M** toggles sound, **Space** pauses motion and **H** hides the controls. The camera button saves a PNG without the controls.

## Build and test

With Node.js 20 or newer, run from the project root:

```sh
npm ci
npm run build
npm test
```

`pack.mjs` builds the standalone `index.html` from `src/` and `assets/`. Start with `src/shores.js` and `src/gardens.js` for the two collections. The films and pictures in `docs/` are not build inputs.

The browser tests use Google Chrome with WebGL 2. Set `CHROME` to a compatible executable path if needed. They cover the ten scenes, camera and touch controls, sound, picture export, reduced motion and the still-image fallback. Test screenshots go to `test-results/`.

Three.js is distributed under the [MIT licence](THREE-LICENSE.txt). The embedded font subsets are [EB Garamond](assets/fonts/roman-LICENSE) and [Ma Shan Zheng](assets/fonts/brush-LICENSE), both under the SIL Open Font License 1.1. These notices also travel with the standalone HTML file.
