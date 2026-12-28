const organizationAdminService = require(
  "../services/organization-admin.service"
);

const transferOrganizationAdmin = async (req, res, next) => {
  try {
    const result =
      await organizationAdminService.transferOrganizationAdmin({
        organizationId: req.params.organizationId,
        currentMembershipId: req.organizationMembership.id,
        targetMembershipId: req.body.targetMembershipId,
        actorUserId: req.auth.userId,
      });

    return res.status(200).json({
      success: true,
      message: "Organization administrator transferred successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  transferOrganizationAdmin,
};
