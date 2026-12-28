const invitationService = require(
  "../services/organization-invitation.service"
);

const createInvitation = async (req, res, next) => {
  try {
    const result =
      await invitationService.createOrganizationInvitation(
        req.params.organizationId,
        req.body,
        req.auth
      );

    return res.status(201).json({
      success: true,
      message: "Organization invitation created successfully. Email delivery is scheduled.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const acceptInvitation = async (req, res, next) => {
  try {
    const result = await invitationService.acceptOrganizationInvitation(
      req.body.token,
      req.auth
    );

    return res.status(200).json({
      success: true,
      message: result.alreadyAccepted
        ? "Invitation was already accepted."
        : "Invitation accepted successfully.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createInvitation,
  acceptInvitation,
};
