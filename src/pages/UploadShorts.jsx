const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

const handleUpload = async (file, title) => {
  if (!file) return alert("Please select a file");
  if (!title) return alert("Please add a title");

  const video = document.createElement("video");
  video.src = URL.createObjectURL(file);

  video.onloadedmetadata = async () => {
    if (video.duration > 60)
      return alert("Shorts must be 60 seconds or less");

    try {
      // Step 1: Request presigned S3 URL from backend
      const presignedRes = await fetch(`${BACKEND_URL}/api/s3-upload-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, filetype: file.type }),
      });
      const { url, key } = await presignedRes.json();

      // Step 2: Upload the file directly to S3
      await fetch(url, { method: "PUT", body: file, headers: { "Content-Type": file.type } });

      // Step 3: Save metadata to backend
      const metadataRes = await fetch(`${BACKEND_URL}/api/shorts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          src: `https://your-bucket.s3.amazonaws.com/${key}`,
          thumbnail: `https://your-bucket.s3.amazonaws.com/thumbnails/${key}.jpg`, // generate via backend/Lambda
        }),
      });

      const data = await metadataRes.json();
      if (data.success) alert("Upload successful!");
      else alert("Upload failed: " + data.error);
    } catch (err) {
      console.error(err);
      alert("Upload error");
    }
  };
};
