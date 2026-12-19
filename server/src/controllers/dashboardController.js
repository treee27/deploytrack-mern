const mongoose = require('mongoose');
const Deployment = require('../models/Deployment');
const Service = require('../models/Service');

const getStats = async (req, res) => {
  const ownerId = new mongoose.Types.ObjectId(req.user._id);
  const serviceIds = await Service.find({ owner: ownerId }).distinct('_id');
  const deploymentMatch = { service: { $in: serviceIds } };

  const [
    totalServices,
    totalDeployments,
    deploymentsByStatus,
    deploymentsByEnvironment,
    recentDeployments,
    latestDeploymentPerService,
  ] = await Promise.all([
    Service.countDocuments({ owner: ownerId }),
    Deployment.countDocuments(deploymentMatch),
    Deployment.aggregate([
      { $match: deploymentMatch },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Deployment.aggregate([
      { $match: deploymentMatch },
      { $group: { _id: '$environment', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, environment: '$_id', count: 1 } },
    ]),
    Deployment.find(deploymentMatch)
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('service', 'name'),
    Deployment.aggregate([
      { $match: deploymentMatch },
      { $sort: { createdAt: -1, _id: -1 } },
      { $group: { _id: '$service', deployment: { $first: '$$ROOT' } } },
      { $replaceRoot: { newRoot: '$deployment' } },
      {
        $lookup: {
          from: Service.collection.name,
          let: { serviceId: '$service' },
          pipeline: [
            { $match: { $expr: { $and: [
              { $eq: ['$_id', '$$serviceId'] },
              { $eq: ['$owner', ownerId] },
            ] } } },
            { $project: { name: 1 } },
          ],
          as: 'service',
        },
      },
      { $unwind: '$service' },
      { $sort: { createdAt: -1 } },
    ]),
  ]);

  return res.status(200).json({
    success: true,
    data: {
      totalServices,
      totalDeployments,
      deploymentsByStatus,
      deploymentsByEnvironment,
      recentDeployments,
      latestDeploymentPerService,
    },
  });
};

module.exports = { getStats };
