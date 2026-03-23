import { useState } from "react";

export default function ReportCard({ report }) {
  const [status, setStatus] = useState(report.status || "pending");

  const handleResolve = async () => {
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/admin/reports/${report.id}/resolve`,
        { method: "POST" }
      );

      if (res.ok) {
        setStatus("resolved");
      }
    } catch (err) {
      console.error("Error resolving report:", err);
    }
  };

  const handleDismiss = async () => {
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BACKEND_URL}/admin/reports/${report.id}/dismiss`,
        { method: "POST" }
      );

      if (res.ok) {
        setStatus("dismissed");
      }
    } catch (err) {
      console.error("Error dismissing report:", err);
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg p-4 shadow">
      {/* Header */}
      <div className="flex justify-between items-center mb-2">
        <h2 className="font-semibold">
          Report #{report.id}
        </h2>
        <span
          className={`text-xs px-2 py-1 rounded ${
            status === "pending"
              ? "bg-yellow-500 text-black"
              : status === "resolved"
              ? "bg-green-600"
              : "bg-red-600"
          }`}
        >
          {status}
        </span>
      </div>

      {/* Content */}
      <div className="text-sm space-y-1">
        <p>
          <span className="text-gray-400">Reported User:</span>{" "}
          {report.user?.username || "N/A"}
        </p>
        <p>
          <span className="text-gray-400">Reason:</span> {report.reason}
        </p>
        {report.description && (
          <p>
            <span className="text-gray-400">Details:</span>{" "}
            {report.description}
          </p>
        )}
        <p className="text-gray-500 text-xs">
          {new Date(report.createdAt).toLocaleString()}
        </p>
      </div>

      {/* Actions */}
      {status === "pending" && (
        <div className="flex gap-2 mt-4">
          <button
            onClick={handleResolve}
            className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-sm"
          >
            Resolve
          </button>
          <button
            onClick={handleDismiss}
            className="bg-red-600 hover:bg-red-700 px-3 py-1 rounded text-sm"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
