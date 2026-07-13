/**
 * Postman Lite - Backend Proxy Server
 * -----------------------------------
 * A minimal Express server that forwards HTTP requests from the browser
 * to any target API. The browser cannot make arbitrary cross-origin calls
 * because of CORS restrictions, so this backend acts as a trusted middleman.
 *
 * Endpoint: POST /api/proxy
 * Accepts:
 * {
 *   url,
 *   method,
 * *   headers,
 *   body,
 *   params
 * }
 */

const express = require("express");
const cors = require("cors");
const axios = require("axios");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Supported HTTP methods
const ALLOWED_METHODS = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "QUERY",
  "HEAD",
  "OPTIONS",
];

/**
 * Calculate response size in bytes.
 */
function computeSize(data) {
  if (data === undefined || data === null) return 0;

  if (Buffer.isBuffer(data)) {
    return data.length;
  }

  if (typeof data === "string") {
    return Buffer.byteLength(data, "utf8");
  }

  try {
    return Buffer.byteLength(JSON.stringify(data), "utf8");
  } catch (err) {
    return 0;
  }
}

// Health Check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "postman-lite-proxy",
    port: PORT,
  });
});

// Proxy Endpoint
app.all("/api/proxy", async (req, res) => {
  const startedAt = Date.now();

  const {
    url,
    method = "GET",
    headers = {},
    body = null,
    params = {},
  } = req.body || {};

  // Validate URL
  if (!url || typeof url !== "string") {
    return res.status(400).json({
      error: 'Missing or invalid "url" in request body.',
    });
  }

  const upperMethod = method.toUpperCase();

  if (!ALLOWED_METHODS.includes(upperMethod)) {
    return res.status(400).json({
      error: `Unsupported HTTP method: ${method}`,
    });
  }

  try {
    const axiosConfig = {
      url,
      method: upperMethod,
      headers,
      params,
      data: body,
      timeout: 30000,
      validateStatus: () => true,

      // Return raw response
      transformResponse: [(data) => data],
    };

    const upstream = await axios(axiosConfig);

    const timeMs = Date.now() - startedAt;

    let parsedData = upstream.data;
    let isJson = false;

    if (typeof upstream.data === "string") {
      try {
        parsedData = JSON.parse(upstream.data);
        isJson = true;
      } catch (err) {
        parsedData = upstream.data;
      }
    }

    const sizeBytes = computeSize(upstream.data);

    res.json({
      ok: upstream.status >= 200 && upstream.status < 300,
      status: upstream.status,
      statusText: upstream.statusText || "",
      headers: upstream.headers,
      data: parsedData,
      isJson,
      timeMs,
      sizeBytes,
    });
  } catch (err) {
    const timeMs = Date.now() - startedAt;

    res.status(200).json({
      ok: false,
      status: 0,
      statusText: "Network Error",
      headers: {},
      data: {
        error: err.message,
        code: err.code || "ERR",
      },
      isJson: true,
      timeMs,
      sizeBytes: 0,
    });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Postman Lite Proxy running at http://localhost:${PORT}`);
});

