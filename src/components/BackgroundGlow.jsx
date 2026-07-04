import React from "react";

const BackgroundGlow = React.memo(function BackgroundGlow() {
  return (
    <div className="fixed inset-0 z-[-1] opacity-20 pointer-events-none">
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-[#facc15] rounded-full blur-[120px] mix-blend-screen" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-blue-600 rounded-full blur-[120px] mix-blend-screen" />
    </div>
  );
});

export default BackgroundGlow;
