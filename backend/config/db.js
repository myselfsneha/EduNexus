
require("dotenv").config();

const { pool, testConnection } = require("./supabase");

// Backward compatibility for existing modules.
pool.testConnection = testConnection;

module.exports = pool;