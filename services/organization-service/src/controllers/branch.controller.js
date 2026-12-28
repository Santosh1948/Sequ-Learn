const branchService = require("../services/branch.service");

const createBranch = async (req, res, next) => {
  try {
    const branch = await branchService.createBranch(
      req.params.organizationId,
      req.body,
      req.auth.userId
    );

    return res.status(201).json({
      success: true,
      message: "Branch created successfully.",
      data: branch,
    });
  } catch (error) {
    next(error);
  }
};

const getBranches = async (req, res, next) => {
  try {
    const result = await branchService.getBranches(
      req.params.organizationId,
      req.validatedQuery
    );

    return res.status(200).json({
      success: true,
      message: "Branches retrieved successfully.",
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getBranchById = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      message: "Branch retrieved successfully.",
      data: req.authorizedResource,
    });
  } catch (error) {
    next(error);
  }
};

const updateBranch = async (req, res, next) => {
  try {
    const branch = await branchService.updateBranch(
      req.params.organizationId,
      req.params.branchId,
      req.body,
      req.auth.userId
    );

    return res.status(200).json({
      success: true,
      message: "Branch updated successfully.",
      data: branch,
    });
  } catch (error) {
    next(error);
  }
};

const updateBranchStatus = async (req, res, next) => {
  try {
    const branch = await branchService.updateBranchStatus(
      req.params.organizationId,
      req.params.branchId,
      req.body.status,
      req.auth.userId
    );

    return res.status(200).json({
      success: true,
      message: "Branch status updated successfully.",
      data: branch,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBranch,
  getBranches,
  getBranchById,
  updateBranch,
  updateBranchStatus,
};