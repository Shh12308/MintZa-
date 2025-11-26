export default function CallRecordingCard({ call }) {
  return (
    <div className="bg-gray-800 p-4 rounded-lg">
      <p className="text-gray-400 text-sm mb-2">
        Chat: {call.chat_code} — {call.call_type.toUpperCase()}
      </p>

      {call.recording_thumbnail_url && (
        <img src={call.recording_thumbnail_url} className="rounded mb-3" />
      )}

      <video controls className="rounded w-full">
        <source src={call.recording_url} />
      </video>

      <p className="text-xs text-gray-500 mt-2">
        {new Date(call.started_at).toLocaleString()}
      </p>
    </div>
  );
}
