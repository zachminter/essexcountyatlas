/*
  Draws the basemap's labels (town, street and place names) in Carlito, the
  free stand-in for Calibri that the rest of the site uses (see css/site.css).

  Map labels aren't drawn with the browser's fonts: MapLibre needs each font
  as "glyph" files, cut into ranges of 256 characters. Ours are in
  fonts/glyphs/<font name>/<range>.pbf, made from the Carlito font files.

  Every map page loads this file with
    <script type="module" src="js/basemap-font.js"></script>
  It waits for each <ml-map> to load, then swaps the basemap's fonts:
  Noto Sans Regular -> Carlito Regular, ... Bold -> Carlito Bold,
  ... Italic -> Carlito Italic. A layer a page adds itself must name one of
  those three Carlito fonts in "text-font".
*/
const glyphs = new URL("fonts/glyphs/", document.baseURI).href + "{fontstack}/{range}.pbf";

function carlito(fonts) {
  const name = fonts.join(" ");
  if (/bold/i.test(name)) return ["Carlito Bold"];
  if (/italic/i.test(name)) return ["Carlito Italic"];
  return ["Carlito Regular"];
}

await customElements.whenDefined("ml-map");
for (const el of document.querySelectorAll("ml-map")) {
  el.mapReady().then((map) => {
    map.setGlyphs(glyphs);
    for (const layer of map.getStyle().layers) {
      const fonts = layer.layout && layer.layout["text-font"];
      if (Array.isArray(fonts) && fonts.every((f) => typeof f === "string")) {
        map.setLayoutProperty(layer.id, "text-font", carlito(fonts));
      }
    }
  });
}
