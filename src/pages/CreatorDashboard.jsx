import { useEffect, useState, useRef } from "react";
import Chart from "chart.js/auto";

export default function CreatorDashboard({ userEmail }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalLabel, setModalLabel] = useState("");
  const [currentDetailItems, setCurrentDetailItems] = useState([]);
  const [countryFilter, setCountryFilter] = useState("");
  const [ageFilter, setAgeFilter] = useState("");
  const [withdrawn, setWithdrawn] = useState(false);
  const [lastWithdrawal, setLastWithdrawal] = useState(() => {
    const saved = localStorage.getItem("lastWithdrawal");
    return saved ? new Date(saved) : null;
  });

  const chartRef = useRef(null);
  const demographicChart = useRef(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch(
          `${import.meta.env.VITE_BACKEND_URL}/api/dashboard?email=${encodeURIComponent(
            userEmail
          )}`
        );
        const data = await res.json();
        setDashboardData(data);
        renderGenderAgeChart(data.genderCounts, data.ageBuckets);
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      }
    }
    fetchData();
  }, [userEmail]);

  // Chart rendering
  function renderGenderAgeChart(genderCounts = {}, ageBuckets = {}) {
    if (!chartRef.current) return;
    if (demographicChart.current) demographicChart.current.destroy();

    demographicChart.current = new Chart(chartRef.current, {
      type: "bar",
      data: {
        labels: ["Male", "Female", "Other", "13-17", "18-24", "25-34", "35-44", "45+"],
        datasets: [
          {
            label: "Audience Demographics",
            data: [
              genderCounts.Male || 0,
              genderCounts.Female || 0,
              genderCounts.Other || 0,
              ageBuckets["13-17"] || 0,
              ageBuckets["18-24"] || 0,
              ageBuckets["25-34"] || 0,
              ageBuckets["35-44"] || 0,
              ageBuckets["45+"] || 0,
            ],
            backgroundColor: [
              "#007bff","#e83e8c","#6c757d","#fd7e14","#ffc107","#28a745","#17a2b8","#6f42c1",
            ],
          },
        ],
      },
      options: {
        responsive: true,
        scales: { y: { beginAtZero: true } },
        onClick: (evt, elements) => {
          if (!elements.length) return;
          const index = elements[0].index;
          const label = demographicChart.current.data.labels[index];
          showDetail(label);
        },
      },
    });
  }

  function showDetail(label) {
    setModalLabel(label);
    setCurrentDetailItems(dashboardData.details?.[label] || []);
    setModalVisible(true);
  }

  function applyFilter() {
    const filtered = dashboardData.details?.[modalLabel]?.filter((item) => {
      const matchCountry = countryFilter
        ? item.country.toLowerCase().includes(countryFilter.toLowerCase())
        : true;
      const matchAge = !isNaN(parseInt(ageFilter))
        ? item.age === parseInt(ageFilter)
        : true;
      return matchCountry && matchAge;
    });
    setCurrentDetailItems(filtered || []);
  }

  function clearFilter() {
    setCountryFilter("");
    setAgeFilter("");
    setCurrentDetailItems(dashboardData.details?.[modalLabel] || []);
  }

  // Earnings calculation
  const earningsFromLikes = (dashboardData?.likes || 0) * 0.025;
  const earningsFromViews = (dashboardData?.views || 0) * 0.015;
  const totalRevenue = earningsFromLikes + earningsFromViews + (dashboardData?.tips || 0);
  const creatorShare = totalRevenue * 0.85;
  const platformShare = totalRevenue * 0.15;

  // Withdraw handler with weekly limit
  const handleWithdraw = () => {
    const now = new Date();

    if (lastWithdrawal) {
      const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
      const diff = now - new Date(lastWithdrawal);
      if (diff < oneWeekMs) {
        alert("You can only withdraw once a week!");
        return;
      }
    }

    alert(`You withdrew $${creatorShare.toFixed(2)}!`);
    setLastWithdrawal(now);
    localStorage.setItem("lastWithdrawal", now.toISOString());
    setWithdrawn(true);
  };

  const canWithdraw = !withdrawn && creatorShare > 0 && (!lastWithdrawal || new Date() - new Date(lastWithdrawal) >= 7 * 24 * 60 * 60 * 1000);

  if (!dashboardData) return <p>Loading dashboard...</p>;

  return (
    <div className="p-5 max-w-6xl mx-auto bg-white rounded-lg shadow-lg">
      <h1 className="text-center text-3xl font-bold text-blue-600 mb-6">Creator Dashboard</h1>

      {/* Content Overview */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Content Overview</h2>
        <div className="flex gap-4">
          <div className="flex-1 bg-blue-500 text-white p-4 rounded-lg text-center">
            <h3>Total Posts</h3>
            <p>{dashboardData.totalPosts || 0}</p>
          </div>
          <div className="flex-1 bg-blue-500 text-white p-4 rounded-lg text-center">
            <h3>Post Frequency</h3>
            <p>{dashboardData.postFrequency || "N/A"}</p>
          </div>
          <div className="flex-1 bg-blue-500 text-white p-4 rounded-lg text-center">
            <h3>Trending Post</h3>
            <p>{dashboardData.trendingPost || "N/A"}</p>
          </div>
        </div>
      </div>

      {/* Performance Analytics */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Performance Analytics</h2>
        <div className="bg-gray-100 p-4 rounded-lg">
          <p>Views: {dashboardData.views || 0}</p>
          <p>Engagement Rate: {dashboardData.engagementRate || 0}%</p>
          <p>Top Post: {dashboardData.topPost || "N/A"}</p>
        </div>
      </div>

      {/* Audience Demographics */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Audience Demographics</h2>
        <div className="bg-gray-100 p-4 rounded-lg">
          <canvas ref={chartRef}></canvas>
        </div>
      </div>

      {/* Monetization / Earnings */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Monetization / Earnings</h2>
        <div className="bg-gray-100 p-4 rounded-lg flex flex-col gap-2">
          <p>Total Revenue: ${totalRevenue.toFixed(2)}</p>
          <p>Creator Share (85%): ${creatorShare.toFixed(2)}</p>
          <p>Platform Share (15%): ${platformShare.toFixed(2)}</p>
          <button
            className="bg-yellow-500 text-white px-4 py-2 rounded mt-2"
            onClick={handleWithdraw}
            disabled={!canWithdraw}
          >
            {withdrawn ? "Withdrawn" : "Withdraw Funds"}
          </button>
        </div>
      </div>

      {/* Community & Settings */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Community & Settings</h2>
        <div className="flex gap-4 flex-wrap">
          <button className="bg-purple-500 text-white px-4 py-2 rounded">Messages</button>
          <button className="bg-purple-500 text-white px-4 py-2 rounded">Shoutouts</button>
          <button className="bg-gray-500 text-white px-4 py-2 rounded">Edit Profile</button>
          <button className="bg-gray-500 text-white px-4 py-2 rounded">Account Settings</button>
        </div>
      </div>

      {/* Detail Modal */}
      {modalVisible && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-3xl w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">Details: {modalLabel}</h3>
              <button onClick={() => setModalVisible(false)} className="text-xl font-bold">&times;</button>
            </div>
            <div className="mb-4 flex gap-2">
              <input
                type="text"
                placeholder="Country"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="border p-1 rounded flex-1"
              />
              <input
                type="number"
                placeholder="Age"
                value={ageFilter}
                onChange={(e) => setAgeFilter(e.target.value)}
                className="border p-1 rounded w-24"
              />
              <button onClick={applyFilter} className="bg-blue-500 text-white px-2 rounded">Apply</button>
              <button onClick={clearFilter} className="bg-gray-500 text-white px-2 rounded">Clear</button>
            </div>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-200">
                  <th className="border px-2 py-1">Country</th>
                  <th className="border px-2 py-1">Age</th>
                  <th className="border px-2 py-1">Count</th>
                </tr>
              </thead>
              <tbody>
                {currentDetailItems.length > 0 ? currentDetailItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="border px-2 py-1">{item.country}</td>
                    <td className="border px-2 py-1">{item.age}</td>
                    <td className="border px-2 py-1">{item.count}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={3} className="text-center p-2">No data</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
