const membershipService = require(
  "../services/membership.service"
);

const getOrganizationMembers = async (req, res, next) => {
  try {
    const result =
      await membershipService.getOrganizationMembers(
        req.params.organizationId,
        req.validatedQuery
      );

    return res.status(200).json({
      success: true,
      message: "Organization members retrieved successfully.",
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getMemberById = async (req, res, next) => {
  try {
    const membership = await membershipService.getMemberById(
      req.params.organizationId,
      req.params.membershipId
    );

    return res.status(200).json({
      success: true,
      message: "Organization member retrieved successfully.",
      data: membership,
    });
  } catch (error) {
    next(error);
  }
};

const suspendMembership = async (req, res, next) => {
  try {
    const membership = await membershipService.suspendMembership(
      req.params.organizationId,
      req.params.membershipId,
      req.auth.userId
    );

    return res.status(200).json({
      success: true,
      message: "Organization membership suspended successfully.",
      data: membership,
    });
  } catch (error) {
    next(error);
  }
};

const reactivateMembership = async (req, res, next) => {
  try {
    const membership =
      await membershipService.reactivateMembership(
        req.params.organizationId,
        req.params.membershipId,
        req.auth.userId
      );

    return res.status(200).json({
      success: true,
      message: "Organization membership reactivated successfully.",
      data: membership,
    });
  } catch (error) {
    next(error);
  }
};

const removeMembership = async (req, res, next) => {
  try {
    const membership = await membershipService.removeMembership(
      req.params.organizationId,
      req.params.membershipId,
      req.auth.userId
    );

    return res.status(200).json({
      success: true,
      message: "Organization membership removed successfully.",
      data: membership,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getOrganizationMembers,
  getMemberById,
  suspendMembership,
  reactivateMembership,
  removeMembership,
};