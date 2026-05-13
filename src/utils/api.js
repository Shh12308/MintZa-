// Backend URL (used by API and Socket)
export const BACKEND = process.env.REACT_APP_BACKEND_URL  || "http://localhost:5000";

// Helper to attach auth headers if a token exists
function authHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Upload media with optional progress callback
export async function uploadMedia(formData, onProgress) {
  const url = `${BACKEND}/api/media/upload`;
  return fetchWithProgress(
    url,
    {
      method: "POST",
      headers: {
        ...authHeaders(),
      },
      body: formData,
    },
    onProgress
  );
}

// Send a message
export async function sendMessage(body) {
  const res = await fetch(`${BACKEND}/api/messages/send`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(body),
  });
  return res.json();
}

// Fetch GIFs from Tenor
export async function fetchTenorGifs(q, limit = 20, key) {
  const apiKey = key || import.meta.env.VITE_TENOR_KEY;
  if (!apiKey) return { results: [] };

  const res = await fetch(
    `https://g.tenor.com/v1/search?q=${encodeURIComponent(q)}&key=${apiKey}&limit=${limit}`
  );
  return res.json();
}

// Search media
export async function searchMedia(params = {}) {
  const query = new URLSearchParams(params).toString();
  const res = await fetch(`${BACKEND}/api/search?${query}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Search request failed");
  }

  return res.json();
}

// Internal helper for uploads with progress
async function fetchWithProgress(url, opts = {}, onProgress) {
  if (!onProgress) {
    const res = await fetch(url, opts);
    return res.json();
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(opts.method || "GET", url);

    const headers = opts.headers || {};
    Object.keys(headers).forEach((k) => xhr.setRequestHeader(k, headers[k]));

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 100);
        onProgress(pct, e.loaded, e.total);
      }
    };

    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText || "{}");
        resolve(json);
      } catch (err) {
        resolve({
          ok: xhr.status >= 200 && xhr.status < 300,
          status: xhr.status,
          text: xhr.responseText,
        });
      }
    };

    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.send(opts.body);
  });
}

// ============================================================
// API OBJECT - Backward compatibility for files that import `api`
// ============================================================
export const api = {
  search: searchMedia,
  upload: uploadMedia,
  sendMessage,
  fetchGifs: fetchTenorGifs,
};
