// ============================================================
// BACKEND
// ============================================================

export const BACKEND =
  "https://quick-production-b60d.up.railway.app";

// ============================================================
// AUTH
// ============================================================

function authHeaders() {
  const token = localStorage.getItem("mintza_token");

  console.log("🔐 Auth token exists:", !!token);

  if (!token) {
    console.warn("⚠️ No mintza_token found in localStorage");
    return {};
  }

  return {
    Authorization: `Bearer ${token}`,
  };
}

// ============================================================
// MUSIC
// ============================================================

export async function getTracks() {
  const url = `${BACKEND}/api/music/tracks`;

  console.log("📡 GET:", url);

  const res = await fetch(url, {
    method: "GET",
    headers: authHeaders(),
  });

  console.log("⬅️ getTracks status:", res.status);

  if (!res.ok) {
    throw new Error("Failed to fetch tracks");
  }

  return res.json();
}

export function getStreamUrl(id) {
  return `${BACKEND}/api/music/stream/${id}`;
}

// ============================================================
// AGORA
// ============================================================

export async function getAgoraToken(channelName) {
  console.log("");
  console.log("========================================");
  console.log("📡 AGORA TOKEN REQUEST");
  console.log("========================================");

  console.log("Backend:", BACKEND);
  console.log("Channel:", channelName);

  if (!channelName) {
    throw new Error("Agora channel name is missing");
  }

  const url = `${BACKEND}/api/agora/token`;

  console.log("➡️ POST:", url);

  const headers = {
    "Content-Type": "application/json",
    ...authHeaders(),
  };

  console.log("➡️ Headers:", {
    hasAuthorization: !!headers.Authorization,
    contentType: headers["Content-Type"],
  });

  const body = {
    channelName: String(channelName),
  };

  console.log("➡️ Body:", body);

  let res;

  try {
    res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  } catch (networkError) {
    console.error("❌ FETCH FAILED");
    console.error(networkError);

    throw new Error(
      `Cannot reach backend: ${networkError.message}`
    );
  }

  console.log("⬅️ Backend HTTP status:", res.status);
  console.log("⬅️ Backend HTTP ok:", res.ok);

  const text = await res.text();

  console.log("⬅️ Backend response:", text);

  if (!res.ok) {
    throw new Error(
      `Agora token request failed: ${res.status} ${text}`
    );
  }

  let data;

  try {
    data = JSON.parse(text);
  } catch (parseError) {
    console.error("❌ Backend did not return JSON:", text);
    throw new Error("Backend returned invalid JSON");
  }

  console.log("✅ Agora credentials received:", {
    appId: data.appId,
    uid: data.uid,
    channelName: data.channelName,
    expiresIn: data.expiresIn,
    hasToken: !!data.token,
  });

  console.log("========================================");
  console.log("");

  if (!data.appId) {
    throw new Error("Backend did not return Agora appId");
  }

  if (!data.token) {
    throw new Error("Backend did not return Agora token");
  }

    if (data.uid === undefined || data.uid === null) {
    throw new Error("Backend did not return Agora uid");
  }

  return data;
}

// ============================================================
// MEDIA
// ============================================================

export async function uploadMedia(formData, onProgress) {
  return fetchWithProgress(
    `${BACKEND}/api/media/upload`,
    {
      method: "POST",
      headers: authHeaders(),
      body: formData,
    },
    onProgress
  );
}

// ============================================================
// MESSAGES
// ============================================================

export async function sendMessage(body) {
  const res = await fetch(
    `${BACKEND}/api/messages/send`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    throw new Error("Failed to send message");
  }

  return res.json();
}

// ============================================================
// PRODUCTS
// ============================================================

export async function getProducts(params = {}) {
  const queryString =
    new URLSearchParams(params).toString();

  const url =
    `${BACKEND}/api/products` +
    (queryString ? `?${queryString}` : "");

  const res = await fetch(url, {
    method: "GET",
    headers: authHeaders(),
  });

  if (!res.ok) {
    throw new Error("Failed to fetch products");
  }

  return res.json();
}

export async function createProduct(
  formData,
  onProgress
) {
  return fetchWithProgress(
    `${BACKEND}/api/products`,
    {
      method: "POST",
      headers: authHeaders(),
      body: formData,
    },
    onProgress
  );
}

// ============================================================
// PROFILE
// ============================================================

export async function getProfile() {
  const res = await fetch(
    `${BACKEND}/api/users/me`,
    {
      method: "GET",
      headers: authHeaders(),
    }
  );

  if (!res.ok) {
    throw new Error("Failed to fetch profile");
  }

  return res.json();
}

export async function updateProfile(data) {
  const res = await fetch(
    `${BACKEND}/api/users/me`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify(data),
    }
  );

  if (!res.ok) {
    throw new Error("Failed to update profile");
  }

  return res.json();
}

export async function uploadProfilePic(file) {
  const formData = new FormData();

  formData.append("avatar", file);

  const res = await fetch(
    `${BACKEND}/api/users/me/avatar`,
    {
      method: "POST",
      headers: authHeaders(),
      body: formData,
    }
  );

  if (!res.ok) {
    throw new Error(
      "Failed to upload profile picture"
    );
  }

  return res.json();
}

