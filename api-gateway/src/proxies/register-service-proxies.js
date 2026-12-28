const env = require("../config/env");
const createServiceProxy = require("./create-service-proxy");

const registerServiceProxies = (app) => {
  // Auth Service routes.
  const authPaths = [
    "/api/v1/auth",
    "/api/v1/users",
    "/api/v1/roles",
    "/api/v1/permissions",
  ];

  for (const servicePath of authPaths) {
    app.use(
      servicePath,
      createServiceProxy(`${env.AUTH_SERVICE_URL}${servicePath}`)
    );
  }

  // Organization Service routes.
  const organizationPaths = [
    "/api/v1/organizations",
    "/api/v1/invitations",
  ];

  for (const servicePath of organizationPaths) {
    app.use(
      servicePath,
      createServiceProxy(`${env.ORGANIZATION_SERVICE_URL}${servicePath}`)
    );
  }
};

module.exports = registerServiceProxies;
