// src/components/GalleryPicker.jsx
import React, { useRef } from "react";

/**
 * Gallery picker that opens native file input; supports images & videos.
 * Returns File object(s) to onPick callback.
 *
 * Use accept param to control type: "image/*,video/*"
 */

export default function GalleryPicker({ multiple = false, accept = "image/*,video/*", onPick, children }) {
  const inputRef = useRef();

  const open = () => inputRef.current && inputRef.current.click();
  const onChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    onPick && onPick(multiple ? files : files[0]);
    e.target.value = "";
  };

  return (
    <>
      <input ref={inputRef} type="file" accept={accept} multiple={multiple} onChange={onChange} className="hidden" />
      <button onClick={open} className="px-3 py-2 bg-gray-800 rounded">
        {children || "Open Gallery"}
      </button>
    </>
  );
}
