const EventInbox = require("./event-inbox.model");
const RefreshToken = require("./refresh-token.model");
const Invitation = require("./invitation.model");
const { sequelize } = require("../config/database");
const Session = require("./session.model");
const User = require("./user.model");
const Role = require("./role.model");
const Permission = require("./permission.model");
const RolePermission = require("./role-permission.model");

const PlatformRoleAssignment = require(
  "./platform-role-assignment.model"
);
const AuthAuditLog = require("./auth-audit-log.model");

// Role <-> Permission: Many-to-Many

Role.belongsToMany(Permission, {
  through: RolePermission,
  foreignKey: "roleId",
  otherKey: "permissionId",
  as: "permissions"
});

Permission.belongsToMany(Role, {
  through: RolePermission,
  foreignKey: "permissionId",
  otherKey: "roleId",
  as: "roles"
});

// User -> Platform Role Assignments: One-to-Many

User.hasMany(PlatformRoleAssignment, {
  foreignKey: "userId",
  as: "platformRoleAssignments"
});

PlatformRoleAssignment.belongsTo(User, {
  foreignKey: "userId",
  as: "user"
});

// Role -> Platform Role Assignments: One-to-Many

Role.hasMany(PlatformRoleAssignment, {
  foreignKey: "roleId",
  as: "platformAssignments"
});

PlatformRoleAssignment.belongsTo(Role, {
  foreignKey: "roleId",
  as: "role"
});

// User -> Assignments made by that user

User.hasMany(PlatformRoleAssignment, {
  foreignKey: "assignedBy",
  as: "platformAssignmentsMade"
});

PlatformRoleAssignment.belongsTo(User, {
  foreignKey: "assignedBy",
  as: "assignedByUser"
});

User.hasMany(AuthAuditLog, {
  foreignKey: "actorUserId",
  as: "auditActions"
});

User.hasMany(AuthAuditLog, {
  foreignKey: "targetUserId",
  as: "auditEvents"
});

AuthAuditLog.belongsTo(User, {
  foreignKey: "actorUserId",
  as: "actor"
});

AuthAuditLog.belongsTo(User, {
  foreignKey: "targetUserId",
  as: "target"
});

// User -> Invitations received

User.hasMany(Invitation, {
  foreignKey: "userId",
  as: "invitations"
});

Invitation.belongsTo(User, {
  foreignKey: "userId",
  as: "user"
});

// User -> Invitations sent by an administrator

User.hasMany(Invitation, {
  foreignKey: "invitedByUserId",
  as: "invitationsSent"
});

Invitation.belongsTo(User, {
  foreignKey: "invitedByUserId",
  as: "invitedBy"
});

// User -> Sessions (One-to-Many)

User.hasMany(Session, {
  foreignKey: "userId",
  as: "sessions"
});

Session.belongsTo(User, {
  foreignKey: "userId",
  as: "user"
});

// Session -> Refresh Tokens (One-to-Many)

Session.hasMany(RefreshToken, {
  foreignKey: "sessionId",
  as: "refreshTokens"
});

RefreshToken.belongsTo(Session, {
  foreignKey: "sessionId",
  as: "session"
});

// Refresh Token -> Replacement Token (Self Association)

RefreshToken.belongsTo(RefreshToken, {
  foreignKey: "replacedById",
  as: "replacedBy"
});

RefreshToken.hasOne(RefreshToken, {
  foreignKey: "replacedById",
  as: "previousToken"
});

module.exports = {
    sequelize,
    User,
    Role,
    Permission,
    RolePermission,
    PlatformRoleAssignment,
    AuthAuditLog,
    Invitation,
    Session,
    RefreshToken,
    EventInbox
};
