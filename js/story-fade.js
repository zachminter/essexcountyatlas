/*
  Cross-fades the story maps' layers between chapters.

  maplibre-yaml's scrollytelling shows and hides each chapter's layers by
  switching their "visibility" on or off, so the colours change in one frame.
  This file catches those switches on the story's map and turns them into
  fades: a layer being shown fades its opacity up from 0, a layer being
  hidden fades to 0 and is switched off once the fade has finished.

  Each story page loads it with
    <script type="module" src="js/story-fade.js"></script>
  Change FADE_MS to make the fades slower or faster. Readers who ask their
  system for reduced motion get the instant switch.
*/
const FADE_MS = 750;

// The paint properties that set each kind of layer's opacity.
const OPACITY = {
  fill: ["fill-opacity"],
  line: ["line-opacity"],
  circle: ["circle-opacity", "circle-stroke-opacity"],
  symbol: ["text-opacity", "icon-opacity"],
  raster: ["raster-opacity"],
  "fill-extrusion": ["fill-extrusion-opacity"],
};

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

function setUp(map) {
  const original = new Map(); // layer id -> { prop: opacity from the YAML }
  const timers = new Map();   // layer id -> pending "switch off" timer
  const setLayout = map.setLayoutProperty.bind(map);

  const propsOf = (id) => OPACITY[map.getLayer(id)?.type] ?? [];

  function remember(id) {
    if (original.has(id)) return original.get(id);
    const values = {};
    for (const prop of propsOf(id)) values[prop] = map.getPaintProperty(id, prop) ?? 1;
    original.set(id, values);
    return values;
  }

  function setOpacity(id, toOriginal, ms) {
    const values = remember(id);
    for (const prop of propsOf(id)) {
      map.setPaintProperty(id, `${prop}-transition`, { duration: ms, delay: 0 });
      map.setPaintProperty(id, prop, toOriginal ? values[prop] : 0);
    }
  }

  // Layers that start hidden wait at opacity 0, ready to fade in.
  for (const layer of map.getStyle().layers) {
    if (layer.layout?.visibility === "none" && OPACITY[layer.type]) setOpacity(layer.id, false, 0);
  }

  map.setLayoutProperty = (id, prop, value, options) => {
    if (prop !== "visibility" || reduced.matches || !propsOf(id).length) {
      return setLayout(id, prop, value, options);
    }
    clearTimeout(timers.get(id));
    const isOn = map.getLayoutProperty(id, "visibility") !== "none";
    if (value === "none") {
      if (!isOn) return;
      setOpacity(id, false, FADE_MS);
      timers.set(id, setTimeout(() => setLayout(id, "visibility", "none"), FADE_MS));
    } else {
      if (!isOn) {
        setOpacity(id, false, 0);
        setLayout(id, "visibility", "visible", options);
      }
      // Wait one frame so the map draws the layer at 0 before fading it up.
      requestAnimationFrame(() => setOpacity(id, true, FADE_MS));
    }
  };
}

const story = document.querySelector("ml-scrollytelling");
if (story) {
  await customElements.whenDefined("ml-scrollytelling");
  const map = await new Promise((resolve) => {
    const look = () => {
      const m = story.getMap?.();
      if (m && m.isStyleLoaded()) resolve(m);
      else setTimeout(look, 100);
    };
    look();
  });
  setUp(map);
}
