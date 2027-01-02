
## V0.9.6 asset changes

See `v096-model-inventory.json` for actual asset metadata. KAI/NOVA retain original designs with articulated ankle joints and independent running/firing layers. Eighteen drone LOD variants are generated from the existing ENIME meshes. Source: local Blender scripts, original ENIME project assets; no external model or image sources were added. The OSM connector sources are documented separately under `docs/DATA_SOURCES_AND_LICENSES.md`.

## V0.9.9.2 — Aleja package 03

All files are exact owner-supplied originals under `assets/models/`. Procedural PBR materials, no external texture files; weapon modules use Grip/muzzle anchors, fitted plates use WalkFire joint anchors, and Wing/Bastion rotor nodes animate through the existing instanced renderer. LODs preserve hull dimensions. Source and commercial authorization are recorded in ASSET_LICENSES.md; SHA-256 values are in `docs/evidence/v0.9.9.2/summary.json`.

| Model | Triangles | GLB bytes |
| --- | ---: | ---: |
| aleja-bastion | 1424 | 106196 |
| aleja-bastion-lod1 | 928 | 72108 |
| aleja-bastion-lod2 | 560 | 44472 |
| aleja-wing | 1120 | 87376 |
| aleja-wing-lod1 | 752 | 60980 |
| aleja-wing-lod2 | 448 | 37164 |
| aleja-horizon | 5358 | 412660 |
| aleja-kai-plates | 396 | 35416 |
| aleja-nova-plates | 396 | 35424 |
| aleja-weapon-pistol | 396 | 32004 |
| aleja-weapon-reinforced-pistol | 420 | 33884 |
| aleja-weapon-dual-pistol | 528 | 41128 |
| aleja-weapon-triple-pistol | 636 | 48340 |

## V0.9.9.3 owner-supplied HUSARZ models

All eleven production GLBs are exact owner-supplied files. See ASSET_LICENSES.md and V0993_RELEASE.md. The weapons and armor use original procedural materials, geometry and named socket/joint anchors; no embedded animation clips. Existing WalkFire animation, socket flash presentation and rotor systems animate them at runtime.

| Assets | Triangles per model |
| --- | ---: |
| KAI/NOVA fitted plates | 2472 |
| KAI/NOVA pistol and reinforced pistol | 1756 |
| KAI/NOVA dual pistol | 2160 |
| KAI/NOVA triple pistol | 2564 |
| Lipa, Klon, Topola, Kasztan high detail | 7068 |
| Each corresponding low detail | 860 |
| Shared tree library total | 31712 |

## V0.9.9.4 Aleja vegetation 05

- trees.webp, 2048×1536, eight species; understory.webp, 1024×1024, eighteen entries. Combined 1,375,012 bytes; estimated RGBA8 full mip chain 21.3 MiB. Exact source catalog plants.json contains rects, anchors and heights. Each cutout uses two triangles; near trees retain original 04 geometry. Static batches are spatially culled; texture ownership remains in AssetManager.

## V0.9.9.5 — Shared campaign environment

- `campaign-vessels.glb`: 405,072 bytes, 5,932 indexed triangles, 12 meshes (6 per variant), 6 shared materials, no external textures or animation clips. Generated with Blender 5.3.1 by `tools/blender/campaign/vessels.py`. Named variants: WaterTram and MooredBarge.
- Both sectors now consume the same two vegetation atlases. Tree crowns use two crossed layers cropped above the 3D trunk; the secondary layer fades independently at distance. Static 36 m spatial cells share two ref-counted atlas materials and one trunk geometry/material per atlas. Existing 04 tree assets remain historical source resources and are excluded from both mission manifests.
- Shared surfaces: concrete paving (existing promenade WebP, normal and roughness), brick and grass (existing licensed texture channels). Existing lamp, bench, bin, flower trough, post, balustrade and defensive masonry modules are reused.
