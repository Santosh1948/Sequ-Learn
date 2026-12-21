const assert = require("node:assert/strict");

const {
  employeeOnboardedSchema
} = require("../src/validators/employee-event.validator");

const validEvent = {
  eventId: "550e8400-e29b-41d4-a716-446655440000",
  eventType: "employee.onboarded",
  eventVersion: 1,
  occurredAt: "2026-12-21T12:00:00.000Z",

  data: {
    employeeId: "550e8400-e29b-41d4-a716-446655440001",
    organizationId: "550e8400-e29b-41d4-a716-446655440002",
    firstName: "Rahul",
    lastName: "Sharma",
    email: "RAHUL@example.com",
    invitedByUserId: "550e8400-e29b-41d4-a716-446655440003"
  }
};

// Valid event
const validResult = employeeOnboardedSchema.validate(validEvent);

assert.equal(validResult.error, undefined);
assert.equal(validResult.value.data.email, "rahul@example.com");

// Invalid event type
const invalidResult = employeeOnboardedSchema.validate({
  ...validEvent,
  eventType: "employee.deleted"
});

assert.ok(invalidResult.error);

// Missing employee ID
const missingEmployee = employeeOnboardedSchema.validate({
  ...validEvent,
  data: {
    ...validEvent.data,
    employeeId: undefined
  }
});

assert.ok(missingEmployee.error);

// Reject unexpected role assignment
const unexpectedRole = employeeOnboardedSchema.validate({
  ...validEvent,
  data: {
    ...validEvent.data,
    role: "SUPER_ADMIN"
  }
});

assert.ok(unexpectedRole.error);

console.log("All employee onboarding event tests passed.");