import { useEffect, useState, useRef } from "react";
import Chart from "chart.js/auto";
import { io } from "socket.io-client";

export default function CreatorDashboard({ userEmail }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Refs for Charts
  const countryChartRef = useRef(null);
  const retentionChartRef = useRef(null);
  
  // State for Chart Instances
  const countryChartInstance = useRef(null);
  const retentionChartInstance = useRef(null);

  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

  // ✅ Initialize Socket
  const socket = useRef(io(BACKEND_URL)).current;

  useEffect(() => {
    if (!userEmail) return;
    const userId = "user_123"; // Hardcoded or fetched from your auth context

    // 1. Fetch Initial Data
    async function fetchData() {
      try {
        setLoading(true);
        // Use the updated analytics endpoint
        const res = await fetch(`${BACKEND_URL}/api/analytics/creator?userId=${userId}`);
        const data = await res.json();
        setDashboardData(data);
        
        renderCharts(data);
      } catch (err) {
        console.error(err);
        setError("Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    }

    fetchData();

    // 2. Setup Socket Listeners
    socket.emit("join_creator_room", userId);

    socket.on("new_view", (data) => {
      // Real-time Update Logic
      setDashboardData((prev) => ({
        ...prev,
        videos: {
          ...prev.videos,
          total_views: (prev.videos.total_views || 0) + 1,
        },
        // We would ideally push to the daily chart here too, 
        // but for simplicity we update the total count.
      }));
      
      // Optional: Trigger a toast notification
      console.log("New view from:", data.countryCode);
    });

    return () => {
      socket.off("new_view");
    };
  }, [userEmail, BACKEND_URL]);

  // ✅ Render Charts
  function renderCharts(data) {
    // --- 1. Country Chart (Geo-IP) ---
    const ctxCountry = countryChartRef.current.getContext("2d");
    if (countryChartInstance.current) countryChartInstance.current.destroy();

    countryChartInstance.current = new Chart(ctxCountry, {
      type: "bar",
      data: {
        labels: data.countries?.map((c) => c.country_code) || [],
        datasets: [{
          label: "Views by Country",
          data: data.countries?.map((c) => c.count) || [],
          backgroundColor: "rgba(54, 162, 235, 0.6)",
        }],
      },
      options: { responsive: true, scales: { y: { beginAtZero: true } } },
    });

    // --- 2. Follower Retention / Growth Chart ---
    const ctxRetention = retentionChartRef.current.getContext("2d");
    if (retentionChartInstance.current) retentionChartInstance.current.destroy();

    retentionChartInstance.current = new Chart(ctxRetention, {
      type: "line",
      data: {
        labels: data.retention?.map((r) => new Date(r.week_start).toLocaleDateString()) || [],
        datasets: [
          {
            label: "New Followers",
            data: data.retention?.map((r) => r.gained) || [],
            borderColor: "green",
            fill: false,
          },
          {
            label: "Lost Followers",
            data: data.retention?.map((r) => r.lost) || [],
            borderColor: "red",
            fill: false,
          },
        ],
      },
      options: { responsive: true },
    });
  }

  // ✅ Stripe Withdrawal Handler
  const handleWithdraw = async () => {
    const amount = dashboardData?.earnings || 0;
    if (amount <= 0) {
      alert("No earnings to withdraw.");
      return;
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/creator/withdraw`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: "user_123", amount }),
      });

      const result = await res.json();
      if (result.success) {
        alert(`Successfully withdrew $${amount}! (Stripe Transfer ID: ${result.transferId})`);
        // Reset earnings visually
        setDashboardData((prev) => ({ ...prev, earnings: 0 }));
      } else {
        alert("Withdrawal failed: " + result.error);
      }
    } catch (err) {
      console.error(err);
      alert("Error processing withdrawal.");
    }
  };

  if (loading) return <p className="p-5">Loading analytics...</p>;
  if (error) return <p className="p-5 text-red-500">{error}</p>;

  return (
    <div className="p-5 max-w-6xl mx-auto bg-white rounded-lg shadow-lg">
      <h1 className="text-3xl font-bold text-blue-600 mb-6">Creator Studio</h1>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="p-4 border rounded">
          <h3 className="text-gray-500">Total Views</h3>
          <p className="text-2xl font-bold">{dashboardData?.videos?.total_views || 0}</p>
        </div>
        <div className="p-4 border rounded">
          <h3 className="text-gray-500">Total Likes</h3>
          <p className="text-2xl font-bold">{dashboardData?.videos?.total_likes || 0}</p>
        </div>
        <div className="p-4 border rounded">
          <h3 className="text-gray-500">Available Earnings</h3>
          <p className="text-2xl font-bold text-green-600">
            ${dashboardData?.earnings?.toFixed(2) || "0.00"}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        {/* Country Chart */}
        <div className="border p-4 rounded">
          <h3 className="font-bold mb-4">Audience by Country (Geo-IP)</h3>
          <canvas ref={countryChartRef}></canvas>
        </div>

        {/* Retention Chart */}
        <div className="border p-4 rounded">
          <h3 className="font-bold mb-4">Follower Growth vs Churn</h3>
          <canvas ref={retentionChartRef}></canvas>
        </div>
      </div>

      {/* Payout Section */}
      <div className="border-t pt-6">
        <h3 className="text-xl font-bold mb-2">Financials</h3>
        <p className="text-sm text-gray-600 mb-4">
          Funds are securely transferred via Stripe Connect to your linked bank account.
        </p>
        <button
          onClick={handleWithdraw}
          disabled={!dashboardData?.earnings || dashboardData.earnings <= 0}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-6 py-2 rounded font-bold transition"
        >
          Withdraw to Bank
        </button>
      </div>
    </div>
  );
}
