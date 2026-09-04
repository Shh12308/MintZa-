// Backend URL (used by API and Socket)
export const BACKEND = "https://quick-production-b60d.up.railway.app";

function authHeaders() {
  const token = localStorage.getItem("mintza_token"); // ✅ FIXED
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// ==================== MUSIC ====================

export async function getTracks() {
  const res = await fetch(`${BACKEND}/api/music/tracks`, {
    headers: authHeaders(),
  });

  if (!res.ok) throw new Error("Failed to fetch tracks");
  return res.json();
}

export function getStreamUrl(id) {
  return `${BACKEND}/api/music/stream/${id}`;
}

// ==================== AGORA ====================
// ==================== AGORA ====================

export async function getAgoraToken(channelName) {
  const authToken = localStorage.getItem("mintza_token");

  console.log("🔥 AGORA TOKEN REQUEST START");
  console.log("Backend:", BACKEND);
  console.log("Channel:", channelName);
  console.log("Auth token exists:", !!authToken);

  if (!channelName) {
    throw new Error("Agora channel name is missing");
  }

  if (!authToken) {
    throw new Error("User is not authenticated");
  }

  const url = `${BACKEND}/api/agora/token`;

  console.log("➡️ POST:", url);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        channelName: String(channelName),
      }),
    });

    console.log("⬅️ Agora backend status:", res.status);

    const text = await res.text();

    console.log("⬅️ Agora backend response:", text);

    if (!res.ok) {
      throw new Error(
        `Agora token request failed: ${res.status} ${text}`
      );
    }

    const data = JSON.parse(text);

    if (!data.token) {
      throw new Error("Backend returned no Agora token");
    }

    if (!data.appId) {
      throw new Error("Backend returned no Agora appId");
    }

    if (!data.uid) {
      throw new Error("Backend returned no Agora uid");
    }

    return data;
  } catch (err) {
    console.error("❌ AGORA TOKEN FETCH FAILED:", err);
    throw err;
  }
}
// ==================== MEDIA ====================

export async function uploadMedia(formData, onProgress) {
  return fetchWithProgress(
    `${BACKEND}/api/media/upload`,
    {
      method: "POST",
      headers: authHeaders(), // Don't set Content-Type for FormData
      body: formData,
    },
    onProgress
  );
}

// ==================== MESSAGES ====================

export async function sendMessage(body) {
  const res = await fetch(`${BACKEND}/api/messages/send`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) throw new Error("Failed to send message");
  return res.json();
}

// ==================== PRODUCTS & ORDERS ====================
// (Added for Browse, Sell, Cart, and Seller Dashboard)

/**
 * Fetch products with optional filters (search, type)
 */
export async function getProducts(params = {}) {
  const queryString = new URLSearchParams(params).toString();
  const url = `${BACKEND}/api/products${queryString ? `?${queryString}` : ""}`;

  const res = await fetch(url, {
    headers: authHeaders(),
  });

  if (!res.ok) throw new Error("Failed to fetch products");
  return res.json();
}

/**
 * Create a new product (Sell Page)
 * @param {FormData} formData - Form data including files
 * @param {Function} onProgress - Progress callback
 */
export async function createProduct(formData, onProgress) {
  return fetchWithProgress(
    `${BACKEND}/api/products`,
    {
      method: "POST",
      headers: authHeaders(), // Note: fetchWithProgress handles FormData content-type automatically via XHR
      body: formData,
    },
    onProgress
  );
}

/**
 * Checkout cart (Create Order)
 * @param {Array} cartItems - Array of { productId, quantity }
 */

// ==================== PROFILE & CONTENT ====================

