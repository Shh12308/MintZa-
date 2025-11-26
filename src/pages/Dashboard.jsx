export default function Dashboard() {
  return (
    <div className="p-6 text-white bg-gray-900 min-h-screen">
      <h1 className="text-3xl font-bold mb-6">Admin Control Center</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

        <a href="/live-messages" className="p-5 bg-gray-800 rounded-lg hover:bg-gray-700">
          <h2 className="text-xl font-bold">Live Messages</h2>
          <p>Watch user messages in real time (anonymous)</p>
        </a>

        <a href="/call-recordings" className="p-5 bg-gray-800 rounded-lg hover:bg-gray-700">
          <h2 className="text-xl font-bold">Call Recordings</h2>
          <p>View recorded voice + video calls</p>
        </a>

        <a href="/reports" className="p-5 bg-gray-800 rounded-lg hover:bg-gray-700">
          <h2 className="text-xl font-bold">Reports</h2>
          <p>Review user-submitted reports</p>
        </a>

        <a href="/audit-logs" className="p-5 bg-gray-800 rounded-lg hover:bg-gray-700">
          <h2 className="text-xl font-bold">Audit Logs</h2>
          <p>All admin activity is tracked</p>
        </a>

      </div>
    </div>
  );
}
