
require("dotenv").config();

const crypto = require("node:crypto");
const readline = require("node:readline/promises");
const Joi = require("joi");

const {
  sequelize,
  User,
  Invitation,
  AuthAuditLog
} = require("../src/models");

const ACCOUNT_STATUS = require(
  "../src/constants/account-status"
);

const INVITATION_STATUS = require(
  "../src/constants/invitation-status"
);

const INVITATION_TYPE = require(
  "../src/constants/invitation-type"
);

const {
  generateSecureToken,
  hashToken
} = require("../src/utils/token.util");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const ask = (question) => rl.question(question);

const createDevelopmentInvitation = async () => {
  let transaction;

  try {
    // Never allow this utility in production.
    if (process.env.NODE_ENV !== "development") {
      throw new Error(
        "This CLI can only run in development environment."
      );
    }

    await sequelize.authenticate();

    console.log("MySQL connected successfully.\n");

    const firstNameInput = await ask("First name: ");
    const lastNameInput = await ask("Last name: ");
    const emailInput = await ask("Email: ");

    const nameSchema = Joi.string()
      .trim()
      .min(2)
      .max(50)
      .required();

    const firstName = nameSchema.validate(firstNameInput);
    const lastName = nameSchema.validate(lastNameInput);

    const email = Joi.string()
      .trim()
      .lowercase()
      .email()
      .max(254)
      .required()
      .validate(emailInput);

    if (firstName.error || lastName.error || email.error) {
      throw new Error("Invalid user details.");
    }

    // Check global identity
    const existingUser = await User.findOne({
      where: {
        email: email.value
      }
    });

    if (existingUser) {
      throw new Error(
        "This email already has a PerformX identity. " +
        "Duplicate identity creation is not allowed."
      );
    }

    // Generate raw token and store only its hash
    const rawToken = generateSecureToken(32);
    const tokenHash = hashToken(rawToken);

    // Local placeholder IDs.
    // Replace these with real service-owned IDs during integration.
    const organizationId = crypto.randomUUID();
    const employeeId = crypto.randomUUID();

    const now = new Date();

    // Invitation expiration: 24 hours
    const expiresAt = new Date(
      now.getTime() + 24 * 60 * 60 * 1000
    );

    transaction = await sequelize.transaction();

    // Create pending global identity
    const user = await User.create(
      {
        firstName: firstName.value,
        lastName: lastName.value,
        email: email.value,
        passwordHash: null,
        accountStatus: ACCOUNT_STATUS.PENDING_ACTIVATION,
        emailVerifiedAt: null
      },
      { transaction }
    );

    // Create invitation
    const invitation = await Invitation.create(
      {
        userId: user.id,
        organizationId,
        employeeId,
        invitationType: INVITATION_TYPE.ACCOUNT_ACTIVATION,
        invitedByUserId: null,
        tokenHash,
        status: INVITATION_STATUS.PENDING,
        expiresAt
      },
      { transaction }
    );

    // Record invitation creation
    await AuthAuditLog.create(
      {
        actorUserId: null,
        targetUserId: user.id,
        action: "ACCOUNT_INVITATION_CREATED",
        metadata: {
          source: "development_cli",
          invitationId: invitation.id,
          invitationType: invitation.invitationType
        },
        createdAt: now
      },
      { transaction }
    );

    await transaction.commit();

    console.log("\nAccount invitation created successfully.");
    console.log("User ID:", user.id);
    console.log("Invitation ID:", invitation.id);
    console.log("Email:", user.email);
    console.log("Status:", user.accountStatus);
    console.log("Expires:", expiresAt.toISOString());

    console.log("\nDEVELOPMENT ACTIVATION TOKEN:");
    console.log(rawToken);

    console.log(
      "\nUse this token once in the activation API."
    );

    console.log(
      "This raw token is not stored in MySQL."
    );

  } catch (error) {
    if (transaction && !transaction.finished) {
      await transaction.rollback();
    }

    throw error;

  } finally {
    rl.close();
    await sequelize.close();
  }
};

createDevelopmentInvitation().catch(error => {
  console.error("\nInvitation creation failed:", error.message);
  process.exitCode = 1;
});
