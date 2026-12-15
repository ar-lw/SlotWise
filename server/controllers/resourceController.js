const resourceService = require('../services/resourceService');
const { sendSuccess } = require('../utils/response');
const { RESOURCE_CATEGORIES } = require('../utils/bookingRules');

/** GET /api/resources */
async function list(req, res) {
  const { search, category, includeInactive } = req.query;
  const resources = await resourceService.listResources({
    search,
    category,
    includeInactive,
    user: req.user,
  });
  return sendSuccess(res, 200, { resources, categories: RESOURCE_CATEGORIES });
}

/** GET /api/resources/:id */
async function getOne(req, res) {
  const resource = await resourceService.getResourceById(req.params.id, { user: req.user });
  return sendSuccess(res, 200, { resource });
}

/** POST /api/resources (admin) */
async function create(req, res) {
  const resource = await resourceService.createResource(req.body, req.user._id);
  return sendSuccess(res, 201, { resource }, 'Resource created');
}

/** PUT /api/resources/:id (admin) */
async function update(req, res) {
  const resource = await resourceService.updateResource(req.params.id, req.body);
  return sendSuccess(res, 200, { resource }, 'Resource updated');
}

/** PATCH /api/resources/:id/status (admin) */
async function updateStatus(req, res) {
  const { isActive } = req.body;
  const { resource, affectedBookings } = await resourceService.setResourceStatus(
    req.params.id,
    isActive
  );
  return sendSuccess(
    res,
    200,
    { resource, affectedBookings },
    isActive ? 'Resource activated' : 'Resource deactivated'
  );
}

module.exports = { list, getOne, create, update, updateStatus };
