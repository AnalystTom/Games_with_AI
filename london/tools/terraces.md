# Parliament Square and Great George Street

`src/terraces.mjs` is a synchronous Three r169 scene module; `ctx.tex('terraces')`
is its only texture request. `terracesOmit` is the list of **way** IDs that
would otherwise be extruded by the borough. Pass `terracesBlocks` to the
walk grid independently of the rendering LOD. Call the returned update with
`{camera, night}`. No fetches, generated canvases, loaders or per-frame mesh
construction.

## Survey

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
ODbL 1.0. `work/w` is the local OSM XML; the 17 December 2026 Geofabrik
Greater London PBF extends the tree survey beyond its western limit. With
`E = (lon + .12455) * 69435`, `S = (51.5009622 - lat) * 111257`, rotate
`(E,S)` by −0.0548 radians to get `(x,z)` in metres. This is the forward
transform of `city.mjs:inverse`. Coordinates are rounded to centimetres
(decimetres for distant trees). Rings are simplified by ≤0.4 m, retaining
party-wall joins. The three multipolygons each have **one closed outer**:

| Building | Relation | Outer way | Open courts in roof |
| --- | ---: | ---: | ---: |
| Government Offices Great George Street (Treasury and HMRC) | 78284 | 139726525 | 8 |
| Foreign Office and India Office | 78291 | 367699480 | 4 |
| Queen Elizabeth II Centre | 8244903 | 26596513 | 1 |

These are not three additional extrusions of existing buildings. Their outer
ways have no building tag. HMRC and Treasury are **one** building. Mapped
parts 1172590369/70 and 1172590373/74 locate the paired cupolas. The central
circle is a mapped inner way (1486317428), not a disc on a flat roof.
Collision follows the exteriors: internal light courts are not public routes.
The high link W547238381 has four pier footprints rather than a solid barrier
across King Charles Street; openings and their vertical profiles are estimates.

Other references include Middlesex Guildhall W39811548, RICS W86101218,
1 Great George Street W31116957, 1 Parliament Street W114715680 (including
its corner drum W547238394), W46138969 and W547238401–404, the Red Lion
W547238388, and Richmond House W31117518. Bridge Street POIs 267432002 and
544456206 locate the tavern and gift shop. The survey script lists every
way, part and railing used. The 73 St James's Park tree positions are from
OSM `natural=tree` nodes, not a backdrop; the renderer suppresses duplicates
within 3.8 m of the borough tree list.

## Reproduction

From the project root, with the existing local tools and on the same Mac:

```sh
PYTHONPATH=london/work/python python3 -B london/tools/terracesSurvey.py
python3 -B london/tools/terracesPaint.py
```

The first writes only `work/terraces/plan.txt`, the plan literal embedded in
the module. If refreshing the map, check the indexed facade runs and new
party walls before replacing that literal. The second uses Pillow, NumPy and
local system fonts to draw the 2048 × 1920 pattern book and replace only
`assets/terraces.webp` after checking its size. No photographic source tiles.
The WebP alpha stores glazing, lamp and cut-out information, **not** blended
opacity. Keep sRGB decoding and the default texture Y flip.

## Inspection notes

The local isolated lab used the district, outdoor lighting, lens, palace,
square, trees, street furniture, river frontage and analytic vehicle fleet.
The westbound top-deck check was `(−34,3.54,4.82)` looking at
`(−150,3.54,4.82)`, 66.5° vertical FOV, 1280 × 800. Also inspected the
corresponding chase, a second seat position after rain, blue hour, both
sides of the square from `(−155,1.8,45)`, the shopfronts, gate and roofs.
No shared game build is needed to inspect the module.

- 498,154 bytes of WebP. 15 merged meshes, 111,030 indexed triangles across
  **all** layers, one shared material. The two detail cutoffs are 267 and
  52 metres from each layer's bounds; the distant fabric is 36,948 triangles.
  The requested westbound view submitted 12 terrace batches / 87,142
  triangles in the primary view, excluding shadow and mirror passes.
- 13 omitted borough ways and 42 valid 2D collision rings. No positive-area
  intersections between the building outlines, the retained local massing,
  or square/court blockers. The four borough trees inside the Treasury
  outline are in open courts. King Charles Street remains traversable.
- Storey counts and materials inform the design where tagged. Heights,
  individual window rhythms, signage, carved decoration, lighting, roof
  profiles and tree forms are artistic interpretations, not measured
  elevations. Windows suggest rooms, not playable interiors. The original
  default width of Little George Street put about 29 m² of road beneath the
  surveyed RICS outline. The district compiler now clips just this inferred
  carriageway to leave an estimated 1.64 m footway beside the wall. The
  survey centreline and building outline are unchanged. Ground elevation
  follows the rendered kerb, not the former symmetric width estimate.
