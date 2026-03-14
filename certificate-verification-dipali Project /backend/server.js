const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const multer = require("multer");
const xlsx = require("xlsx");
const PDFDocument = require("pdfkit");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const path = require("path");
const fs = require("fs");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "certificate_secret_key_2024";

// Middleware
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads"));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/certificate_system")
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.log("MongoDB Connection Error:", err));

// ==================== MODELS ====================

// User Model
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["user", "admin"], default: "user" }
});

const User = mongoose.model("User", userSchema);

// Certificate Model
const certificateSchema = new mongoose.Schema({
  certificateId: { type: String, required: true, unique: true },
  studentName: String,
  domain: String,
  startDate: String,
  endDate: String,
  issueDate: { type: Date, default: Date.now }
});

const Certificate = mongoose.model("Certificate", certificateSchema);

// ==================== MIDDLEWARE ====================

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Access token required" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: "Invalid token" });
    }
    req.user = user;
    next();
  });
};

// Admin Middleware
const requireAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

// Multer Configuration for File Upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({ storage: storage });

// ==================== AUTH ROUTES ====================

// Register User
app.post("/api/auth/register", async (req, res) => {
  try {
    const { username, password, role } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password required" });
    }

    // Check if user exists
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "Username already exists" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      username,
      password: hashedPassword,
      role: role || "user"
    });

    await newUser.save();
    res.status(201).json({ 
      success: true,
      message: "User registered successfully" 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login User
app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: "Username and password required" });
    }

    // Find user
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user._id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      success: true,
      token,
      user: { username: user.username, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Current User
app.get("/api/auth/me", authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== CERTIFICATE ROUTES ====================

// Upload Certificates from Excel (Admin only)
app.post("/api/certificates/upload", authenticateToken, requireAdmin, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const workbook = xlsx.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const jsonData = xlsx.utils.sheet_to_json(sheet);

    if (jsonData.length === 0) {
      return res.status(400).json({ message: "Excel file is empty" });
    }

    // Validate required columns
    if (!jsonData[0].certificateId) {
      return res.status(400).json({ message: "Excel must have 'certificateId' column" });
    }

    // Insert certificates
    let successCount = 0;
    let errorCount = 0;

    for (const cert of jsonData) {
      try {
        await Certificate.findOneAndUpdate(
          { certificateId: cert.certificateId },
          { ...cert },
          { upsert: true, new: true }
        );
        successCount++;
      } catch (err) {
        errorCount++;
        console.error(`Error saving certificate ${cert.certificateId}:`, err.message);
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({
      success: true,
      message: `Upload complete: ${successCount} added, ${errorCount} errors`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get All Certificates (Admin only)
app.get("/api/certificates", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const certificates = await Certificate.find();
    res.json({ 
      success: true,
      data: certificates 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Single Certificate by ID
app.get("/api/certificates/:id", async (req, res) => {
  try {
    const cert = await Certificate.findOne({ certificateId: req.params.id });
    if (!cert) {
      return res.status(404).json({ message: "Certificate not found" });
    }
    res.json(cert);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate and Download PDF Certificate
app.get("/api/certificates/:id/download", async (req, res) => {
  try {
    const cert = await Certificate.findOne({ certificateId: req.params.id });
    if (!cert) {
      return res.status(404).json({ message: "Certificate not found" });
    }

    const doc = new PDFDocument({ size: "A4", layout: "landscape" });
    
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=Certificate_${cert.certificateId}.pdf`);

    doc.pipe(res);

    // Certificate Design
    doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40).stroke();
    
    doc.fontSize(40).font("Helvetica-Bold").fillColor("#4a4a4a")
       .text("CERTIFICATE", 0, 80, { align: "center" });
    
    doc.fontSize(20).font("Helvetica")
       .text("of Internship Completion", 0, 130, { align: "center" });

    doc.moveDown();
    doc.fontSize(16).font("Helvetica")
       .text("This is to certify that", { align: "center" });

    doc.moveDown();
    doc.fontSize(30).font("Helvetica-Bold").fillColor("#2c3e50")
       .text(cert.studentName || "Student Name", { align: "center" });

    doc.moveDown();
    doc.fontSize(16).font("Helvetica").fillColor("#4a4a4a")
       .text("has successfully completed the internship in", { align: "center" });

    doc.moveDown();
    doc.fontSize(24).font("Helvetica-Bold").fillColor("#3498db")
       .text(cert.domain || "Domain", { align: "center" });

    doc.moveDown();
    doc.fontSize(14).font("Helvetica")
       .text(`Duration: ${cert.startDate || "N/A"} to ${cert.endDate || "N/A"}`, { align: "center" });

    doc.moveDown(2);
    doc.fontSize(12).font("Helvetica")
       .text(`Certificate ID: ${cert.certificateId}`, { align: "center" });

    doc.fontSize(10).fillColor("#888888")
       .text(`Issue Date: ${new Date(cert.issueDate).toLocaleDateString()}`, 0, doc.page.height - 60, { align: "center" });

    doc.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete Certificate (Admin only)
app.delete("/api/certificates/:id", authenticateToken, requireAdmin, async (req, res) => {
  try {
    const cert = await Certificate.findOneAndDelete({ certificateId: req.params.id });
    if (!cert) {
      return res.status(404).json({ message: "Certificate not found" });
    }
    res.json({ 
      success: true,
      message: "Certificate deleted successfully" 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== SEED DEFAULT ADMIN ====================

const seedAdmin = async () => {
  try {
    const adminExists = await User.findOne({ username: "Admin@12" });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash("Admin@12345", 10);
      const admin = new User({
        username: "Admin@12",
        password: hashedPassword,
        role: "admin"
      });
      await admin.save();
      console.log("✅ Default admin created: Admin@12 / Admin@12345");
    }
  } catch (err) {
    console.error("Error creating admin:", err);
  }
};

seedAdmin();

// Start Server
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});

