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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(backendUrl, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      return res.status(502).json({
        success: false,
        error: `Backend returned status ${response.status}`
      });
    }

    const data = await response.json();
    return res.status(200).json(data);

  } catch (err) {
    clearTimeout(timeout);

    if (err.name === 'AbortError') {
      return res.status(504).json({
        success: false,
        error: 'Backend request timed out'
      });
    }

    return res.status(502).json({
      success: false,
      error: 'Failed to reach backend API',
      details: err.message
    });
  }
}
