import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function UserDashboard() {
  const [searchId, setSearchId] = useState("");
  const [certificate, setCertificate] = useState(null);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const handleSearch = async () => {
    if (!searchId.trim()) {
      setError("Please enter a Certificate ID!");
      setCertificate(null);
      return;
    }

    setError("");

    try {
      const res = await axios.get(`http://localhost:5000/api/certificates/${searchId}`);
      setCertificate(res.data);
    } catch (err) {
      setCertificate(null);
      setError("Certificate not found! Please check the Certificate ID.");
    }
  };

  const handleDownload = async () => {
    if (!certificate) return;

    try {
      const response = await axios.get(
        `http://localhost:5000/api/certificates/${certificate.certificateId}/download`,
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Certificate_${certificate.certificateId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setError("Failed to download certificate!");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div style={styles.container}>
      <nav style={styles.navbar}>
        <span style={styles.navBrand}>🎓 Certificate Verification</span>
        <div>
          <span style={styles.userInfo}>Welcome, {user.username}</span>
          <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
        </div>
      </nav>

      <div style={styles.content}>
        <div style={styles.searchCard}>
          <h2 style={styles.title}>🔍 Search Certificate</h2>
          <div style={styles.searchBox}>
            <input
              type="text"
              placeholder="Enter Certificate ID"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              style={styles.input}
            />
            <button onClick={handleSearch} style={styles.searchBtn}>
              Search
            </button>
          </div>
          {error && <p style={styles.error}>{error}</p>}
        </div>

        {certificate && (
          <div style={styles.resultCard}>
            <h3 style={styles.certTitle}>📜 Internship Certificate</h3>
            
            <div style={styles.certDetails}>
              <p><strong>Certificate ID:</strong> {certificate.certificateId}</p>
              <p><strong>Student Name:</strong> {certificate.studentName}</p>
              <p><strong>Domain:</strong> {certificate.domain}</p>
              <p><strong>Duration:</strong> {certificate.startDate} to {certificate.endDate}</p>
            </div>

            <button onClick={handleDownload} style={styles.downloadBtn}>
              📥 Download Certificate
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #667eea, #764ba2)",
    fontFamily: "'Segoe UI', sans-serif",
  },
  navbar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "15px 30px",
    background: "rgba(0,0,0,0.3)",
    color: "white",
  },
  navBrand: {
    fontSize: "20px",
    fontWeight: "bold",
  },
  userInfo: {
    marginRight: "15px",
  },
  logoutBtn: {
    padding: "8px 20px",
    borderRadius: "20px",
    border: "none",
    background: "#ff4e88",
    color: "white",
    cursor: "pointer",
  },
  content: {
    padding: "30px",
    maxWidth: "800px",
    margin: "0 auto",
  },
  searchCard: {
    background: "white",
    borderRadius: "15px",
    padding: "40px",
    textAlign: "center",
    boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
  },
  title: {
    color: "#333",
    marginBottom: "25px",
  },
  searchBox: {
    display: "flex",
    gap: "10px",
    justifyContent: "center",
  },
  input: {
    padding: "12px 20px",
    borderRadius: "25px",
    border: "2px solid #ddd",
    fontSize: "16px",
    width: "60%",
    outline: "none",
  },
  searchBtn: {
    padding: "12px 30px",
    borderRadius: "25px",
    border: "none",
    background: "linear-gradient(to right, #11998e, #38ef7d)",
    color: "white",
    fontWeight: "bold",
    fontSize: "16px",
    cursor: "pointer",
  },
  error: {
    color: "red",
    marginTop: "15px",
    padding: "10px",
    background: "#ffeeee",
    borderRadius: "5px",
  },
  resultCard: {
    background: "white",
    borderRadius: "15px",
    padding: "40px",
    marginTop: "30px",
    textAlign: "center",
    boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
  },
  certTitle: {
    color: "#667eea",
    marginBottom: "25px",
  },
  certDetails: {
    textAlign: "left",
    marginBottom: "25px",
    padding: "20px",
    background: "#f9f9f9",
    borderRadius: "10px",
  },
  downloadBtn: {
    padding: "15px 40px",
    borderRadius: "30px",
    border: "none",
    background: "linear-gradient(to right, #f093fb, #f5576c)",
    color: "white",
    fontWeight: "bold",
    fontSize: "16px",
    cursor: "pointer",
  },
};

export default UserDashboard;

