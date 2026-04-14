const express = require("express");
const { spawn } = require("child_process");
const path = require("path");
const Scan = require("../models/Scan");
const { sanitizeUrl } = require("../utils/sanitize");

const router = express.Router();

/**
 * POST /api/scan
 * Launch a new scan. Spawns the Python scanner and streams logs via Socket.io.
 */
router.post("/scan", async (req, res) => {
  const io = req.app.get("io");

  // --- Validate & sanitize input ---
  let targetUrl;
  try {
    targetUrl = sanitizeUrl(req.body.url);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  // --- Create a scan record in MongoDB ---
  let scan;
  try {
    scan = await Scan.create({ targetUrl, status: "In Progress" });
  } catch (err) {
    return res.status(500).json({ error: "Failed to create scan record." });
  }

  const scanId = scan._id.toString();

  // --- Respond immediately with the scan ID ---
  res.status(202).json({
    message: "Scan initiated.",
    scanId,
    targetUrl,
  });

  // --- Spawn the Python scanner ---
  const scannerPath = path.resolve(__dirname, "../../scanner.py");
  const pyProcess = spawn("python", [scannerPath, "--url", targetUrl], {
    cwd: path.resolve(__dirname, "../.."),
    env: { ...process.env },
  });

  let stdoutBuffer = "";

  // Stream stderr (progress logs) to Socket.io
  pyProcess.stderr.on("data", (data) => {
    const lines = data.toString().split("\n").filter(Boolean);
    lines.forEach((line) => {
      io.to(scanId).emit("scan:log", {
        scanId,
        line: line.trim(),
        timestamp: new Date().toISOString(),
      });
    });
  });

  // Capture stdout (final JSON report)
  pyProcess.stdout.on("data", (data) => {
    stdoutBuffer += data.toString();
  });

  // Handle process completion
  pyProcess.on("close", async (code) => {
    try {
      if (code !== 0) {
        await Scan.findByIdAndUpdate(scanId, { status: "Failed" });
        io.to(scanId).emit("scan:error", {
          scanId,
          error: `Scanner exited with code ${code}`,
        });
        return;
      }

      // Parse the JSON output
      const report = JSON.parse(stdoutBuffer);

      // Update the MongoDB record
      await Scan.findByIdAndUpdate(scanId, {
        status: "Completed",
        techStack: report.tech_stack || [],
        vulnerabilities: report.vulnerabilities || [],
        summary: report.summary || {},
        scanDuration: report.scan_duration_seconds || 0,
        rawOutput: stdoutBuffer,
      });

      // Emit the completed event with full results
      io.to(scanId).emit("scan:complete", {
        scanId,
        report,
      });
    } catch (err) {
      console.error(`[SCAN] Failed to process results: ${err.message}`);
      await Scan.findByIdAndUpdate(scanId, { status: "Failed" });
      io.to(scanId).emit("scan:error", {
        scanId,
        error: "Failed to parse scanner output.",
      });
    }
  });

  pyProcess.on("error", async (err) => {
    console.error(`[SCAN] Process error: ${err.message}`);
    await Scan.findByIdAndUpdate(scanId, { status: "Failed" });
    io.to(scanId).emit("scan:error", {
      scanId,
      error: `Failed to start scanner: ${err.message}`,
    });
  });
});

/**
 * GET /api/scans
 * Return the last 20 scans, sorted by most recent first.
 */
router.get("/scans", async (req, res) => {
  try {
    const scans = await Scan.find()
      .sort({ createdAt: -1 })
      .limit(20)
      .select("-rawOutput");
    res.json(scans);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch scans." });
  }
});

/**
 * GET /api/scans/:id
 * Return a single scan by its ID.
 */
router.get("/scans/:id", async (req, res) => {
  try {
    const scan = await Scan.findById(req.params.id).select("-rawOutput");
    if (!scan) return res.status(404).json({ error: "Scan not found." });
    res.json(scan);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch scan." });
  }
});

module.exports = router;
