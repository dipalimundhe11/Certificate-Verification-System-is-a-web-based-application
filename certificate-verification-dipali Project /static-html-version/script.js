// Certificate Verification System - JavaScript

// Upload Excel file and store certificates
function uploadExcel() {
  const fileInput = document.getElementById("excelFile");
  const file = fileInput.files[0];

  if (!file) {
    alert("Please select an Excel file!");
    return;
  }

  const reader = new FileReader();

  reader.onload = function(e) {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(sheet);

      if (jsonData.length === 0) {
        alert("Excel file is empty!");
        return;
      }

      // Check if certificateId column exists
      if (!jsonData[0].certificateId) {
        alert("Excel must have a column named: certificateId");
        return;
      }

      // Store certificates in localStorage
      localStorage.setItem("certificates", JSON.stringify(jsonData));

      alert("✅ " + jsonData.length + " Certificates Uploaded Successfully!");
      fileInput.value = ""; // Reset file input
    } catch (error) {
      alert("Error processing Excel file: " + error.message);
    }
  };

  reader.onerror = function() {
    alert("Error reading file!");
  };

  reader.readAsArrayBuffer(file);
}

// Search for a certificate by ID
function searchCertificate() {
  const searchId = document.getElementById("searchId").value.trim();
  const resultDiv = document.getElementById("certificateResult");

  if (!searchId) {
    alert("Please enter a Certificate ID!");
    return;
  }

  // Get certificates from localStorage
  const certificates = JSON.parse(localStorage.getItem("certificates")) || [];

  // Search for the certificate
  const certificate = certificates.find(cert => 
    cert.certificateId && cert.certificateId.toString().toLowerCase() === searchId.toLowerCase()
  );

  if (!certificate) {
    // Hide result and show not found message
    resultDiv.classList.add("d-none");
    alert("Certificate not found! Please check the Certificate ID.");
    return;
  }

  // Display certificate details
  document.getElementById("name").textContent = certificate.studentName || "N/A";
  document.getElementById("domain").textContent = certificate.domain || "N/A";
  document.getElementById("start").textContent = certificate.startDate || "N/A";
  document.getElementById("end").textContent = certificate.endDate || "N/A";

  // Show result div
  resultDiv.classList.remove("d-none");
}

// Download certificate as PDF
function downloadCertificate() {
  const searchId = document.getElementById("searchId").value.trim();
  const certificates = JSON.parse(localStorage.getItem("certificates")) || [];
  const certificate = certificates.find(cert => 
    cert.certificateId && cert.certificateId.toString().toLowerCase() === searchId.toLowerCase()
  );

  if (!certificate) {
    alert("No certificate found to download!");
    return;
  }

  // Create a simple text-based certificate
  const certificateText = `
========================================
       INTERNSHIP CERTIFICATE
========================================

Certificate ID: ${certificate.certificateId || "N/A"}
Student Name: ${certificate.studentName || "N/A"}
Domain: ${certificate.domain || "N/A"}
Start Date: ${certificate.startDate || "N/A"}
End Date: ${certificate.endDate || "N/A"}

========================================
This is to certify that the above student
has successfully completed the internship.
========================================
  `;

  // Create download link
  const blob = new Blob([certificateText], { type: "text/plain" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Certificate_${certificate.certificateId}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

// Allow pressing Enter key to search
document.addEventListener("DOMContentLoaded", function() {
  const searchInput = document.getElementById("searchId");
  if (searchInput) {
    searchInput.addEventListener("keypress", function(event) {
      if (event.key === "Enter") {
        searchCertificate();
      }
    });
  }
});