export async function uploadCoverPhoto(file) {
  const formData = new FormData();

  formData.append("cover", file);

  const res = await fetch(
    `${BACKEND}/api/users/me/cover`,
    {
      method: "POST",
      headers: authHeaders(),
      body: formData,
    }
  );

  if (!res.ok) {
    throw new Error(
      "Failed to upload cover photo"
    );
  }

  return res.json();
}

export async function getMyVideos() {
  const res = await fetch(
    `${BACKEND}/api/users/me/videos`,
    {
      method: "GET",
      headers: authHeaders(),
    }
  );

  if (!res.ok) {
    throw new Error("Failed to fetch videos");
  }

  return res.json();
}

export async function getMyShorts() {
  const res = await fetch(
    `${BACKEND}/api/users/me/shorts`,
    {
      method: "GET",
      headers: authHeaders(),
    }
  );

  if (!res.ok) {
    throw new Error("Failed to fetch shorts");
  }

  return res.json();
}

// ============================================================
// ORDERS
// ============================================================

export async function checkout(cartItems) {
  const res = await fetch(
    `${BACKEND}/api/orders/checkout`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify({
        items: cartItems,
      }),
    }
  );

  if (!res.ok) {
    throw new Error("Checkout failed");
  }

  return res.json();
}

export async function getSellerOrders(
  status = "all"
) {
  const res = await fetch(
    `${BACKEND}/api/seller/orders?status=${encodeURIComponent(
      status
    )}`,
    {
      method: "GET",
      headers: authHeaders(),
    }
  );

  if (!res.ok) {
    throw new Error(
      "Failed to fetch seller orders"
    );
  }

  return res.json();
}

export async function updateOrderStatus(
  id,
  data
) {
  const res = await fetch(
    `${BACKEND}/api/seller/orders/${id}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify(data),
    }
  );

  if (!res.ok) {
    throw new Error(
      "Failed to update order status"
    );
  }

  return res.json();
}

// ============================================================
// EXPLORE
// ============================================================

export async function getExploreVideos() {
  const res = await fetch(
    `${BACKEND}/api/videos/explore?limit=20`,
    {
      method: "GET",
      headers: authHeaders(),
    }
  );

  if (!res.ok) {
    throw new Error(
      "Failed to fetch videos"
    );
  }

  return res.json();
}

export async function getExploreShorts() {
  const res = await fetch(
    `${BACKEND}/api/shorts/explore?limit=20`,
    {
      method: "GET",
      headers: authHeaders(),
    }
  );

  if (!res.ok) {
    throw new Error(
      "Failed to fetch shorts"
    );
  }

  return res.json();
}

export async function getExploreUsers() {
  const res = await fetch(
    `${BACKEND}/api/users/explore?limit=20`,
    {
      method: "GET",
      headers: authHeaders(),
    }
  );

  if (!res.ok) {
    throw new Error(
      "Failed to fetch users"
    );
  }

  return res.json();
}

// ============================================================
// GIPHY
// ============================================================

export async function fetchGiphyGifs(
  searchTerm,
  limit = 20
) {
  const apiKey =
    process.env.REACT_APP_GIPHY_KEY ||
    "kMDqX78LQwjvOg4dzdFS1V3Sij8oSzkJ";

  if (!apiKey) {
    console.warn(
      "REACT_APP_GIPHY_KEY is not configured"
    );

    return {
      data: [],
    };
  }

  const url = searchTerm
    ? `https://api.giphy.com/v1/gifs/search?api_key=${apiKey}&q=${encodeURIComponent(
        searchTerm
      )}&limit=${limit}&rating=pg-13&lang=en`
    : `https://api.giphy.com/v1/gifs/trending?api_key=${apiKey}&limit=${limit}&rating=pg-13`;

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(
      `Failed to fetch GIPHY GIFs: ${res.status}`
    );
  }

  return res.json();
}

// ============================================================
// INTERNAL UPLOAD HELPER
// ============================================================

async function fetchWithProgress(
  url,
  opts = {},
  onProgress
) {
  if (!onProgress) {
    const res = await fetch(url, opts);

    if (!res.ok) {
      throw new Error(
        `Request failed: ${res.status}`
      );
    }

    return res.json();
  }

  return new Promise(
    (resolve, reject) => {
      const xhr =
        new XMLHttpRequest();

      xhr.open(
        opts.method || "GET",
        url
      );

      const headers =
        opts.headers || {};

      Object.entries(headers).forEach(
        ([key, value]) => {
          if (
            !(
              opts.body instanceof
              FormData
            ) ||
            key.toLowerCase() !==
              "content-type"
          ) {
            xhr.setRequestHeader(
              key,
              value
            );
          }
        }
      );

      xhr.upload.onprogress =
        (event) => {
          if (
            event.lengthComputable
          ) {
            onProgress(
              Math.round(
                (event.loaded /
                  event.total) *
                  100
              ),
              event.loaded,
              event.total
            );
          }
        };

      xhr.onload = () => {
        try {
          resolve(
            JSON.parse(
              xhr.responseText ||
                "{}"
            )
          );
        } catch {
          resolve({
            ok:
              xhr.status >= 200 &&
              xhr.status < 300,
            status: xhr.status,
            text:
              xhr.responseText,
          });
        }
      };

      xhr.onerror = () => {
        reject(
          new Error(
            "Upload failed"
          )
        );
      };

      xhr.send(opts.body);
    }
  );
}
