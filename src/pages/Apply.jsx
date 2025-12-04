import React, { useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "YOUR_SUPABASE_URL",
  "YOUR_SUPABASE_ANON_KEY"
);

export default function ApplyPage() {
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

    // Optional: handle file upload to Supabase Storage first
    let resumeUrl = null;
    if (formData.resume) {
      const { data, error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(`resumes/${Date.now()}_${formData.resume.name}`, formData.resume);
      if (uploadError) {
        setStatus("❌ Resume upload failed: " + uploadError.message);
        return;
      }
      resumeUrl = data.path;
    }

    const { error } = await supabase.from("applications").insert([
      {
        position: formData.position,
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        dob: formData.dob,
        address: formData.address,
        questionAnswer: formData.questionAnswer || null,
        resume_url: resumeUrl,
        status: "Pending",
      },
    ]);

    if (error) {
      setStatus("❌ Submission failed: " + error.message);
    } else {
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

          {/* Name */}
          <div style={{ margin: "20px 0" }}>
            <label>Full Name:</label>
            <input
              type="text"
              name="name"
              value={formData.name}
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

          {/* Email */}
          <div style={{ margin: "20px 0" }}>
            <label>Email Address:</label>
            <input
              type="email"
              name="email"
              value={formData.email}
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

          {/* Phone */}
          <div style={{ margin: "20px 0" }}>
            <label>Phone Number:</label>
            <input
              type="tel"
              name="phone"
              value={formData.phone}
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

          {/* DOB */}
          <div style={{ margin: "20px 0" }}>
            <label>Date of Birth:</label>
            <input
              type="date"
              name="dob"
              value={formData.dob}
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

          {/* Address */}
          <div style={{ margin: "20px 0" }}>
            <label>Home Address:</label>
            <textarea
              name="address"
              value={formData.address}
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
          </div>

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
