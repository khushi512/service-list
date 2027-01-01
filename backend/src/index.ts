import { app } from "./app.js";
import { env } from "./config/env.js";

const server = app.listen(env.PORT, () => {
  console.log(`=========================================`);
  console.log(`🚀 MARCOS Backend API running on port ${env.PORT}`);
  console.log(`👉 Environment: ${env.NODE_ENV}`);
  console.log(`👉 Health check: http://localhost:${env.PORT}${env.API_PREFIX}/health`);
  console.log(`=========================================`);
});

process.on("SIGINT", () => {
  console.log("Shutting down gracefully...");
  server.close(() => {
    process.exit(0);
  });
});

process.on("SIGTERM", () => {
  console.log("Terminating gracefully...");
  server.close(() => {
    process.exit(0);
  });
});
