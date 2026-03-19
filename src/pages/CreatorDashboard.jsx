import { useEffect, useState, useRef } from "react";
import Chart from "chart.js/auto";

export default function CreatorDashboard({ userEmail }) {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  // ✅ FIXED backend URL handling
  const BACKEND_URL =
    import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

  useEffect(() => {
    if (!userEmail) return;

    async function fetchData() {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(
          `${BACKEND_URL}/api/dashboard?email=${encodeURIComponent(userEmail)}`
        );

        if (!res.ok) {
          throw new Error("Failed to fetch dashboard");
        }

        const data = await res.json();

        setDashboardData(data);

        renderGenderAgeChart(
          data.genderCounts || {},
          data.ageBuckets || {}
        );
      } catch (err) {
        console.error("Dashboard error:", err);
        setError("Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [userEmail, BACKEND_URL]);

  // ✅ Chart rendering
  function renderGenderAgeChart(genderCounts = {}, ageBuckets = {}) {
    if (!chartRef.current) return;

    if (demographicChart.current) {
      demographicChart.current.destroy();
    }

    demographicChart.current = new Chart(chartRef.current, {
      type: "bar",
      data: {
        labels: [
          "Male",
          "Female",
          "Other",
          "13-17",
          "18-24",
          "25-34",
          "35-44",
          "45+",
        ],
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
          },
        ],
      },
      options: {
        responsive: true,
        scales: {
          y: { beginAtZero: true },
        },
        onClick: (evt, elements) => {
          if (!elements.length) return;
          const index = elements[0].index;
          const label =
            demographicChart.current.data.labels[index];
          showDetail(label);
        },
      },
    });
  }

  const showDetail = (label) => {
    setModalLabel(label);
    setCurrentDetailItems(dashboardData?.details?.[label] || []);
    setModalVisible(true);
  };

  const applyFilter = () => {
    const filtered =
      dashboardData?.details?.[modalLabel]?.filter((item) => {
        const matchCountry = countryFilter
          ? item.country
              ?.toLowerCase()
              .includes(countryFilter.toLowerCase())
          : true;

        const matchAge =
          ageFilter && !isNaN(ageFilter)
            ? item.age === parseInt(ageFilter)
            : true;

        return matchCountry && matchAge;
      }) || [];

    setCurrentDetailItems(filtered);
  };

  const clearFilter = () => {
    setCountryFilter("");
    setAgeFilter("");
    setCurrentDetailItems(
      dashboardData?.details?.[modalLabel] || []
    );
  };

  // ✅ Earnings
  const earningsFromLikes = (dashboardData?.likes || 0) * 0.025;
  const earningsFromViews = (dashboardData?.views || 0) * 0.015;
  const totalRevenue =
    earningsFromLikes +
    earningsFromViews +
    (dashboardData?.tips || 0);

  const creatorShare = totalRevenue * 0.85;

  const handleWithdraw = () => {
    const now = new Date();

    if (lastWithdrawal) {
      const diff = now - new Date(lastWithdrawal);
      if (diff < 7 * 24 * 60 * 60 * 1000) {
        alert("You can only withdraw once a week!");
        return;
      }
    }

    alert(`You withdrew $${creatorShare.toFixed(2)}!`);
    setLastWithdrawal(now);
    localStorage.setItem("lastWithdrawal", now.toISOString());
    setWithdrawn(true);
  };

  const canWithdraw =
    !withdrawn &&
    creatorShare > 0 &&
    (!lastWithdrawal ||
      new Date() - new Date(lastWithdrawal) >=
        7 * 24 * 60 * 60 * 1000);

  // ✅ Loading / Error states
  if (loading) return <p>Loading dashboard...</p>;
  if (error) return <p>{error}</p>;
  if (!dashboardData) return <p>No data available</p>;

  return (
    <div className="p-5 max-w-6xl mx-auto bg-white rounded-lg shadow-lg">
      <h1 className="text-3xl font-bold text-blue-600 mb-6">
        Creator Dashboard
      </h1>

      <p>Views: {dashboardData.views || 0}</p>
      <p>Total Posts: {dashboardData.totalPosts || 0}</p>

      <canvas ref={chartRef}></canvas>

      <button
        onClick={handleWithdraw}
        disabled={!canWithdraw}
        className="bg-yellow-500 text-white px-4 py-2 rounded mt-4"
      >
        Withdraw Funds
      </button>
    </div>
  );
}
