const BACKEND_URL = import.meta.env.VITE_BACKEND_URL; // use .env

const handleUpload = async () => {
  if (!file) return alert("Please select a file");

  const formData = new FormData();
  formData.append("video", file);
  formData.append("title", title);
  formData.append("description", description);

  try {
    const res = await fetch(`${BACKEND_URL}/api/videos/upload`, {
      method: "POST",
      body: formData
    });
    const data = await res.json();
    if (data.success) alert("Upload successful!");
    else alert("Upload failed: " + data.error);
  } catch (err) {
    console.error(err);
    alert("Upload error");
  }
};
