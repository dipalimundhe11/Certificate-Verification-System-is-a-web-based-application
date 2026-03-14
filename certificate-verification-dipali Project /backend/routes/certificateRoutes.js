
const express = require("express");
const router = express.Router();
const Certificate = require("../models/Certificate");

router.post("/", async (req, res) => {
  try {
    const cert = new Certificate(req.body);
    await cert.save();
    res.json(cert);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.get("/:id", async (req, res) => {
  const cert = await Certificate.findOne({ certificateId: req.params.id });
  if (!cert) return res.status(404).json({ message: "Not Found" });
  res.json(cert);
});

module.exports = router;
