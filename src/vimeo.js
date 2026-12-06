const API_BASE = "https://api.vimeo.com";

function getToken() {
  const token = process.env.VIMEO_ACCESS_TOKEN;
  if (!token) throw new Error("VIMEO_ACCESS_TOKEN is not configured");
  return token;
}

async function api(path, params = {}) {
  const url = new URL(API_BASE + path);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${getToken()}`,
      Accept: "application/vnd.vimeo.*+json;version=3.4"
    },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Vimeo API ${response.status}: ${detail.slice(0, 250)}`);
  }
  return response.json();
}

function isPublic(video) {
  return Boolean(video && video.privacy?.view === "anybody" &&
    typeof video.uri === "string" && /^\/videos\/\d+$/.test(video.uri) &&
    typeof video.name === "string");
}

function runtimeLabel(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return undefined;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const hours = Math.floor(mins / 60);
  const rest = mins % 60;
  return hours ? `${hours}h ${rest}min` : (secs >= 30 ? `${mins + 1}min` : `${mins}min`);
}

function posterFor(video) {
  const sizes = video.pictures?.sizes || [];
  return [...sizes].sort((a, b) => (b.width || 0) - (a.width || 0))[0]?.link;
}

function toMeta(video) {
  const id = video.uri.split("/").pop();
  return {
    id: `vimeo:${id}`,
    type: "movie",
    name: video.name,
    poster: posterFor(video),
    description: video.description || "",
    releaseInfo: video.release_time ? video.release_time.slice(0, 4) : undefined,
    runtime: runtimeLabel(video.duration),
    website: video.link
  };
}

async function searchVideos(query, page = 1) {
  const data = await api("/videos", {
    query, page, per_page: 30, sort: "relevant", direction: "desc",
    fields: "uri,name,description,link,duration,release_time,pictures,privacy"
  });
  return (data.data || []).filter(isPublic).map(toMeta);
}

async function getPublicVideo(id, includeStreams = false) {
  if (!/^\d+$/.test(String(id))) throw new Error("Invalid Vimeo video ID");
  const fields = includeStreams
    ? "uri,name,description,link,duration,release_time,pictures,privacy,play,files"
    : "uri,name,description,link,duration,release_time,pictures,privacy";
  const video = await api(`/videos/${id}`, { fields });
  if (!isPublic(video)) return null;

  let streamUrl = null;
  let streamType = null;
  if (includeStreams) {
    // Only use authorized playback URLs returned by Vimeo; never download-only links.
    const hls = video.play?.hls?.link;
    if (typeof hls === "string" && /^https:\/\//i.test(hls)) {
      streamUrl = hls;
      streamType = "HLS";
    } else {
      const mp4 = (video.files || [])
        .filter(file => file?.type === "video/mp4" &&
          typeof file.link === "string" && /^https:\/\//i.test(file.link))
        .sort((a, b) => (b.height || 0) - (a.height || 0))[0];
      if (mp4) {
        streamUrl = mp4.link;
        streamType = "MP4";
      }
    }
  }
  return { video, streamUrl, streamType };
}

module.exports = { searchVideos, getPublicVideo, toMeta };