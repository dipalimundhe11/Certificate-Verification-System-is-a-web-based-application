
const mongoose = require("mongoose");

const certificateSchema = new mongoose.Schema({
  certificateId: { type: String, required: true, unique: true },
  studentName: String,
  domain: String,
  startDate: String,
  endDate: String
});

module.exports = mongoose.model("Certificate", certificateSchema);
