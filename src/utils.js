// src/utils.js
export function parseYouTubeId(urlOrId) {
  // Normalizes different YouTube URL formats into one video id
  // so the rest of the app can work with a single input shape.

  if (!urlOrId) return null;

  // direct id
  if (/^[a-zA-Z0-9_-]{11}$/.test(urlOrId)) return urlOrId;

  try {

    const url = new URL(urlOrId); // convert string into url object

    if (url.hostname.includes("youtu.be")) { // if it is short url

      return url.pathname.slice(1);

    }
    if (url.searchParams.has("v")) { // if it is full url

      return url.searchParams.get("v");

    }

    const parts = url.pathname.split("/");
    return parts.pop() || null;

  }
  catch (e) {

    // fallback: maybe user typed the id
    if (/^[a-zA-Z0-9_-]{11}$/.test(urlOrId)) return urlOrId;
    return null;

  }
}
