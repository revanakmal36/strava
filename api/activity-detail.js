const { ensureFreshToken } = require('./_cookie');

function formatMMSS(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

module.exports = async (req, res) => {
  const session = await ensureFreshToken(req, res);
  if (!session) {
    res.status(401).json({ error: 'Belum terhubung ke Strava.' });
    return;
  }

  const id = req.query && req.query.id;
  if (!id || !/^\d+$/.test(String(id))) {
    res.status(400).json({ error: 'ID aktivitas tidak valid.' });
    return;
  }

  try {
    const headers = { Authorization: `Bearer ${session.access_token}` };
    const [detailResp, streamsResp] = await Promise.all([
      fetch(`https://www.strava.com/api/v3/activities/${id}`, { headers }),
      fetch(`https://www.strava.com/api/v3/activities/${id}/streams?keys=distance,velocity_smooth,cadence,altitude,time&key_by_type=true`, { headers })
    ]);

    if (!detailResp.ok) {
      res.status(detailResp.status).json({ error: 'Gagal mengambil detail aktivitas.' });
      return;
    }

    const detail = await detailResp.json();
    const streams = streamsResp.ok ? await streamsResp.json() : {};

    const rawDist = (streams.distance && streams.distance.data) || [];
    const rawVel = (streams.velocity_smooth && streams.velocity_smooth.data) || [];
    const rawCad = (streams.cadence && streams.cadence.data) || [];
    const rawAlt = (streams.altitude && streams.altitude.data) || [];

    // Downsample ke maks ~110 titik agar grafik mulus di HP & Desktop
    const step = Math.max(1, Math.floor(rawDist.length / 110));
    const distPoints = [];
    const paceSeries = [];
    const cadSeries = [];
    const elevSeries = [];

    const avgRawCad = rawCad.length ? rawCad.reduce((a, b) => a + b, 0) / rawCad.length : 0;
    const cadMultiplier = (avgRawCad > 0 && avgRawCad < 115) ? 2 : 1; // Strava run cadence often stored per-leg (rpm)

    for (let i = 0; i < rawDist.length; i += step) {
      const km = +(rawDist[i] / 1000).toFixed(2);
      const v = rawVel[i] || 0;
      const paceMin = v > 0.5 ? Math.min(19.0, 1000 / (60 * v)) : 19.0;
      const cad = rawCad.length ? Math.round((rawCad[i] || 0) * cadMultiplier) : 155;
      const elev = rawAlt.length ? +rawAlt[i].toFixed(1) : 0;

      distPoints.push(km);
      paceSeries.push(+paceMin.toFixed(2));
      cadSeries.push(Math.min(220, Math.max(95, cad)));
      elevSeries.push(elev);
    }

    const distKm = +(detail.distance / 1000).toFixed(2);
    const splits = (detail.splits_metric || []).map((sp, idx) => {
      const spDistKm = Math.max(0.05, (sp.distance || 1000) / 1000);
      const paceSec = Math.round((sp.moving_time || sp.elapsed_time || 420) / spDistKm);
      return {
        kmLabel: spDistKm < 0.95 ? spDistKm.toFixed(1).replace('.', ',') : String(sp.split || idx + 1),
        startKm: idx,
        endKm: Math.min(distKm, idx + spDistKm),
        paceStr: formatMMSS(paceSec),
        paceSec,
        elev: Math.round(sp.elevation_difference || 0),
        note: `Split Km ${sp.split || idx + 1} dari Strava API (${formatMMSS(paceSec)} /km, elevasi ${Math.round(sp.elevation_difference || 0)} m).`
      };
    });

    if (splits.length) {
      const minSp = Math.min(...splits.map(s => s.paceSec));
      splits.forEach(s => { if (s.paceSec === minSp) s.isFastest = true; });
    }

    const avgCad = detail.average_cadence
      ? Math.round(detail.average_cadence * (detail.average_cadence < 115 ? 2 : 1))
      : (cadSeries.length ? Math.round(cadSeries.reduce((a, b) => a + b, 0) / cadSeries.length) : 155);
    const maxCad = cadSeries.length ? Math.max(...cadSeries) : avgCad;
    const avgElev = elevSeries.length ? (elevSeries.reduce((a, b) => a + b, 0) / elevSeries.length) : 0;

    res.status(200).json({
      id: `strava-${detail.id}`,
      title: `${detail.name} · ${distKm.toFixed(2).replace('.', ',')} km`,
      sourceLabel: 'Tersinkron Langsung dari Strava API v3',
      dateLabel: new Date(detail.start_date_local).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
      distKm: Math.max(0.1, distKm),
      movingSec: detail.moving_time || 60,
      elapsedSec: detail.elapsed_time || detail.moving_time || 60,
      avgCad,
      maxCad,
      avgElev,
      splits: splits.length ? splits : [{ kmLabel: '1', startKm: 0, endKm: distKm, paceStr: formatMMSS(Math.round((detail.moving_time || 420) / Math.max(0.1, distKm))), paceSec: Math.round((detail.moving_time || 420) / Math.max(0.1, distKm)), elev: 0, isFastest: true, note: 'Ringkasan aktivitas Strava.' }],
      distPoints: distPoints.length >= 2 ? distPoints : [0, distKm],
      paceSeries: paceSeries.length >= 2 ? paceSeries : [7.5, 7.5],
      cadSeries: cadSeries.length >= 2 ? cadSeries : [avgCad, avgCad],
      elevSeries: elevSeries.length >= 2 ? elevSeries : [avgElev, avgElev]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
