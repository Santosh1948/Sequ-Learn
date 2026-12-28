const invitationService = require(
  "../services/organization-invitation.service"
);

const getInvitations = async (req, res, next) => {
  try {
    const result =
      await invitationService.getOrganizationInvitations(
        req.params.organizationId,
        req.validatedQuery
      );

    return res.status(200).json({
      success: true,
      message: "Invitations retrieved successfully.",
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

const getInvitationById = async (req, res, next) => {
  try {
    const invitation =
      await invitationService.getOrganizationInvitationById(
        req.params.organizationId,
        req.params.invitationId
      );

    return res.status(200).json({
      success: true,
      message: "Invitation retrieved successfully.",
      data: invitation,
    });
  } catch (error) {
    next(error);
  }
};

const revokeInvitation = async (req, res, next) => {
  try {
    const result =
      await invitationService.revokeOrganizationInvitation(
        req.params.organizationId,
        req.params.invitationId,
        req.auth.userId
      );

    return res.status(200).json({
      success: true,
      message: result.alreadyRevoked
        ? "Invitation was already revoked."
        : "Invitation revoked successfully.",
      data: result.invitation,
    });
  } catch (error) {
    next(error);
  }
};

const resendInvitation = async (req, res, next) => {
  try {
    const result =
      await invitationService.resendOrganizationInvitation(
        req.params.organizationId,
        req.params.invitationId,
        req.auth.userId
      );

    return res.status(202).json({
      success: true,
      message: "Invitation resend has been scheduled.",
      data: result,
    });
  } catch (error) {
    if (error.retryAfterSeconds) {
      res.set(
        "Retry-After",
        String(error.retryAfterSeconds)
      );
    }

    next(error);
  }
};

module.exports = {
  getInvitations,
  getInvitationById,
  revokeInvitation,
  resendInvitation,
};