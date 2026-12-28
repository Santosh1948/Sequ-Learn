const sequelize = require("../config/database");

const Organization = require("./organization.model");
const Branch = require("./branch.model");
const Department = require("./department.model");

const OrganizationMembership = require("./organization-membership.model")(
    sequelize
);

const OrganizationInvitation = require("./organization-invitation.model")(
    sequelize
);

const MembershipRoleAssignment = require(
    "./membership-role-assignment.model"
)(sequelize);

const OrganizationAuditLog = require(
    "./organization-audit-log.model"
)(sequelize);

const OrganizationNotificationOutbox = require(
    "./organization-notification-outbox.model"
)(sequelize);

// Organization -> Branches
Organization.hasMany(Branch, {
    foreignKey: "organizationId",
    as: "branches",
    onDelete: "RESTRICT"
});

Branch.belongsTo(Organization, {
    foreignKey: "organizationId",
    as: "organization"
});

// Organization -> Departments
Organization.hasMany(Department, {
    foreignKey: "organizationId",
    as: "departments",
    onDelete: "RESTRICT"
});

Department.belongsTo(Organization, {
    foreignKey: "organizationId",
    as: "organization"
});

// Branch -> Departments
Branch.hasMany(Department, {
    foreignKey: "branchId",
    as: "departments",
    onDelete: "RESTRICT"
});

Department.belongsTo(Branch, {
    foreignKey: "branchId",
    as: "branch"
});

// Organization -> Memberships
Organization.hasMany(OrganizationMembership, {
    foreignKey: "organizationId",
    as: "memberships"
});

OrganizationMembership.belongsTo(Organization, {
    foreignKey: "organizationId",
    as: "organization"
});

// Organization -> Invitations
Organization.hasMany(OrganizationInvitation, {
    foreignKey: "organizationId",
    as: "invitations"
});

OrganizationInvitation.belongsTo(Organization, {
    foreignKey: "organizationId",
    as: "organization"
});

// Organization -> Role assignments
Organization.hasMany(MembershipRoleAssignment, {
    foreignKey: "organizationId",
    as: "roleAssignments"
});

MembershipRoleAssignment.belongsTo(Organization, {
    foreignKey: "organizationId",
    as: "organization"
});

// Membership -> Role assignments
OrganizationMembership.hasMany(MembershipRoleAssignment, {
    foreignKey: "membershipId",
    as: "roleAssignments"
});

MembershipRoleAssignment.belongsTo(OrganizationMembership, {
    foreignKey: "membershipId",
    as: "membership"
});

// Branch -> Invitations and role assignments
Branch.hasMany(OrganizationInvitation, {
    foreignKey: "branchId",
    as: "invitations"
});

OrganizationInvitation.belongsTo(Branch, {
    foreignKey: "branchId",
    as: "branch"
});

Branch.hasMany(MembershipRoleAssignment, {
    foreignKey: "branchId",
    as: "roleAssignments"
});

MembershipRoleAssignment.belongsTo(Branch, {
    foreignKey: "branchId",
    as: "branch"
});

// Department -> Invitations and role assignments
Department.hasMany(OrganizationInvitation, {
    foreignKey: "departmentId",
    as: "invitations"
});

OrganizationInvitation.belongsTo(Department, {
    foreignKey: "departmentId",
    as: "department"
});

Department.hasMany(MembershipRoleAssignment, {
    foreignKey: "departmentId",
    as: "roleAssignments"
});

MembershipRoleAssignment.belongsTo(Department, {
    foreignKey: "departmentId",
    as: "department"
});

// Organization -> Audit logs
Organization.hasMany(OrganizationAuditLog, {
    foreignKey: "organizationId",
    as: "auditLogs"
});

OrganizationAuditLog.belongsTo(Organization, {
    foreignKey: "organizationId",
    as: "organization"
});

// Organization -> Notification outbox
Organization.hasMany(OrganizationNotificationOutbox, {
    foreignKey: "organizationId",
    as: "notificationOutbox"
});

OrganizationNotificationOutbox.belongsTo(Organization, {
    foreignKey: "organizationId",
    as: "organization"
});

// Invitation -> Notification outbox
OrganizationInvitation.hasMany(OrganizationNotificationOutbox, {
    foreignKey: "invitationId",
    as: "notificationOutbox"
});

OrganizationNotificationOutbox.belongsTo(OrganizationInvitation, {
    foreignKey: "invitationId",
    as: "invitation"
});

module.exports = {
    sequelize,
    Organization,
    Branch,
    Department,
    OrganizationMembership,
    OrganizationInvitation,
    MembershipRoleAssignment,
    OrganizationAuditLog,
    OrganizationNotificationOutbox
};