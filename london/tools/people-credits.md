# London Day One — people / asset provenance

The three base resources are `people-kit.bin` (indexed, skinned parts), `peopleWardrobe.webp` (sRGB wardrobe, faces, hair and shoes with cutout coverage), and `peopleFolds.webp` (linear tangent-space detail). No runtime requests or extra loaders. `iconsA.mjs`, `iconsB.mjs` and `nightCast.mjs` add original procedural costume, face, uniform and accessory geometry. The six `player-*.webp` portraits are renders of those in-game characters. The five historical personalities are fictional caricatures, not photos, scans or voice performances.

## Source assets — CC0 1.0 Universal

- [MakeHuman Community](https://www.makehumancommunity.org/), [pinned source data](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data): `3dobjs/base.obj` (hm08), `rigs/default_weights.mhw`, `targets/macrodetails` young male/female (African, Asian and Caucasian), older male/female (Caucasian) and young male maxmuscle-averageweight. The geometry and target headers explicitly record the September 2020 CC0 release; the default weights declare CC0. Original target work Manuel Bastioni (2014); credits Data Collection AB, Joel Palmius and Jonas Hauquier (2020–21).
- [MakeHuman system assets, CC0 pack](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html), [download](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip), SHA-256 `b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107`. Credits Data Collection AB, Joel Palmius, Jonas Hauquier and the MakeHuman team. Used fitting data, surfaces and/or meshes: `male_casualsuit01`, `male_casualsuit03`, `male_casualsuit05`, `male_elegantsuit01`, `shoes04`, `shoes05`, `short01`, `short02`, `short04`, `bob01`, `bob02`, `afro01`, `ponytail01`, `eyebrow004`, low-poly eyes, brown eye map and young Caucasian/African male/female skin maps.
- [CC0 1.0 dedication and legal text](https://creativecommons.org/publicdomain/zero/1.0/legalcode). These are derivatives of the CC0 **data**, not the MakeHuman application. No MakeHuman program code, game footage, third-party game characters, or motion clips are embedded.

## Changes and rebuild

Custom fitting of the civilian garments and faces, extended jacket with separately draped hem, articulated hands, shoe fitting, dyed and normal-mapped fabric, atlas baking, compact 16-joint rig, mesh simplification and packing. New sweater insert, bags, scarves and beanies. Idle, walking, running, contact IK, shading and crowd renderer are implemented for this project in `src/people.mjs`.

The committed runtime files suffice to play. For an optional offline bake after obtaining the sources, run from `london/` with Python 3.11+, NumPy, SciPy and Pillow (WebP support):

```
python3 tools/people-bake.py --fetch --maps
python3 tools/people-bake.py
```

Only `--fetch` downloads sources (via curl, about 290 MB); its cache is `work/people/`. The first command makes the two atlases, the second the binary. No dependency or shared build-script edits required. The `.bin` begins with a little-endian uint32 length and a padded JSON table of `[vertices, triangles, byte offset]` for each part and LOD, followed by packed 22-byte vertices and uint16 indices. The decoder and bake script document the corresponding bind pose.
