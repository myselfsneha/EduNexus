
const {
  testConnection,
  closeConnection,
} = require("./config/supabase");

async function main() {
  let exitCode = 0;

  try {
    const result = await testConnection();

    console.log("\nEduNexus Supabase Connection Test");
    console.log("---------------------------------");
    console.log("Status: Connected");
    console.log("Database:", result.database);
    console.log("Database user:", result.database_user);
    console.log("Connected at:", result.connected_at);
    console.log("PostgreSQL version:", result.postgres_version);
    console.log("\nConnection test passed.");
  } catch (error) {
    exitCode = 1;
    console.error("\nEduNexus Supabase Connection Test Failed");
    console.error("Error:", error.message);
  } finally {
    try {
      await closeConnection();
    } catch (error) {
      exitCode = 1;
      console.error("Database shutdown error:", error.message);
    }

    process.exitCode = exitCode;
  }
}

main();