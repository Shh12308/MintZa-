import React, { useState } from "react";

export default function ApplyPage() {
  const BACKEND_URL = "https://quick-production-b60d.up.railway.app"; // <-- Replace with your backend endpoint

  const [formData, setFormData] = useState({
    position: "",
    name: "",
    email: "",
    phone: "",
    dob: "",
    address: "",
    questionAnswer: "",
    resume: null,
  });

  const [showQuestion, setShowQuestion] = useState(false);
  const [questionLabel, setQuestionLabel] = useState("");
  const [status, setStatus] = useState("");

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (files) {
      setFormData((prev) => ({ ...prev, [name]: files[0] }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }

    if (name === "position") {
      switch (value) {
        case "Platform Engineer":
        case "Backend Developer":
        case "DevOps Engineer":
          setQuestionLabel(
            "Describe how you would architect a system to scale globally with high availability."
          );
          setShowQuestion(true);
          break;
        case "Security Specialist":
          setQuestionLabel(
            "Explain your approach to handling a data breach incident."
          );
          setShowQuestion(true);
          break;
        case "Machine Learning Engineer":
        case "Data Scientist":
          setQuestionLabel(
            "Describe a real-world problem you solved with ML and how you validated the results."
          );
          setShowQuestion(true);
          break;
        case "Product Manager":
          setQuestionLabel(
            "Describe how you would prioritize features with conflicting stakeholder requests."
          );
          setShowQuestion(true);
          break;
        default:
          setShowQuestion(false);
          setQuestionLabel("");
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("Submitting...");

    try {
      const data = new FormData();
      data.append("position", formData.position);
      data.append("name", formData.name);
      data.append("email", formData.email);
      data.append("phone", formData.phone);
      data.append("dob", formData.dob);
      data.append("address", formData.address);
      if (showQuestion) data.append("questionAnswer", formData.questionAnswer);
      if (formData.resume) data.append("resume", formData.resume);

      const res = await fetch(`${BACKEND_URL}/applications`, {
        method: "POST",
        body: data,
      });

      if (!res.ok) {
        const errorData = await res.json();
        setStatus("❌ Submission failed: " + (errorData.error || res.statusText));
        return;
      }

      setStatus("✅ Application submitted successfully!");
      setFormData({
        position: "",
        name: "",
        email: "",
        phone: "",
        dob: "",
        address: "",
        questionAnswer: "",
        resume: null,
      });
      setShowQuestion(false);
    } catch (err) {
      console.error(err);
      setStatus("❌ Submission failed: Network error");
    }
  };

  return (
    <div
      style={{
        fontFamily: "Poppins, sans-serif",
        background: "linear-gradient(135deg, #0f172a, #1e293b)",
        color: "#e2e8f0",
        minHeight: "100vh",
        padding: "40px 20px",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
      }}
    >
      <div
        style={{
          maxWidth: "800px",
          width: "100%",
          padding: "30px",
          background: "rgba(255,255,255,0.05)",
          borderRadius: "12px",
          boxShadow: "0 8px 30px rgba(0,0,0,0.2)",
        }}
      >
        <h1 style={{ fontSize: "2.5rem", color: "#38bdf8", marginBottom: "10px" }}>
          🚀 Apply to Join MintZa
        </h1>
        <p style={{ marginBottom: "30px" }}>
          Fill out the form below to apply for your dream role at MintZa.
        </p>

        <form onSubmit={handleSubmit}>
          {/* Position */}
          <div style={{ margin: "20px 0" }}>
            <label style={{ display: "block", marginBottom: "5px", fontWeight: 600 }}>
              Position Applied For:
            </label>
            <select
              name="position"
              value={formData.position}
              onChange={handleChange}
              required
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "8px",
                background: "rgba(255,255,255,0.1)",
                border: "none",
                color: "#f1f5f9",
              }}
            >
              <option value="">Select a position</option>
              <option>Platform Engineer</option>
              <option>Backend Developer</option>
              <option>Frontend Developer</option>
              <option>Mobile App Developer</option>
              <option>UI/UX Designer</option>
              <option>DevOps Engineer</option>
              <option>Machine Learning Engineer</option>
              <option>Data Scientist</option>
              <option>Security Specialist</option>
              <option>Data Center Technician</option>
              <option>Content Moderator</option>
              <option>Community Manager</option>
              <option>Product Manager</option>
              <option>Legal & Compliance Officer</option>
              <option>HR Manager</option>
            </select>
          </div>

          {/* Other fields */}
          {["name","email","phone","dob","address"].map((field) => (
            <div key={field} style={{ margin: "20px 0" }}>
              <label>{field.charAt(0).toUpperCase() + field.slice(1)}:</label>
              {field === "address" ? (
                <textarea
                  name={field}
                  value={formData[field]}
                  onChange={handleChange}
                  rows="3"
                  required
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "8px",
                    background: "rgba(255,255,255,0.1)",
                    border: "none",
                    color: "#f1f5f9",
                  }}
                />
              ) : (
                <input
                  type={field === "email" ? "email" : field === "dob" ? "date" : "text"}
                  name={field}
                  value={formData[field]}
                  onChange={handleChange}
                  required
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "8px",
                    background: "rgba(255,255,255,0.1)",
                    border: "none",
                    color: "#f1f5f9",
                  }}
                />
              )}
            </div>
          ))}

          {/* Resume */}
          <div style={{ margin: "20px 0" }}>
            <label>Upload Resume:</label>
            <input
              type="file"
              name="resume"
              accept=".pdf,.doc,.docx"
              onChange={handleChange}
              required
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "8px",
                background: "rgba(255,255,255,0.1)",
                border: "none",
                color: "#f1f5f9",
              }}
            />
          </div>

          {/* Smart Question */}
          {showQuestion && (
            <div style={{ margin: "20px 0" }}>
              <label>{questionLabel}</label>
              <textarea
                name="questionAnswer"
                rows="4"
                value={formData.questionAnswer}
                onChange={handleChange}
                placeholder="Your response"
                style={{
                  width: "100%",
                  padding: "12px",
                  borderRadius: "8px",
                  background: "rgba(255,255,255,0.1)",
                  border: "none",
                  color: "#f1f5f9",
                }}
              />
            </div>
          )}

          <button
            type="submit"
            style={{
              background: "linear-gradient(90deg, #0ea5e9, #38bdf8)",
              border: "none",
              borderRadius: "8px",
              color: "#0f172a",
              padding: "14px 28px",
              fontWeight: 700,
              cursor: "pointer",
              transition: "0.3s",
            }}
          >
            Submit Application
          </button>
        </form>
        {status && <p style={{ marginTop: "20px" }}>{status}</p>}
      </div>
    </div>
  );
}
