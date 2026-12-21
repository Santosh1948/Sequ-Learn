
require("dotenv").config();

const readline = require("node:readline");
const bcrypt = require("bcrypt");

const {
  sequelize,
  User,
  Role,
  Permission,
  RolePermission,
  PlatformRoleAssignment,
  AuthAuditLog
} = require("../src/models");

const ACCOUNT_STATUS = require(
  "../src/constants/account-status"
);

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

// Read password without displaying its characters
function askHidden(question) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    const stdout = process.stdout;

    if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
      reject(new Error("Run this command in an interactive terminal."));
      return;
    }

    let password = "";

    const cleanup = () => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
    };

    const onData = chunk => {
      for (const char of chunk) {
        if (char === "\u0003") {
          cleanup();
          stdout.write("\n");
          reject(new Error("Bootstrap cancelled."));
          return;
        }

        if (char === "\r" || char === "\n") {
          cleanup();
          stdout.write("\n");
          resolve(password);
          return;
        }

        if (char === "\u007f" || char === "\b") {
          password = password.slice(0, -1);
        } else {
          password += char;
        }
      }
    };

    stdout.write(question);

    stdin.setRawMode(true);
    stdin.setEncoding("utf8");
    stdin.resume();
    stdin.on("data", onData);
  });
}

async function bootstrapSuperAdmin() {
  let transaction;

  try {
    await sequelize.authenticate();

    console.log("MySQL connected.");

    // Collect administrator details
    const firstName = await ask("First name: ");
    const lastName = await ask("Last name: ");

    const email = (await ask("Email: "))
      .trim()
      .toLowerCase();

    if (
      !firstName ||
      firstName.length < 2 ||
      firstName.length > 50 ||
      !lastName ||
      lastName.length < 2 ||
      lastName.length > 50
    ) {
      throw new Error("Invalid first name or last name.");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Invalid email address.");
    }

    const emailConfirmation = await ask(
      "Type the email again to confirm: "
    );

    if (emailConfirmation.trim().toLowerCase() !== email) {
      throw new Error("Email confirmation does not match.");
    }

    const confirmation = await ask(
      "Type I CONFIRM THIS IS MY ADMIN ACCOUNT: "
    );

    if (confirmation !== "I CONFIRM THIS IS MY ADMIN ACCOUNT") {
      throw new Error("Admin confirmation failed.");
    }

    let password = await askHidden("Password: ");
    const confirmPassword = await askHidden("Confirm password: ");

    if (password !== confirmPassword) {
      throw new Error("Passwords do not match.");
    }

    const passwordBytes = Buffer.byteLength(password, "utf8");

    if (passwordBytes < 12 || passwordBytes > 72) {
      throw new Error(
        "Password must contain 12 to 72 UTF-8 bytes."
      );
    }

    // Hash password before database storage
    const passwordHash = await bcrypt.hash(password, 12);

    // Password is no longer needed in application logic
    password = undefined;

    transaction = await sequelize.transaction();

    // Bootstrap must only run when no platform admin exists
    const existingAdminCount =
      await PlatformRoleAssignment.count({
        include: [
          {
            model: Role,
            as: "role",
            where: { code: "SUPER_ADMIN" },
            required: true
          }
        ],
        transaction
      });

    if (existingAdminCount > 0) {
      throw new Error(
        "SUPER_ADMIN already exists. Bootstrap is disabled."
      );
    }

    // Find and validate seeded system role
    const superAdminRole = await Role.findOne({
      where: {
        code: "SUPER_ADMIN",
        scopeType: "PLATFORM",
        isSystem: true,
        isActive: true
      },
      transaction
    });

    if (!superAdminRole) {
      throw new Error(
        "Valid SUPER_ADMIN platform role was not found."
      );
    }

    // Ensure seeded SUPER_ADMIN has every active permission
    const activePermissions = await Permission.findAll({
      attributes: ["id"],
      where: { isActive: true },
      transaction
    });

    const assignedPermissions = await RolePermission.count({
      where: { roleId: superAdminRole.id },
      transaction
    });

    if (
      activePermissions.length === 0 ||
      assignedPermissions !== activePermissions.length
    ) {
      throw new Error(
        "SUPER_ADMIN permission assignments are incomplete."
      );
    }

    // Prevent attaching bootstrap privileges to an existing identity
    const existingUser = await User.findOne({
      where: { email },
      transaction
    });

    if (existingUser) {
      throw new Error(
        "This email already has an account. Bootstrap requires a new, verified admin identity."
      );
    }

    const now = new Date();

    // Create initial platform administrator
    const admin = await User.create(
      {
        firstName,
        lastName,
        email,
        passwordHash,
        accountStatus: ACCOUNT_STATUS.ACTIVE,
        emailVerifiedAt: now
      },
      { transaction }
    );

    // Assign platform role
    await PlatformRoleAssignment.create(
      {
        userId: admin.id,
        roleId: superAdminRole.id,
        assignedBy: null
      },
      { transaction }
    );

    // Record initial bootstrap event
    await AuthAuditLog.create(
      {
        actorUserId: null,
        targetUserId: admin.id,
        action: "SUPER_ADMIN_BOOTSTRAPPED",
        metadata: {
          source: "one_time_cli_bootstrap",
          roleCode: "SUPER_ADMIN"
        },
        createdAt: now
      },
      { transaction }
    );

    await transaction.commit();

    console.log("\nSUPER_ADMIN created successfully.");
    console.log("User ID:", admin.id);
    console.log("Email:", admin.email);
    console.log("Account status:", admin.accountStatus);
    console.log("Assigned role: SUPER_ADMIN");
    console.log("Bootstrap audit record created.");

  } catch (error) {
    if (transaction && !transaction.finished) {
      await transaction.rollback();
    }

    throw error;

  } finally {
    await sequelize.close();
  }
}

bootstrapSuperAdmin().catch(error => {
  console.error("\nBootstrap failed:", error.message);
  process.exitCode = 1;
});
