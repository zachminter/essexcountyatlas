/*
  Draws the basemap's labels (town, street and place names) in Raleway, the
  font the rest of the site uses (see css/site.css). The map's copy is named
  "Atlas Sans": the font's licence (SIL OFL, Reserved Font Name "Raleway")
  asks that converted copies carry a different name.

  Map labels aren't drawn with the browser's fonts: MapLibre needs each font
  as "glyph" files, cut into ranges of 256 characters. Ours are in
  fonts/glyphs/<font name>/<range>.pbf, made from Raleway by atlas/Story/raleway_fonts.py.

  Every map page loads this file with
    <script type="module" src="js/basemap-font.js"></script>
  It waits for each <ml-map> to load, then swaps the basemap's fonts:
  Noto Sans Regular -> Atlas Sans Regular, ... Bold -> Atlas Sans Bold,
  ... Italic -> Atlas Sans Italic. A layer a page adds itself must name one of
  those three fonts in "text-font" (or a Noto Sans one, which is swapped).
*/
const glyphs = new URL("fonts/glyphs/", document.baseURI).href + "{fontstack}/{range}.pbf";

function siteFont(fonts) {
  const name = fonts.join(" ");
  if (/bold/i.test(name)) return ["Atlas Sans Bold"];
  if (/italic/i.test(name)) return ["Atlas Sans Italic"];
  return ["Atlas Sans Regular"];
}

function useSiteFont(map) {
  if (map.getStyle().glyphs !== glyphs) map.setGlyphs(glyphs);
  for (const layer of map.getStyle().layers) {
    const fonts = layer.layout && layer.layout["text-font"];
    if (Array.isArray(fonts) && fonts.every((f) => typeof f === "string") &&
        !fonts[0].startsWith("Atlas Sans")) {
      map.setLayoutProperty(layer.id, "text-font", siteFont(fonts));
    }
  }
}

if (document.querySelector("ml-map")) {
  await customElements.whenDefined("ml-map");
  for (const el of document.querySelectorAll("ml-map")) el.mapReady().then(useSiteFont);
}

// A story (<ml-scrollytelling>) has no mapReady(); wait for its map to exist
// and finish loading, then swap the fonts the same way.
for (const el of document.querySelectorAll("ml-scrollytelling")) {
  customElements.whenDefined("ml-scrollytelling").then(() => {
    const wait = setInterval(() => {
      const map = el.getMap && el.getMap();
      if (!map) return;
      clearInterval(wait);
      // The story adds its own layers after the basemap loads, so check again
      // whenever the style changes (useSiteFont skips layers already done).
      map.on("styledata", () => useSiteFont(map));
      if (map.isStyleLoaded()) useSiteFont(map);
    }, 100);
  });
}
