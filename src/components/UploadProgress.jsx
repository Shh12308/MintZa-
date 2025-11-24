// src/components/UploadProgress.jsx
import React from "react";

export default function UploadProgress({ progress = 0, status = "Uploading..." }) {
  return (
    <div className="upload-progress fixed bottom-4 left-1/2 transform -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-lg p-3 bg-gray-900/90 rounded-lg text-white shadow-lg">
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm">{status}</div>
        <div className="text-sm font-semibold">{progress}%</div>
      </div>
      <div className="bg-gray-700 h-2 rounded">
        <div style={{ width: `${progress}%` }} className="h-2 bg-green-500 rounded transition-all"></div>
      </div>
    </div>
  );
}
