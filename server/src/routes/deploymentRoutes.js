const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const Deployment = require('../models/Deployment');
const {
  createDeployment,
  listDeployments,
  getDeployment,
  updateDeployment,
  deleteDeployment,
} = require('../controllers/deploymentController');

const router = express.Router();
const statuses = Deployment.schema.path('status').enumValues;
const environments = Deployment.schema.path('environment').enumValues;

const createSchema = z.object({
  service: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid service ObjectId'),
  environment: z.enum(environments),
  version: z.string().optional(),
  status: z.enum(statuses).optional(),
  notes: z.string().max(500).optional(),
});

const updateSchema = z.object({
  status: z.enum(statuses).optional(),
  notes: z.string().max(500).optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one field must be provided');

const listQuerySchema = z.object({
  service: z.string().optional(),
  status: z.enum(statuses).optional(),
  environment: z.enum(environments).optional(),
  page: z.coerce.number().int().positive().max(10000).default(1),
  limit: z.coerce.number().int().positive().max(50).default(10),
});

const authenticateUser = (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.user.id)) {
    return res.status(401).json({ success: false, message: 'Invalid authentication token' });
  }

  req.user._id = new mongoose.Types.ObjectId(req.user.id);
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

router.use(auth, authenticateUser);
router.post('/', validate(createSchema), createDeployment);
router.get('/', validateQuery, listDeployments);
router.get('/:id', getDeployment);
router.patch('/:id', validate(updateSchema), updateDeployment);
router.delete('/:id', deleteDeployment);

module.exports = router;
