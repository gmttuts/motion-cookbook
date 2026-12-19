# Map data · Dữ liệu bản đồ

The outline in `index.html` is drawn from Natural Earth, which is in the public domain.
Đường viền trong `index.html` lấy từ Natural Earth, dữ liệu thuộc phạm vi công cộng.

- Source: Natural Earth 1:10m Cultural Vectors, release v5.1.2
  (https://github.com/nvkelso/natural-earth-vector, tag v5.1.2, commit f1890d9f152c896d250a77557a5751a93d494776).
  - `geojson/ne_10m_admin_0_countries_vnm.geojson`: admin-0 countries from Vietnam's point of view (git blob cb9139ca).
  - `geojson/ne_10m_admin_0_disputed_areas.geojson`: admin-0 disputed areas (git blob 20866d16).
- Licence: public domain (https://www.naturalearthdata.com/about/terms-of-use/). No credit is required; the demo shows "Map: Natural Earth" anyway.

## Processing

1. Vietnam: the feature with `ADM0_A3 = "VNM"` from the Vietnam point-of-view layer. Its largest polygon is the mainland
   (3,510 vertices). Other polygons of at least 0.001 square degrees are kept as coastal islands (23, e.g. Phú Quốc,
   Côn Đảo, Cát Bà); smaller ones are under a pixel at this scale and are dropped. River-mouth islands within 8 px of the
   mainland are drawn as fill only, so they read as part of the land.
2. Quần đảo Hoàng Sa and Quần đảo Trường Sa are drawn as part of Vietnam, in the same colours as the mainland.
   - Natural Earth's default layers tag the Paracel Islands as administered by China and the Spratly Islands as
     indeterminate; its Vietnam point-of-view layer includes 7 of the Hoàng Sa polygons and 12 of the Trường Sa
     polygons in the Vietnam feature.
   - Every polygon of both groups was taken from the disputed-areas layer (`BRK_NAME` "Paracel Is.", 18 polygons;
     "Spratly Is.", 21 polygons) together with the Vietnam layer's own, at their real positions.
   - Each island is far smaller than a pixel, so each is drawn as a dot of radius 3.4 px at its centroid; centroids closer
     than 7 px are merged into one dot (Hoàng Sa: 8 dots, Trường Sa: 14 dots).
   - Labels: "QĐ. Hoàng Sa", "QĐ. Trường Sa" (vi); "Hoang Sa (Paracel) Islands", "Truong Sa (Spratly) Islands" (en).
     The sea is labelled "Biển Đông" (vi) and "East Sea" (en).
3. No other country is drawn.
4. Projection: spherical Mercator, `x = 991.1 + (lon − 102.118655) · π/180 · 3419.92`,
   `y = 70 + (merc(23.366275) − merc(lat)) · 3419.92`, with `merc(lat) = ln(tan(π/4 + lat/2))`. The box spans
   lon 102.12–115.84 E, lat 8.27–23.37 N and is fitted to x 930–1810, y 70–1010 of the 1920×1080 frame.
   `project()` in `index.html` uses the same constants, so a new city only needs its lon/lat.
5. Simplification: Douglas–Peucker at 0.45 px in projected coordinates. The mainland ring is split at its northernmost
   and southernmost vertices into two strokes that both start in the north: the coast (787 points) and the land border
   with the Gulf of Thailand coast (496 points).
