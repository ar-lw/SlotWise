const statsService = require('../services/statsService');
const { sendSuccess } = require('../utils/response');

/** GET /api/admin/stats */
async function stats(req, res) {
  const data = await statsService.getAdminStats();
  return sendSuccess(res, 200, data);
}

module.exports = { stats };
