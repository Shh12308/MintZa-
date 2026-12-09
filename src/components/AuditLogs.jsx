import { useEffect, useState } from "react";
import { BACKEND } from "../utils/api";

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    fetch(`${BACKEND}/admin/audit-logs`)
      .then((r) => r.json())
      .then((data) => setLogs(data.logs));
  }, []);

  return (
    <div className="p-6 bg-gray-900 text-white min-h-screen">
      <h1 className="text-2xl font-bold mb-4">Admin Audit Logs</h1>

      <table className="w-full bg-gray-800 rounded">
        <thead>
          <tr className="text-left">
            <th className="p-2">Admin</th>
            <th className="p-2">Action</th>
            <th className="p-2">Target</th>
            <th className="p-2">When</th>
          </tr>
        </thead>

        <tbody>
          {logs.map((log) => (
            <tr key={log.id} className="border-t border-gray-700">
              <td className="p-2">{log.admin_id}</td>
              <td className="p-2">{log.action}</td>
              <td className="p-2">
                {log.target_table} ({log.target_id})
              </td>
              <td className="p-2 text-gray-400">
                {new Date(log.created_at).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
