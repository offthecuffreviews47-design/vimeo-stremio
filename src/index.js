const { addonBuilder, serveHTTP } = require("stremio-addon-sdk");
const { searchVideos, getPublicVideo, toMeta } = require("./vimeo");

const categories = [
  { id: "vimeo-popular", name: "Popular on Vimeo", query: "staff picks" },
  { id: "vimeo-animation", name: "Animation", query: "animation short film" },
  { id: "vimeo-documentary", name: "Documentaries", query: "documentary film" },
  { id: "vimeo-short-films", name: "Short Films", query: "short film" },
  { id: "vimeo-nature", name: "Nature", query: "nature film" },
  { id: "vimeo-music", name: "Music Videos", query: "music video" },
  { id: "vimeo-travel", name: "Travel", query: "travel film" },
  { id: "vimeo-sports", name: "Sports", query: "sports film" }
];

const manifest = {
  id: "community.offthecuffreviews.vimeo",
  version: "1.0.0",
  name: "Vimeo Public Videos",
  description: "Discover public Vimeo videos and play eligible authorized MP4/HLS streams.",
  resources: ["catalog", "meta", "stream"],
  types: ["movie"],
  idPrefixes: ["vimeo:"],
  catalogs: [{
    type: "movie",
    id: "vimeo-search",
    name: "Vimeo Search",
    extra: [
      { name: "search", isRequired: false },
      { name: "skip", isRequired: false }
    ]
  }, ...categories.map(category => ({
    type: "movie",
    id: category.id,
    name: category.name,
    extra: [{ name: "skip", isRequired: false }]
  }))]
};

const builder = new addonBuilder(manifest);

builder.defineCatalogHandler(async ({ id, extra = {} }) => {
  try {
    const skip = Math.max(0, Number.parseInt(extra.skip || "0", 10) || 0);
    const page = Math.floor(skip / 30) + 1;
    const category = categories.find(item => item.id === id);
    const query = String(extra.search || category?.query || "").trim();
    if (!query) return { metas: [] };
    return { metas: await searchVideos(query, page) };
  } catch (error) {
    console.error("Vimeo catalog error:", error.message);
    return { metas: [] };
  }
});

builder.defineMetaHandler(async ({ id }) => {
  try {
    const rawId = String(id).replace(/^vimeo:/, "");
    const result = await getPublicVideo(rawId, false);
    return result ? { meta: toMeta(result.video) } : { meta: null };
  } catch (error) {
    console.error("Vimeo metadata error:", error.message);
    return { meta: null };
  }
});

builder.defineStreamHandler(async ({ id }) => {
  try {
    const rawId = String(id).replace(/^vimeo:/, "");
    const result = await getPublicVideo(rawId, true);
    if (!result?.streamUrl) return { streams: [] };
    return {
      streams: [{
        name: `Vimeo ${result.streamType}`,
        title: `Public Vimeo video • ${result.streamType}`,
        url: result.streamUrl
      }]
    };
  } catch (error) {
    console.error("Vimeo stream error:", error.message);
    return { streams: [] };
  }
});

const port = Number(process.env.PORT || 7000);
serveHTTP(builder.getInterface(), { port });
console.log(`Vimeo Stremio addon listening on port ${port}`);