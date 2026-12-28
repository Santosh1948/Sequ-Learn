
const organizationService = require("../services/organization.service");

const createOrganization = async (req, res, next) => {
  try {
    const organization = await organizationService.createOrganization(
      req.body,
      req.auth.userId
    );

    return res.status(201).json({
      success: true,
      message: "Organization created successfully.",
      data: organization,
    });
  } catch (error) {
    next(error);
  }
};

const getOrganizationById = async (req, res, next) => {
  try {
    const organization = await organizationService.getOrganizationById(
      req.params.organizationId
    );

    return res.status(200).json({
      success: true,
      message: "Organization retrieved successfully.",
      data: organization,
    });
  } catch (error) {
    next(error);
  }
};

const getOrganizations = async (req, res, next) => {
  try {
    const result = await organizationService.getOrganizations(
      req.validatedQuery
    );

    return res.status(200).json({
      success: true,
      message: "Organizations retrieved successfully.",
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const updateOrganization = async (req, res, next) => {
  try {
    const organization =
      await organizationService.updateOrganization(
        req.params.organizationId,
        req.body,
        req.auth.userId
      );

    return res.status(200).json({
      success: true,
      message: "Organization updated successfully.",
      data: organization,
    });
  } catch (error) {
    next(error);
  }
};

const updateOrganizationStatus = async (req, res, next) => {
  try {
    const result =
      await organizationService.updateOrganizationStatus(
        req.params.organizationId,
        req.body.status,
        req.auth.userId
      );

    return res.status(200).json({
      success: true,
      message: result.changed
        ? "Organization status updated successfully."
        : "Organization already has the requested status.",
      data: result.organization,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrganization,
  getOrganizationById,
  getOrganizations,
  updateOrganization,
  updateOrganizationStatus,
};
