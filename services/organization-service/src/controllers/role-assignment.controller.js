const roleAssignmentService = require(
  "../services/role-assignment.service"
);

const getMemberRoleAssignments = async (req, res, next) => {
  try {
    const assignments =
      await roleAssignmentService.getMemberRoleAssignments(
        req.params.organizationId,
        req.params.membershipId,
        req.validatedQuery.includeRevoked
      );

    return res.status(200).json({
      success: true,
      message: "Role assignments retrieved successfully.",
      data: assignments,
    });
  } catch (error) {
    next(error);
  }
};

const assignRole = async (req, res, next) => {
  try {
    const assignment = await roleAssignmentService.assignRole(
      req.params.organizationId,
      req.params.membershipId,
      req.body,
      req.auth.userId
    );

    return res.status(201).json({
      success: true,
      message: "Role assigned successfully.",
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};

const updateRoleAssignment = async (req, res, next) => {
  try {
    const assignment =
      await roleAssignmentService.updateRoleAssignment(
        req.params.organizationId,
        req.params.membershipId,
        req.params.assignmentId,
        req.body,
        req.auth.userId
      );

    return res.status(200).json({
      success: true,
      message: "Role assignment updated successfully.",
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};

const revokeRoleAssignment = async (req, res, next) => {
  try {
    const assignment =
      await roleAssignmentService.revokeRoleAssignment(
        req.params.organizationId,
        req.params.membershipId,
        req.params.assignmentId,
        req.auth.userId
      );

    return res.status(200).json({
      success: true,
      message: "Role assignment revoked successfully.",
      data: assignment,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMemberRoleAssignments,
  assignRole,
  updateRoleAssignment,
  revokeRoleAssignment,
};