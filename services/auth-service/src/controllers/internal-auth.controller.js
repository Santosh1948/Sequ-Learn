const {
  User,
} = require("../models");

const authorizationService = require(
  "../services/authorization.service"
);

const introspectToken = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: [
        "id",
        "email",
        "isEmailVerified",
        "accountStatus",
      ],
    });

    if (!user || user.accountStatus !== "ACTIVE") {
      return res.status(401).json({
        success: false,
        message: "Invalid or inactive user account.",
      });
    }

    const platformRoles =
      await authorizationService.getPlatformRolesForUser(user.id);

    return res.status(200).json({
      success: true,
      data: {
        userId: user.id,
        email: user.email,
        emailVerified: Boolean(user.isEmailVerified),
        platformRoles,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  introspectToken,
};
