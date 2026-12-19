const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createService,
  listServices,
  getService,
  updateService,
  deleteService,
} = require('../controllers/serviceController');
const Service = require('../models/Service');

const router = express.Router();
const environments = Service.schema.path('environment').enumValues;
const statuses = Service.schema.path('status').enumValues;

const createServiceSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().max(500).optional(),
  repositoryUrl: z.string().trim().url().optional(),
  environment: z.enum(environments).optional(),
  status: z.enum(statuses).optional(),
});

const updateServiceSchema = createServiceSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one service field must be provided'
);

const listQuerySchema = z.object({
  environment: z.enum(environments).optional(),
  status: z.enum(statuses).optional(),
  q: z.string().max(100).optional(),
  page: z.coerce.number().int().positive().max(10000).default(1),
  limit: z.coerce.number().int().positive().max(50).default(10),
});

const setAuthenticatedUserId = (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.user.id)) {
    return res.status(401).json({ success: false, message: 'Invalid authentication token' });
  }

  req.user._id = req.user.id;
  return next();
};

const validateQuery = (req, res, next) => {
  const result = listQuerySchema.safeParse(req.query);
  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: 'Invalid query parameters',
      errors: result.error.issues.map(({ path, message }) => ({ path, message })),
    });
  }

  req.validatedQuery = result.data;
  return next();
};

router.use(auth, setAuthenticatedUserId);
router.post('/', validate(createServiceSchema), createService);
router.get('/', validateQuery, listServices);
router.get('/:id', getService);
router.put('/:id', validate(updateServiceSchema), updateService);
router.delete('/:id', deleteService);

module.exports = router;