export async function getProfile() {
  const res = await fetch(`${BACKEND}/api/users/me`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch profile");
  return res.json();
}

export async function updateProfile(data) {
  const res = await fetch(`${BACKEND}/api/users/me`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update profile");
  return res.json();
}

export async function uploadProfilePic(file) {
  const formData = new FormData();
  formData.append("avatar", file);
  
  const res = await fetch(`${BACKEND}/api/users/me/avatar`, {
    method: "POST",
    headers: authHeaders(), // fetch automatically sets the correct multipart boundary here
    body: formData,
  });
  if (!res.ok) throw new Error("Failed to upload profile picture");
  return res.json();
}

export async function uploadCoverPhoto(file) {
  const formData = new FormData();
  formData.append("cover", file);
  
  const res = await fetch(`${BACKEND}/api/users/me/cover`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });
  if (!res.ok) throw new Error("Failed to upload cover photo");
  return res.json();
}

export async function getMyVideos() {
  const res = await fetch(`${BACKEND}/api/users/me/videos`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch videos");
  return res.json();
}

export async function getMyShorts() {
  const res = await fetch(`${BACKEND}/api/users/me/shorts`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch shorts");
  return res.json();
}

export async function checkout(cartItems) {
  const res = await fetch(`${BACKEND}/api/orders/checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify({ items: cartItems }),
  });

  if (!res.ok) throw new Error("Checkout failed");
  return res.json();
}

/**
 * Fetch orders for the logged-in seller
 * @param {string} status - Filter by 'all', 'pending', 'shipped', 'completed'
 */
export async function getSellerOrders(status = "all") {
  const res = await fetch(`${BACKEND}/api/seller/orders?status=${status}`, {
    headers: authHeaders(),
  });

  if (!res.ok) throw new Error("Failed to fetch seller orders");
  return res.json();
}

/**
 * Update order status (Mark as Shipped or Completed)
 * @param {number} id - Order ID
 * @param {object} data - { status: string, tracking_number?: string }
 */

// ==================== EXPLORE ====================

export async function getExploreVideos() {
  const res = await fetch(`${BACKEND}/api/videos/explore?limit=20`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch videos");
  return res.json();
}

export async function getExploreShorts() {
  const res = await fetch(`${BACKEND}/api/shorts/explore?limit=20`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch shorts");
  return res.json();
}

export async function getExploreUsers() {
  const res = await fetch(`${BACKEND}/api/users/explore?limit=20`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch users");
  return res.json();
}

export async function updateOrderStatus(id, data) {
  const res = await fetch(`${BACKEND}/api/seller/orders/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(data),
  });

  if (!res.ok) throw new Error("Failed to update order status");
  return res.json();
}

// ==================== GIPHY GIFS ====================

export async function fetchGiphyGifs(searchTerm, limit = 20) {
  const apiKey = process.env.REACT_APP_GIPHY_KEY || "kMDqX78LQwjvOg4dzdFS1V3Sij8oSzkJ";

  if (!apiKey) {
    console.warn("REACT_APP_GIPHY_KEY is not configured");
    return { data: [] };
  }

  const url = searchTerm
    ? `https://api.giphy.com/v1/gifs/search?api_key=${apiKey}&q=${encodeURIComponent(
        searchTerm
      )}&limit=${limit}&rating=pg-13&lang=en`
    : `https://api.giphy.com/v1/gifs/trending?api_key=${apiKey}&limit=${limit}&rating=pg-13`;

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`Failed to fetch GIPHY GIFs: ${res.status}`);
  }

  return res.json();
}

// ==================== INTERNAL HELPERS ====================

async function fetchWithProgress(url, opts = {}, onProgress) {
  if (!onProgress) {
    const res = await fetch(url, opts);
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return res.json();
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(opts.method || "GET", url);

    const headers = opts.headers || {};
    Object.entries(headers).forEach(([key, value]) => {
      // XHR automatically handles Content-Type for FormData, 
      // so we only set explicit headers if not a FormData body
      if (!(opts.body instanceof FormData) || key.toLowerCase() !== 'content-type') {
         xhr.setRequestHeader(key, value);
      }
    });

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100), e.loaded, e.total);
      }
    };

    xhr.onload = () => {
      try {
        resolve(JSON.parse(xhr.responseText || "{}"));
      } catch {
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
