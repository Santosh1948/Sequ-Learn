const introspectAccessToken = async (accessToken) => {
  const authUrl = process.env.AUTH_INTERNAL_URL;
  const internalToken = process.env.AUTH_INTERNAL_TOKEN;

  if (!authUrl || !internalToken) {
    const error = new Error(
      "Auth Service integration is not configured."
    );

    error.statusCode = 503;
    throw error;
  }

  let response;

  try {
    response = await fetch(
      `${authUrl.replace(/\/+$/, "")}/internal/v1/auth/introspect`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
          "X-Internal-Service-Token": internalToken,
        },
        body: JSON.stringify({}),
        signal: AbortSignal.timeout(5000),
      }
    );
  } catch (cause) {
    const error = new Error(
      "Unable to verify identity with Auth Service."
    );

    error.statusCode = 503;
    error.cause = cause;
    throw error;
  }

  if (response.status === 401) {
    const error = new Error("Invalid or expired access token.");
    error.statusCode = 401;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(
      "Auth Service could not verify the request."
    );

    error.statusCode = 503;
    throw error;
  }

  let result;

  try {
    result = await response.json();
  } catch {
    const error = new Error("Invalid response from Auth Service.");
    error.statusCode = 503;
    throw error;
  }

  const identity = result?.data;

  if (
    result.success !== true ||
    !identity?.userId ||
    !identity?.email ||
    typeof identity.emailVerified !== "boolean" ||
    !Array.isArray(identity.platformRoles)
  ) {
    const error = new Error(
      "Auth Service returned an invalid identity response."
    );

    error.statusCode = 503;
    throw error;
  }

  return identity;
};

module.exports = {
  introspectAccessToken,
};