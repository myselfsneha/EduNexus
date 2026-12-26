
const { pool: db } = require("../config/supabase");

const getHealth = async (req, res) => {
  const timestamp = new Date().toISOString();

  try {
    await db.query("SELECT 1");

    return res.status(200).json({
      success: true,
      service: "EduNexus API",
      status: "healthy",
      checks: {
        api: "operational",
        database: "connected",
      },
      timestamp,
    });
  } catch (error) {
    console.error("HEALTH CHECK ERROR:", error.message);

    return res.status(503).json({
      success: false,
      service: "EduNexus API",
      status: "degraded",
      checks: {
        api: "operational",
        database: "unavailable",
      },
      timestamp,
    });
  }
};

module.exports = { getHealth };