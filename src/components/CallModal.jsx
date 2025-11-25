import { useState, useEffect, useRef } from "react";

export default function CallModal({ onClose, type }) {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  // UI actions
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(type === "video");
  const [isFrontCamera, setIsFrontCamera] = useState(true);
  const [callStatus, setCallStatus] = useState("Connecting...");

  useEffect(() => {
    // Placeholder for Agora initialization
    setTimeout(() => {
      setCallStatus("Connected");
    }, 1200);

    // Start local camera preview (UI ONLY)
    if (type === "video") {
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = null; // no real camera yet
      }
    }
  }, []);

  const toggleMic = () => setMicEnabled((p) => !p);
  const toggleCam = () => setCamEnabled((p) => !p);
  const switchCamera = () => setIsFrontCamera((p) => !p);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-[999]">
      <div className="bg-gray-900 w-full max-w-md p-4 rounded-xl shadow-xl relative">

        {/* Call Title */}
        <h2 className="text-xl font-bold text-center mb-2">
          {type === "video" ? "Video Call" : "Voice Call"}
        </h2>

        {/* Call Status */}
        <p className="text-center text-gray-400 text-sm mb-4">{callStatus}</p>

        {/* VIDEO MODE */}
        {type === "video" ? (
          <>
            {/* REMOTE VIDEO */}
            <div className="relative w-full h-56 bg-black rounded-lg overflow-hidden mb-3 flex items-center justify-center">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
              <span className="absolute text-gray-600 text-sm">Remote user…</span>
            </div>

            {/* LOCAL VIDEO (small preview) */}
            <div className="absolute top-20 right-8 w-24 h-32 bg-gray-800 border border-gray-700 rounded overflow-hidden shadow-lg">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              />
              {!camEnabled && (
                <div className="absolute inset-0 flex items-center justify-center text-gray-500 text-xs">
                  Camera Off
                </div>
              )}
            </div>
          </>
        ) : (
          /* VOICE MODE — circular avatar placeholder */
          <div className="flex flex-col items-center justify-center my-6">
            <div className="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center">
              <span className="text-gray-500">Voice</span>
            </div>
          </div>
        )}

        {/* CONTROLS */}
        <div className="flex items-center justify-center gap-5 mt-6">

          {/* Mic */}
          <button
            onClick={toggleMic}
            className={`p-3 rounded-full ${
              micEnabled ? "bg-gray-700" : "bg-red-600"
            }`}
          >
            {micEnabled ? "🎤" : "🔇"}
          </button>

          {/* Camera Toggle (Video Calls Only) */}
          {type === "video" && (
            <button
              onClick={toggleCam}
              className={`p-3 rounded-full ${
                camEnabled ? "bg-gray-700" : "bg-red-600"
              }`}
            >
              {camEnabled ? "📷" : "🚫"}
            </button>
          )}

          {/* Switch Camera (Front / Back) */}
          {type === "video" && (
            <button
              onClick={switchCamera}
              className="p-3 rounded-full bg-gray-700"
            >
              🔄
            </button>
          )}

          {/* END CALL */}
          <button
            onClick={onClose}
            className="p-3 rounded-full bg-red-600 text-white text-lg"
          >
            🔴
          </button>
        </div>
      </div>
    </div>
  );
}
