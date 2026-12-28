const escapeHtml = require("./helpers/escape-html");

const createOrganizationInvitationTemplate = ({
  organizationName,
  roleCode,
  invitationUrl,
  expiresAt,
}) => {
  if (
    !organizationName ||
    !roleCode ||
    !invitationUrl ||
    !expiresAt
  ) {
    throw new Error(
      "Organization invitation email data is incomplete."
    );
  }

  const url = new URL(invitationUrl);

  const configuredFrontendUrl = process.env.FRONTEND_URL;

  if (!configuredFrontendUrl) {
    throw new Error("Frontend URL is not configured.");
  }

  const allowedFrontend = new URL(configuredFrontendUrl);

  // The invitation must point to the configured frontend.
  if (url.origin !== allowedFrontend.origin) {
    throw new Error(
      "Invitation URL does not belong to the configured frontend."
    );
  }

  if (url.pathname !== "/accept-organization-invitation") {
    throw new Error("Invalid invitation URL path.");
  }

  if (process.env.NODE_ENV === "production") {
    if (url.protocol !== "https:") {
      throw new Error(
        "Production invitation URLs must use HTTPS."
      );
    }
  } else {
    const isLocalhost = [
      "localhost",
      "127.0.0.1",
      "::1",
    ].includes(url.hostname);

    if (
      url.protocol !== "https:" &&
      !(url.protocol === "http:" && isLocalhost)
    ) {
      throw new Error(
        "Invalid development invitation URL."
      );
    }
  }

  const safeOrganizationName = escapeHtml(organizationName);
  const safeRoleCode = escapeHtml(roleCode);
  const safeInvitationUrl = escapeHtml(url.toString());
  const safeExpiry = escapeHtml(
    new Date(expiresAt).toUTCString()
  );

  const subject =
    `You're invited to join ${organizationName} on PerformX`;

  const text = [
    `You have been invited to join ${organizationName} on PerformX.`,
    `Your assigned role is ${roleCode}.`,
    `Accept your invitation: ${url.toString()}`,
    `This invitation expires on ${new Date(expiresAt).toUTCString()}.`,
    "If you were not expecting this invitation, you can ignore this email.",
  ].join("\n\n");

  const html = `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>PerformX Organization Invitation</title>
      </head>

      <body>
        <main>
          <h2>You're invited to PerformX</h2>

          <p>
            You have been invited to join
            <strong>${safeOrganizationName}</strong>.
          </p>

          <p>
            Your assigned role is
            <strong>${safeRoleCode}</strong>.
          </p>

          <p>
            <a href="${safeInvitationUrl}">
              Accept Invitation
            </a>
          </p>

          <p>
            This invitation expires on ${safeExpiry}.
          </p>

          <p>
            If you were not expecting this invitation,
            you can safely ignore this email.
          </p>
        </main>
      </body>
    </html>
  `;

  return {
    subject,
    text,
    html,
  };
};

module.exports = createOrganizationInvitationTemplate;
