const { ensureFreshToken } = require('./_cookie');

module.exports = async (req, res) => {
  const session = await ensureFreshToken(req, res);
  if (!session) {
    res.status(401).json({ connected: false, error: 'Belum terhubung ke Strava.' });
    return;
  }

  try {
    const resp = await fetch('https://www.strava.com/api/v3/athlete/activities?per_page=15', {
      headers: { Authorization: `Bearer ${session.access_token}` }
    });

    if (!resp.ok) {
      res.status(resp.status).json({ connected: true, error: 'Gagal mengambil daftar aktivitas dari Strava.' });
      return;
    }

    const all = await resp.json();
    const runs = (Array.isArray(all) ? all : []).map(a => ({
      id: a.id,
      name: a.name,
      type: a.sport_type || a.type,
      start_date_local: a.start_date_local,
      distance_km: +(a.distance / 1000).toFixed(2),
      moving_time: a.moving_time,
      elapsed_time: a.elapsed_time,
      average_cadence: a.average_cadence || null,
      total_elevation_gain: a.total_elevation_gain || 0
    }));

    res.status(200).json({
      connected: true,
      athlete: session.athlete,
      activities: runs
    });
  } catch (err) {
    res.status(500).json({ connected: true, error: err.message });
  }
};
