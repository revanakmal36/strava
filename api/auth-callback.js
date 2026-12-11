const { writeSessionCookie } = require('./_cookie');

module.exports = async (req, res) => {
  const { code, error } = req.query || {};
  if (error || !code) {
    res.writeHead(302, { Location: '/?strava_error=cancelled' });
    res.end();
    return;
  }

  try {
    const tokenResp = await fetch('https://www.strava.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.STRAVA_CLIENT_ID || '',
        client_secret: process.env.STRAVA_CLIENT_SECRET || '',
        code: String(code),
        grant_type: 'authorization_code'
      })
    });

    if (!tokenResp.ok) {
      res.writeHead(302, { Location: '/?strava_error=token_exchange_failed' });
      res.end();
      return;
    }

    const data = await tokenResp.json();
    writeSessionCookie(res, {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at,
      athlete: data.athlete ? {
        id: data.athlete.id,
        firstname: data.athlete.firstname,
        lastname: data.athlete.lastname
      } : null
    });

    res.writeHead(302, { Location: '/?strava_connected=1' });
    res.end();
  } catch {
    res.writeHead(302, { Location: '/?strava_error=server_error' });
    res.end();
  }
};
