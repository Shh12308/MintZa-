// ==========================================
// API CONFIG
// ==========================================

// Supports BOTH Vite and CRA
export const BACKEND =
  import.meta?.env?.VITE_BACKEND_URL ||
  process.env.REACT_APP_BACKEND_URL ||
  "http://localhost:5000";

// ==========================================
// AUTH HELPERS
// ==========================================

function authHeaders() {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ==========================================
// CORE SAFE FETCH (NO CRASH / NO FREEZE)
// ==========================================

async function safeFetch(url, options = {}) {
  try {
    const res = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
        ...(options.headers || {}),
      },
      credentials: "include",
      ...options,
    });

    if (!res.ok) {
      console.error(`API error: ${res.status}`);
      return null;
    }

    return await res.json();
  } catch (err) {
    console.error("Fetch failed:", err);
    return null;
  }
}

// ==========================================
// VIDEOS
// ==========================================

export async function getVideos(filter = "Recommended") {
  return safeFetch(`${BACKEND}/api/videos?filter=${filter}`);
}

export async function filterVideos(category) {
  return safeFetch(`${BACKEND}/api/videos?category=${category}`);
}

export async function searchVideos(query) {
  return safeFetch(
    `${BACKEND}/api/search?q=${encodeURIComponent(query)}`
  );
}

export async function hideVideo(videoId) {
  return safeFetch(`${BACKEND}/api/videos/${videoId}/hide`, {
    method: "POST",
  });
}

// ==========================================
// USERS
// ==========================================

export async function getCurrentUser() {
  return safeFetch(`${BACKEND}/api/users/me`);
}

export async function blockUser(userId) {
  return safeFetch(`${BACKEND}/api/users/${userId}/block`, {
    method: "POST",
  });
}

// ==========================================
// HISTORY
// ==========================================

export async function addHistory(videoId) {
  return safeFetch(`${BACKEND}/api/history`, {
    method: "POST",
    body: JSON.stringify({ videoId }),
  });
}

// ==========================================
// MESSAGES
// ==========================================

export async function sendMessage(body) {
  return safeFetch(`${BACKEND}/api/messages/send`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// ==========================================
// MEDIA UPLOAD (WITH PROGRESS)
// ==========================================

export async function uploadMedia(formData, onProgress) {
  const url = `${BACKEND}/api/media/upload`;

  if (!onProgress) {
    return fetch(url, {
      method: "POST",
      headers: {
        ...authHeaders(), // DO NOT set Content-Type for FormData
      },
      body: formData,
    }).then((res) => res.json());
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);

    const headers = authHeaders();
    Object.keys(headers).forEach((k) =>
      xhr.setRequestHeader(k, headers[k])
    );

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 100);
        onProgress(pct, e.loaded, e.total);
      }
    };

    xhr.onload = () => {
      try {
        resolve(JSON.parse(xhr.responseText || "{}"));
      } catch {
        resolve({ ok: false });
      }
    };

    xhr.onerror = () => reject(new Error("Upload failed"));

    xhr.send(formData);
  });
}

// ==========================================
// TENOR GIFS
// ==========================================

export async function fetchTenorGifs(q, limit = 20) {
  const key =
    import.meta?.env?.VITE_TENOR_KEY ||
    process.env.REACT_APP_TENOR_KEY;

  if (!key) return { results: [] };

  return safeFetch(
    `https://g.tenor.com/v1/search?q=${encodeURIComponent(
      q
    )}&key=${key}&limit=${limit}`
  );
}
