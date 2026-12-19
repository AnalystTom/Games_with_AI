# GTS7 London

[**Download GTS7.html**](./GTS7.html?raw=true) · [Controls](#run) · [Build from source](#source)

Save the HTML file, then double-click it to play offline. If GitHub shows a file preview instead, click **Download raw file**. No installation or server is needed to play.

![In-game screenshots of Christmas on Oxford Street, King’s Cross, Old Street and Primrose Hill](docs/four-walks.webp)

Explore five parts of modern London on foot, step onto Old London Bridge in 1630 or race a launch down the Thames. This is an unofficial Three.js game with a free camera, working first- and third-person views, local sound and changing weather.

**Quick start:** save `GTS7.html` and open it in Chrome. Select **Four new walks → Oxford Street** for the Christmas lights. Choose **Walk London** for Westminster, or **Chapters** for the historical walk and boat mission.

Each neighbourhood is a separate playable map. You can walk around inside one, then use **L** or **Locations → Four walks** to change areas. The intervening streets are not modelled.

## Run

Open `GTS7.html` in a desktop browser with WebGL 2, preferably recent Chrome with hardware acceleration. The game has no service, login, compulsory API key, storage permission or network requirement. Downloads and new windows may be blocked in an embedded frame. Open the original HTML outside the preview to export photographs, films or source.

- Walk with WASD, run with Shift, look by dragging. Turn with Left/Right. Double-click the scene for mouse capture when supported. Press V to change perspective. Use the on-screen stick on a phone.
- **L:** Four walks. **M:** local map. **Esc:** chapters and settings. **T:** weather. **N:** sound. **P:** photo mode. **Enter/Space:** shutter. **E:** interact. On the map, click a numbered point or its name to move there. The dotted line marks a route tested on foot.

## Four walks

- **Oxford Street at Christmas · W1.** Evening shoppers, lit shop windows and reflections under the stars. Walk from the department store to Oxford Circus. Look for the gold diamonds on your map and the ribboned parcels outside the Christmas Shop, Lumière and Oxford Toy Co. Walk up and press **E**, or tap the collection prompt. Nothing is timed.
- **King’s Cross · N1C.** Walk across the square under the station clock, go inside the train sheds, find the vaulted Western Concourse and look back towards St Pancras. The station clocks and departure boards share the game clock; the services are fictional.
- **Old Street · EC1.** Start by the Underground entrance, then follow the route around the station canopy, the illuminated screens and the Bézier towers. Try the view along City Road and the rain preset.
- **Primrose Hill · NW1.** Start at the summit, take the path downhill or find the benches in the western grove. Use the panorama table to pick out the City, St Paul’s, the Shard, BT Tower and the Eye.
- **Your own print.** Take one photograph on each walk when its landmark name appears in the camera. Reopen **Four walks → Save print** to download your four pictures as a single JPEG. Pictures stay on your device. The album resets when you reload.

## Thames chapters

- **Westminster after rain.** Walk west past the Palace to Westminster station, St Margaret’s and Parliament Square, or cross to the South Bank and follow the river to the Eye. Press E by the main road to ride a bus. V switches between the top deck and the following camera. Photograph the clock tower, the Eye and the Abbey. Look towards a landmark, press P, then V for a selfie or leave it on the outward-facing lens. The map tracks your three postcards for this visit.
- **Lost London.** Follow Bridge Row through Nonsuch House in about 1630. Open H for the field book: visit three sites on foot, then choose ‘Ride the tide’ to see the fourth from the river. Or press E to visit the west landing, then E to board. V follows the wherry through the arch and rises for a view of the bridge from downstream. E takes you back to the street. This is a reconstruction with documented and imagined details marked separately.
- **The last boat.** Deliver a film reel to *Emberwing* before 21:00. Run straight towards the courier (W + Shift), press E to collect, follow the gangway down and press E to board RIB 07. You have 48 seconds **from collection**. W accelerates, A/D steer, S slows; on touch, hold Go and steer. Pass the nine markers. Hitting a pier or bank costs 1.5 seconds; a good line through the central arch earns a second. V gives a helm view. The final approach and handover are staged. Stay on the water for photos or press R to try again and beat your session best.
- The live storm includes lightning. Turn flashes off in Settings. Sound is synthesised locally and can be muted with N. Progress is per session; save a photograph or film before closing.

## Source

For development, use the repository or extract the in-game source ZIP. Run these commands from the project root (the parent of `london/`) using Node.js 22 or newer:

```
npm install
npm run build
npm test
```

`npm run build` recreates `london/build/GTS7.html`. `npm run preview` builds the lighter `london/work/live.html`. No asset generators or map downloads are needed. Tests use Chrome; set `CHROME` to its executable path outside macOS. Use a WebGL 2 implementation with hardware acceleration.

- `npm test` checks both directions of the walks, camera clearance, collecting all three gifts, the bus, historical walk, timed launch, district switching and the four-picture print.
- `npm run test:release` checks the full file on desktop, in a sandboxed preview and in phone emulation. Test captures and exported files go to `london/work/`.
- `node london/tools/shoot.mjs opening eye square station lost night` takes in-engine stills. For the four other areas, run `node london/tools/test-walks.mjs` after building a preview.
- The playable areas live in `london/src/`. Start with `main.mjs` for the render loop, `sim.mjs` for traversal and `walks.mjs` for the four districts. `oxford.mjs`, `kings.mjs`, `old.mjs` and `hill.mjs` build their individual scenes. The survey, meshes, environment maps, type and textures are in `london/assets/`.


## Geography, assets and limits

Coordinates are local metres, Y up. At the reference latitude, E = (longitude + 0.12455) × 69435, S = (51.5009622 − latitude) × 111257. Rotate by −0.0548 radians into the bridge frame. Elizabeth Tower is near (0,29) and the London Eye near (323,−283). `london/tools/district.py` is the offline pipeline. `borough.bin` is zlib-compressed survey JSON and is also exportable as JSON in Settings. It comprises building footprints and tags with estimated heights and styles where missing, street and green-space polygons, selected point features and simplified bank vertices.

`walks.bin` holds the four other areas in the same compressed format, each with its own origin and rotation. To inspect the merged database in-game, use **Settings → Survey data**. To rebuild the four tiles, run `python3 london/tools/routesSurvey.py` followed by `python3 london/tools/walksBake.py` with the dependencies and input below. The walkable terrain on Primrose Hill is sculpted and its distant city is deliberately compressed. Each walk depicts a different season. Oxford Street is an imagined December rush, combining measured streets with a pre-pedestrianisation bus corridor, invented window displays and a mixture of real and fictional shop names. It is not a current shopping or transit guide.

The map is based on © OpenStreetMap contributors, ODbL 1.0, from the OSM map API and Geofabrik Greater London extract of 17 December 2026. The extracted and transformed geographic database is available under the same ODbL 1.0. See https://www.openstreetmap.org/copyright , https://opendatacommons.org/licenses/odbl/1-0/ and https://download.geofabrik.de/europe/united-kingdom/england/greater-london.html . For a fresh export, supply the Greater London `.osm.pbf` in `london/work/greater.osm.pbf` and install osmium and shapely. The original local XML survey rectangle was `-0.1290,51.4972,-0.1150,51.5044`. Geometry beyond the playable banks gives context, not a full walkable London or navigational guidance. The street grades, shoreline, piers, distances outside this frame, facades, dress, vehicle paths, weather and historical architecture are approximations. No Google imagery or private geographic credentials are distributed. Official Google Maps links display current reality outside the game, not historic imagery.

- Original geometry, materials and procedural artwork; CC0 human base/garments: see `london/tools/people-credits.md` for MakeHuman source data, licences and rebake instructions.
- Poly Haven, https://polyhaven.com/license (CC0): industrial_sunset_puresky, kloofendal_38d_partly_cloudy_puresky, asphalt_01, concrete_pavement_02, grass_ground. These inputs are resized, regraded and repacked with synthetic noise and micro-detail. Optional generation tools are included for study; not all original authoring downloads are redistributed.
- Font licences are in `london/assets/`. Three.js is MIT; the licence is in the in-game credits and the installed package. No copied game assets or footage from the reference are shipped. Referenced civic and commercial names identify places; no affiliation is implied.
