# Map tools

Scripts that produced the map geometry embedded in `demo/index.html`. They are not part of the block.

1. Download Natural Earth 1:10m v5.1.2 `ne_10m_admin_0_countries_vnm.geojson` and `ne_10m_admin_0_disputed_areas.geojson` (public domain) into an empty folder.
2. `node project.mjs <countries_vnm.geojson> <disputed_areas.geojson> <map.json>` projects and simplifies them (see `demo/assets/map-vietnam-pins/SOURCE.md` for the constants).
3. `node gen.mjs <map.json> index.template.html <out.html>` writes the demo with the SVG paths filled in.

Hoàng Sa and Trường Sa are drawn and labelled as part of Vietnam; keep that in any change.
