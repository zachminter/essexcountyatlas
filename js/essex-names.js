/*
  Keeps the names of Essex County's 22 municipalities on top of the map's
  colours. Everything else in the basemap (streets, parks, other towns' names)
  stays underneath.

  The basemap draws place names in three layers (label_city, label_town,
  label_village). This file takes the 22 Essex names out of those layers and
  draws them again in copies placed above every other layer. If the page
  already shows some town names itself (a story's own capitalised names, or a
  map's "towns-labels" layer), those names are left out of the copies while
  that layer is showing, so no name appears twice.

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

// The page's own name labels: which Essex names they show right now.
function namesShownByPage(map) {
  const shown = new Set();
  for (const layer of map.getStyle().layers) {
    if (layer.type !== "symbol" || layer.id.startsWith(PREFIX) || layer.source === "openmaptiles") continue;
    if (map.getLayoutProperty(layer.id, "visibility") === "none") continue;
    const tf = layer.layout?.["text-field"];
    const props = Array.isArray(tf) && tf[0] === "get" ? [tf[1]] : ["name", "town", "label", "title"];
    for (const f of map.querySourceFeatures(layer.source)) {
      for (const p of props) {
        const v = f.properties?.[p];
        if (typeof v !== "string") continue;
        const n = v.split("\n")[0].replace(/^City of /i, "").trim().toLowerCase();
        const hit = ESSEX.find((e) => e.toLowerCase() === n);
        if (hit) shown.add(hit);
      }
    }
  }
  return shown;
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
    const copy = { ...layer, id: PREFIX + layer.id, filter: ["all", filter, ["match", NAME, ESSEX, true, false]] };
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

      const skip = namesShownByPage(map);
      const names = ESSEX.filter((n) => !skip.has(n));
      const key = names.join("|");
      if (key !== lastKey) {
        lastKey = key;
        for (const id of copies) {
          map.setFilter(id, names.length ? ["all", filters[id], ["match", NAME, names, true, false]] : ["!", true]);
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
