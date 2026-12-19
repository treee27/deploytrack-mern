const Service = require('../models/Service');
const Deployment = require('../models/Deployment');

const isValidId = (id) => typeof id === 'string' && /^[a-f\d]{24}$/i.test(id);

const invalidId = (res) =>
  res.status(400).json({ success: false, message: 'Invalid service ID' });

const notFound = (res) =>
  res.status(404).json({ success: false, message: 'Service not found' });

const createService = async (req, res) => {
  const service = await Service.create({
    ...req.body,
    owner: req.user._id,
  });

  return res.status(201).json({ success: true, item: service });
};

const listServices = async (req, res) => {
  const { environment, status, q, page, limit } = req.validatedQuery;
  const filter = { owner: req.user._id };

  if (environment) filter.environment = environment;
  if (status) filter.status = status;
  if (q) filter.name = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };

  const [items, total] = await Promise.all([
    Service.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Service.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    items,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
};

const getService = async (req, res) => {
  if (!isValidId(req.params.id)) return invalidId(res);

  const service = await Service.findOne({ _id: req.params.id, owner: req.user._id });
  if (!service) return notFound(res);

  return res.status(200).json({ success: true, item: service });
};

const updateService = async (req, res) => {
  if (!isValidId(req.params.id)) return invalidId(res);

  const service = await Service.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!service) return notFound(res);

  return res.status(200).json({ success: true, item: service });
};

const deleteService = async (req, res) => {
  if (!isValidId(req.params.id)) return invalidId(res);

  const service = await Service.findOne({
    _id: req.params.id,
    owner: req.user._id,
  });
  if (!service) return notFound(res);

  await Deployment.deleteMany({ service: service._id });
  await Service.deleteOne({ _id: service._id, owner: req.user._id });

  return res.status(200).json({ success: true, message: 'Service deleted' });
};

module.exports = {
  createService,
  listServices,
  getService,
  updateService,
  deleteService,
};
