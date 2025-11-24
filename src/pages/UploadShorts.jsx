const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

const handleUpload = async () => {
  if (!file) return alert("Please select a file");

  const video = document.createElement("video");
  video.src = URL.createObjectURL(file);
  video.onloadedmetadata = async () => {
    if (video.duration > 60) return alert("Shorts must be 60s or less");

    const formData = new FormData();
    formData.append("short", file);

    try {
      const res = await fetch(`${BACKEND_URL}/api/shorts/upload`, {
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
};
