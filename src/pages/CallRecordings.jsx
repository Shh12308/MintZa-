import { useEffect, useState } from "react";
import CallRecordingCard from "../components/CallRecordingCard";

export default function CallRecordings() {
  const [calls, setCalls] = useState([]);

  useEffect(() => {
    fetch(process.env.REACT_APP_BACKEND_URL + "/admin/call-recordings")
      .then((r) => r.json())
      .then((data) => setCalls(data.calls));
  }, []);

  return (
    <div className="p-6 bg-gray-900 text-white min-h-screen">
      <h1 className="text-2xl font-bold mb-4">Call Recordings</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {calls.map((call) => (
          <CallRecordingCard key={call.id} call={call} />
        ))}
      </div>
    </div>
  );
}
