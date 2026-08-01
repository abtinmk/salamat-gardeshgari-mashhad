const basicAuth = require('express-basic-auth');

module.exports = basicAuth({
  users: {
    [process.env.ADMIN_USER || 'admin']: process.env.ADMIN_PASS || 'change-me-now',
  },
  challenge: true,
  realm: 'health-tourism-admin',
});
