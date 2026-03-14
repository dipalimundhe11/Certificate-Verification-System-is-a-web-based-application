import React, { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

function SearchCertificate() {
  const [searchId, setSearchId] = useState("");
  const [certificate, setCertificate] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!searchId.trim()) {
      setError("Please enter a Certificate ID!");
      setCertificate(null);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await axios.get(`http://localhost:5000/api/certificates/${searchId}`);
      setCertificate(res.data);
    } catch (err) {
      setCertificate(null);
      setError("Certificate not found! Please check the Certificate ID.");
    } finally {
      setLoading(false);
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

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>🎓 Certificate Verification System</h1>
        <p style={styles.subtitle}>Verify and download your internship certificates</p>
      </div>

      <div style={styles.searchCard}>
        <div style={styles.searchBox}>
          <input
            type="text"
            placeholder="Enter Certificate ID"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSearch()}
            style={styles.input}
          />
          <button onClick={handleSearch} disabled={loading} style={styles.searchBtn}>
            {loading ? "Searching..." : "🔍 Search"}
          </button>
        </div>
        {error && <p style={styles.error}>{error}</p>}
      </div>

      {certificate && (
        <div style={styles.resultCard}>
          <div style={styles.certHeader}>
            <h2>📜 Certificate of Internship Completion</h2>
          </div>
          
          <div style={styles.certBody}>
            <div style={styles.certRow}>
              <span style={styles.certLabel}>Certificate ID:</span>
              <span style={styles.certValue}>{certificate.certificateId}</span>
            </div>
            
            <div style={styles.certRow}>
              <span style={styles.certLabel}>Student Name:</span>
              <span style={styles.certValueName}>{certificate.studentName}</span>
            </div>
            
            <div style={styles.certRow}>
              <span style={styles.certLabel}>Domain:</span>
              <span style={styles.certValue}>{certificate.domain}</span>
            </div>
            
            <div style={styles.certRow}>
              <span style={styles.certLabel}>Start Date:</span>
              <span style={styles.certValue}>{certificate.startDate}</span>
            </div>
            
            <div style={styles.certRow}>
              <span style={styles.certLabel}>End Date:</span>
              <span style={styles.certValue}>{certificate.endDate}</span>
            </div>
          </div>

          <button onClick={handleDownload} style={styles.downloadBtn}>
            📥 Download Certificate as PDF
          </button>
        </div>
      )}

      <div style={styles.adminLink}>
        <Link to="/login" style={styles.adminLinkBtn}>Admin Login</Link>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    fontFamily: "'Segoe UI', sans-serif",
    padding: "20px",
  },
  header: {
    textAlign: "center",
    marginBottom: "40px",
    marginTop: "40px",
  },
  title: {
    color: "white",
    fontSize: "36px",
    marginBottom: "10px",
    textShadow: "2px 2px 4px rgba(0,0,0,0.3)",
  },
  subtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: "18px",
  },
  searchCard: {
    background: "white",
    borderRadius: "20px",
    padding: "40px",
    maxWidth: "600px",
    margin: "0 auto",
    boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
  },
  searchBox: {
    display: "flex",
    gap: "15px",
    justifyContent: "center",
  },
  input: {
    padding: "15px 20px",
    borderRadius: "30px",
    border: "2px solid #ddd",
    fontSize: "16px",
    width: "60%",
    outline: "none",
    transition: "border-color 0.3s",
  },
  searchBtn: {
    padding: "15px 30px",
    borderRadius: "30px",
    border: "none",
    background: "linear-gradient(to right, #11998e, #38ef7d)",
    color: "white",
    fontWeight: "bold",
    fontSize: "16px",
    cursor: "pointer",
    transition: "transform 0.3s",
  },
  error: {
    color: "red",
    marginTop: "15px",
    padding: "12px",
    background: "#ffeeee",
    borderRadius: "10px",
    textAlign: "center",
  },
  resultCard: {
    background: "white",
    borderRadius: "20px",
    padding: "40px",
    marginTop: "30px",
    maxWidth: "700px",
    margin: "30px auto 0",
    boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
  },
  certHeader: {
    textAlign: "center",
    marginBottom: "30px",
    paddingBottom: "20px",
    borderBottom: "2px solid #eee",
  },
  certBody: {
    marginBottom: "30px",
  },
  certRow: {
    display: "flex",
    justifyContent: "space-between",
    padding: "15px 0",
    borderBottom: "1px solid #eee",
  },
  certLabel: {
    fontWeight: "bold",
    color: "#666",
  },
  certValue: {
    color: "#333",
  },
  certValueName: {
    color: "#667eea",
    fontWeight: "bold",
    fontSize: "18px",
  },
  downloadBtn: {
    display: "block",
    width: "100%",
    padding: "15px",
    borderRadius: "30px",
    border: "none",
    background: "linear-gradient(to right, #f093fb, #f5576c)",
    color: "white",
    fontWeight: "bold",
    fontSize: "16px",
    cursor: "pointer",
    textAlign: "center",
  },
  adminLink: {
    textAlign: "center",
    marginTop: "30px",
    marginBottom: "40px",
  },
  adminLinkBtn: {
    display: "inline-block",
    padding: "12px 30px",
    borderRadius: "25px",
    border: "2px solid white",
    color: "white",
    textDecoration: "none",
    fontWeight: "bold",
    fontSize: "14px",
    transition: "all 0.3s",
  },
};

export default SearchCertificate;

