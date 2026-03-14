import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

function AdminDashboard() {
  const [certificates, setCertificates] = useState([]);
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => {
    if (!token || user.role !== "admin") {
      navigate("/login");
    }
    fetchCertificates();
  }, []);

  const fetchCertificates = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/certificates", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setCertificates(res.data.data);
      }
    } catch (err) {
      console.error("Error fetching certificates:", err);
    }
  };

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setMessage("");
  };

  const handleUpload = async () => {
    if (!file) {
      setMessage("Please select a file first!");
      return;
    }

    setLoading(true);
    setMessage("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axios.post(
        "http://localhost:5000/api/certificates/upload",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessage(res.data.message);
      setFile(null);
      document.getElementById("fileInput").value = "";
      fetchCertificates();
    } catch (err) {
      setMessage(err.response?.data?.message || "Upload failed!");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (certId) => {
    if (!window.confirm("Are you sure you want to delete this certificate?")) {
      return;
    }

    try {
      await axios.delete(`http://localhost:5000/api/certificates/${certId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessage("Certificate deleted successfully!");
      fetchCertificates();
    } catch (err) {
      setMessage(err.response?.data?.message || "Delete failed!");
    }
  };

  const handleDownload = async (certId) => {
    try {
      const response = await axios.get(
        `http://localhost:5000/api/certificates/${certId}/download`,
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `Certificate_${certId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setMessage("Failed to download certificate!");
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
        <span style={styles.navBrand}>📜 Certificate Admin</span>
        <div>
          <span style={styles.userInfo}>Welcome, {user.username}</span>
          <button onClick={handleLogout} style={styles.logoutBtn}>Logout</button>
        </div>
      </nav>

      <div style={styles.content}>
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Upload Excel File</h3>
          <input
            id="fileInput"
            type="file"
            accept=".xlsx, .xls"
            onChange={handleFileChange}
            style={styles.fileInput}
          />
          <button
            onClick={handleUpload}
            disabled={loading}
            style={styles.uploadBtn}
          >
            {loading ? "Uploading..." : "Upload Certificates"}
          </button>
          {message && (
            <p style={message.includes("success") || message.includes("added") ? styles.success : styles.error}>
              {message}
            </p>
          )}
        </div>

        <div style={styles.card}>
          <h3 style={styles.cardTitle}>All Certificates ({certificates.length})</h3>
          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Certificate ID</th>
                  <th style={styles.th}>Student Name</th>
                  <th style={styles.th}>Domain</th>
                  <th style={styles.th}>Start Date</th>
                  <th style={styles.th}>End Date</th>
                  <th style={styles.th}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {certificates.map((cert) => (
                  <tr key={cert._id} style={styles.tr}>
                    <td style={styles.td}>{cert.certificateId}</td>
                    <td style={styles.td}>{cert.studentName}</td>
                    <td style={styles.td}>{cert.domain}</td>
                    <td style={styles.td}>{cert.startDate}</td>
                    <td style={styles.td}>{cert.endDate}</td>
                    <td style={styles.td}>
                      <button
                        onClick={() => handleDownload(cert.certificateId)}
                        style={styles.downloadBtn}
                      >
                        Download
                      </button>
                      <button
                        onClick={() => handleDelete(cert.certificateId)}
                        style={styles.deleteBtn}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {certificates.length === 0 && (
              <p style={styles.noData}>No certificates found. Upload an Excel file to get started.</p>
            )}
          </div>
        </div>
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
    maxWidth: "1200px",
    margin: "0 auto",
  },
  card: {
    background: "white",
    borderRadius: "15px",
    padding: "30px",
    marginBottom: "30px",
    boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
  },
  cardTitle: {
    color: "#333",
    marginBottom: "20px",
  },
  fileInput: {
    display: "block",
    marginBottom: "15px",
    padding: "10px",
    width: "100%",
    boxSizing: "border-box",
  },
  uploadBtn: {
    padding: "12px 30px",
    borderRadius: "25px",
    border: "none",
    background: "linear-gradient(to right, #11998e, #38ef7d)",
    color: "white",
    fontWeight: "bold",
    cursor: "pointer",
  },
  success: {
    color: "green",
    marginTop: "10px",
  },
  error: {
    color: "red",
    marginTop: "10px",
  },
  tableContainer: {
    maxHeight: "400px",
    overflowY: "auto",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  th: {
    padding: "12px",
    textAlign: "left",
    background: "#f5f5f5",
    borderBottom: "2px solid #ddd",
  },
  tr: {
    borderBottom: "1px solid #eee",
  },
  td: {
    padding: "12px",
  },
  downloadBtn: {
    padding: "5px 15px",
    marginRight: "5px",
    borderRadius: "15px",
    border: "none",
    background: "#3498db",
    color: "white",
    cursor: "pointer",
    fontSize: "12px",
  },
  deleteBtn: {
    padding: "5px 15px",
    borderRadius: "15px",
    border: "none",
    background: "#e74c3c",
    color: "white",
    cursor: "pointer",
    fontSize: "12px",
  },
  noData: {
    textAlign: "center",
    color: "#666",
    padding: "20px",
  },
};

export default AdminDashboard;

