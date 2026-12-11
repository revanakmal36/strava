const { clearSessionCookie } = require('./_cookie');

module.exports = (req, res) => {
  clearSessionCookie(res);
  res.status(200).json({ ok: true });
};
