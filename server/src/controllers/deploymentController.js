const mongoose = require('mongoose');
const Deployment = require('../models/Deployment');
const Service = require('../models/Service');

const isValidId = (id) => mongoose.isObjectIdOrHexString(id);

const invalidId = (res) =>
  res.status(400).json({ success: false, message: 'Invalid ObjectId' });

const notFound = (res) =>
  res.status(404).json({ success: false, message: 'Deployment not found' });

const getOwnedServiceIds = (ownerId) => Service.find({ owner: ownerId }).distinct('_id');

const createDeployment = async (req, res) => {
  const service = await Service.findOne({
    _id: req.body.service,
    owner: req.user._id,
  });
  if (!service) {
    return res.status(404).json({ success: false, message: 'Service not found' });
  }

  const deployment = await Deployment.create({
    ...req.body,
    deployedBy: req.user._id,
  });
  await deployment.populate('service', 'name');

  return res.status(201).json({ success: true, item: deployment });
};

const listDeployments = async (req, res) => {
  const { service, status, environment, page, limit } = req.validatedQuery;
  const serviceIds = await getOwnedServiceIds(req.user._id);
  const filter = { service: { $in: serviceIds } };

  if (service) {
    if (!isValidId(service)) return invalidId(res);
    const serviceId = new mongoose.Types.ObjectId(service);
    if (!serviceIds.some((id) => id.equals(serviceId))) {
      return res.status(200).json({
        success: true,
        items: [],
        pagination: { page, limit, total: 0, pages: 0 },
      });
    }
    filter.service = serviceId;
  }
  if (status) filter.status = status;
  if (environment) filter.environment = environment;

  const [items, total] = await Promise.all([
    Deployment.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('service', 'name'),
    Deployment.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

const getDeployment = async (req, res) => {
  if (!isValidId(req.params.id)) return invalidId(res);

  const serviceIds = await getOwnedServiceIds(req.user._id);
  const deployment = await Deployment.findOne({
    _id: req.params.id,
    service: { $in: serviceIds },
  }).populate('service', 'name');
  if (!deployment) return notFound(res);

  return res.status(200).json({ success: true, item: deployment });
};

const updateDeployment = async (req, res) => {
  if (!isValidId(req.params.id)) return invalidId(res);

  const serviceIds = await getOwnedServiceIds(req.user._id);
  const deployment = await Deployment.findOneAndUpdate(
    { _id: req.params.id, service: { $in: serviceIds } },
    { $set: req.body },
    { new: true, runValidators: true }
  ).populate('service', 'name');
  if (!deployment) return notFound(res);

  return res.status(200).json({ success: true, item: deployment });
};

const deleteDeployment = async (req, res) => {
  if (!isValidId(req.params.id)) return invalidId(res);

  const serviceIds = await getOwnedServiceIds(req.user._id);
  const deployment = await Deployment.findOneAndDelete({
    _id: req.params.id,
    service: { $in: serviceIds },
  });
  if (!deployment) return notFound(res);

  return res.status(200).json({ success: true, message: 'Deployment deleted' });
};

module.exports = {
  createDeployment,
  listDeployments,
  getDeployment,
  updateDeployment,
  deleteDeployment,
};
