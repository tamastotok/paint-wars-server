const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const PORT = process.env.PORT || 3001;

// Addresses that may call this service (comma separated), '*' = anybody
const CLIENT_URL = process.env.CLIENT_URL || '*';

// Address of the user service
const USER_SERVICE_URL =
  process.env.USER_SERVICE_URL || 'http://localhost:3002';

// Shared key of the services, must be the same as in user-service/.env
const SERVICE_KEY = process.env.SERVICE_KEY || 'change-this-service-key';

// How long we wait for the user service before giving up (ms)
const USER_SERVICE_TIMEOUT = Number(process.env.USER_SERVICE_TIMEOUT) || 3000;

module.exports = {
  PORT,
  CLIENT_URL,
  USER_SERVICE_URL,
  SERVICE_KEY,
  USER_SERVICE_TIMEOUT,
};
