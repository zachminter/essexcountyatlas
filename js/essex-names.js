/*
  Keeps the names of Essex County's 22 municipalities on top of the map's
  colours. Everything else in the basemap (streets, parks, other towns' names)
  stays underneath.

  The basemap draws place names in three layers (label_city, label_town,
  label_village). This file takes the 22 Essex names out of those layers and
  draws them again in copies placed above every other layer, in black with a
  white outline so they read on any colour. When the page shows town names of
  its own (a story's capitalised focus-town names, the lineage maps' township
  names, a map's "towns-labels" layer), the copies are hidden while those
  labels are showing, so the map carries one set of names, not two.

  Every map and story page loads it with
    <script type="module" src="js/essex-names.js"></script>
*/
const ESSEX = ["Belleville", "Bloomfield", "Caldwell", "Cedar Grove", "East Orange", "Essex Fells",
  "Fairfield", "Glen Ridge", "Irvington", "Livingston", "Maplewood", "Millburn", "Montclair",
  "Newark", "North Caldwell", "Nutley", "Orange", "Roseland", "South Orange", "Verona",
  "West Caldwell", "West Orange"];
const BASE_LAYERS = ["label_village", "label_town", "label_city"];
const NAME = ["coalesce", ["get", "name_en"], ["get", "name"]];
const PREFIX = "essex-names-";

// Does the page show labels of its own right now?
function pageHasLabels(map) {
  return map.getStyle().layers.some((layer) =>
    layer.type === "symbol" && !layer.id.startsWith(PREFIX) && layer.source !== "openmaptiles" &&
    map.getLayoutProperty(layer.id, "visibility") !== "none");
}

function setUp(map) {
  const style = map.getStyle();
  const base = BASE_LAYERS.map((id) => style.layers.find((l) => l.id === id)).filter(Boolean);
  if (!base.length || map.getLayer(PREFIX + base[0].id)) return;

  for (const layer of base) {
    const filter = layer.filter ?? true;
    // The basemap's own layer no longer draws the 22 names...
    map.setFilter(layer.id, ["all", filter, ["!", ["match", NAME, ESSEX, true, false]]]);
    // ...a copy on top draws them instead.
    const copy = { ...layer, id: PREFIX + layer.id, filter: ["all", filter, ["match", NAME, ESSEX, true, false]],
      paint: { ...layer.paint, "text-color": "#111111", "text-halo-color": "rgba(255,255,255,0.95)",
               "text-halo-width": 2, "text-halo-blur": 0 } };
    delete copy.metadata;
    map.addLayer(copy);
  }
  const copies = base.map((l) => PREFIX + l.id);
  const filters = Object.fromEntries(base.map((l) => [PREFIX + l.id, l.filter ?? true]));

  let lastKey = null;
  let busy = false;
  function update() {
    if (busy) return;
    busy = true;
    try {
      // Keep the copies on top (the page may add layers after this ran).
      const ids = map.getStyle().layers.map((l) => l.id);
      const top = ids.slice(-copies.length);
      if (copies.some((id) => !top.includes(id))) for (const id of copies) map.moveLayer(id);

      const hide = pageHasLabels(map);
      if (hide !== lastKey) {
        lastKey = hide;
        for (const id of copies) {
          map.setFilter(id, hide ? ["!", true] : ["all", filters[id], ["match", NAME, ESSEX, true, false]]);
        }
      }
    } catch (err) {
      console.warn("essex-names:", err.message);
    } finally {
      busy = false;
    }
  }
  let timer;
  const soon = () => { clearTimeout(timer); timer = setTimeout(update, 50); };
  map.on("styledata", soon);
  map.on("sourcedata", (e) => { if (e.isSourceLoaded && e.sourceId !== "openmaptiles") soon(); });
  // The page's own labels may finish loading later, and some pages never
  // signal it: also check once a second (cheap; nothing changes if the
  // names are already right).
  map.on("idle", soon);
  setInterval(update, 1000);
  update();
}

// The map may already have fired "load" by the time this runs, so check.
function whenLoaded(map) {
  const wait = setInterval(() => {
    if (!map.isStyleLoaded()) return;
    clearInterval(wait);
    setUp(map);
  }, 100);
}

if (document.querySelector("ml-map")) {
  await customElements.whenDefined("ml-map");
  for (const el of document.querySelectorAll("ml-map")) el.mapReady().then(whenLoaded);
}
for (const el of document.querySelectorAll("ml-scrollytelling")) {
  customElements.whenDefined("ml-scrollytelling").then(() => {
    const wait = setInterval(() => {
      const map = el.getMap && el.getMap();
      if (!map || !map.isStyleLoaded()) return;
      clearInterval(wait);
      setUp(map);
    }, 100);
  });
}
