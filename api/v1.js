export default async function handler(req, res) {
  // --- CORS ---
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const { num } = req.query;

  if (!num || Array.isArray(num) || num.trim() === '') {
    return res.status(400).json({
      success: false,
      error: 'Missing or invalid "num" query parameter. Usage: /api/v1?num=9339977640'
    });
  }

  const backendUrl = `http://45.13.226.96:9010/api/number=${encodeURIComponent(num)}?key=bunny`;

  // Slow self-hosted backend hai, isliye timeout badhaya + 1 retry
  const TIMEOUT_MS = 25000; // 25 seconds per attempt
  const MAX_ATTEMPTS = 2;

  async function fetchBackend() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(backendUrl, { signal: controller.signal });
      return response;
    } finally {
      clearTimeout(timer);
    }
  }

  let lastError = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetchBackend();

      if (!response.ok) {
        return res.status(502).json({
          success: false,
          error: `Backend returned status ${response.status}`
        });
      }

      const data = await response.json();
      return res.status(200).json(data);

    } catch (err) {
      lastError = err;
      // Agar timeout hua aur attempts baaki hain, to retry karo
      if (err.name === 'AbortError' && attempt < MAX_ATTEMPTS) {
        continue;
      }
      break;
    }
  }

  // Sab attempts fail ho gaye
  if (lastError && lastError.name === 'AbortError') {
    return res.status(504).json({
      success: false,
      error: `Backend request timed out after ${MAX_ATTEMPTS} attempts (${TIMEOUT_MS / 1000}s each)`
    });
  }

  return res.status(502).json({
    success: false,
    error: 'Failed to reach backend API',
    details: lastError ? lastError.message : 'Unknown error'
  });
}
