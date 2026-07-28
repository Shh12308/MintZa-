import React from "react";

export default function LoadingSpinner({
  size = 32,
  color = "border-blue-600",
  className = "",
  fullScreen = false,
  text = "",
}) {
  const spinner = (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <div
        className={`rounded-full border-2 ${color} border-t-transparent animate-spin`}
        style={{
          width: size,
          height: size,
        }}
      />
      {text && (
        <p className="mt-3 text-sm text-gray-400">
          {text}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#09090b]">
        {spinner}
      </div>
    );
  }

  return spinner;
}
