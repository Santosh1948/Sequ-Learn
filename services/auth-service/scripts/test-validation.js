const assert = require("node:assert/strict");

const {
  loginSchema
} = require("../src/validators/auth.validator");

// Test 1: Valid request
const validLogin = loginSchema.validate({
  email: "  SANTOSH@example.com ",
  password: "StrongPassword123!"
});

assert.equal(validLogin.error, undefined);
assert.equal(validLogin.value.email, "santosh@example.com");

// Test 2: Invalid email
const invalidEmail = loginSchema.validate({
  email: "invalid-email",
  password: "StrongPassword123!"
});

assert.ok(invalidEmail.error);

// Test 3: Missing password
const missingPassword = loginSchema.validate({
  email: "santosh@example.com"
});

assert.ok(missingPassword.error);

// Test 4: Reject unauthorized extra fields
const unauthorizedRole = loginSchema.validate({
  email: "santosh@example.com",
  password: "StrongPassword123!",
  role: "SUPER_ADMIN"
});

assert.ok(unauthorizedRole.error);

console.log("All Joi validation tests passed.");