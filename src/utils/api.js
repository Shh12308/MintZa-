const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

function authHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function uploadMedia(formData, onProgress) {
  const url = `${BACKEND}/api/media/upload`;
  return fetchWithProgress(
    url,
    {
      method: "POST",
      headers: {
        ...authHeaders(), // don't add Content-Type for FormData
      },
      body: formData,
    },
    onProgress
  );
}

export async function sendMessage(body) {
  return fetch(`${BACKEND}/api/messages/send`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(body),
  }).then((r) => r.json());
}

export async function fetchTenorGifs(q, limit = 20, key) {
  const apiKey = key || import.meta.env.VITE_TENOR_KEY;
  if (!apiKey) return { results: [] };

  const res = await fetch(
    `https://g.tenor.com/v1/search?q=${encodeURIComponent(q)}&key=${apiKey}&limit=${limit}`
  );
  return res.json();
}

async function fetchWithProgress(url, opts = {}, onProgress) {
  if (!onProgress) {
    const r = await fetch(url, opts);
    return r.json();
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

// ✅ DEFAULT EXPORT so your imports work
const api = {
  uploadMedia,
  sendMessage,
  fetchTenorGifs,
};

export default api;
