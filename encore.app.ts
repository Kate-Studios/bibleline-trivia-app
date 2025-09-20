import { App } from "encore.dev/app";

// This defines the bibleline application.
export default new App({
  appID: "bibleline",
  cors: {
    allowOrigins: [
      "https://bibleline-trivia-app-d2vj1pc82vjsp1sqm0hg.lp.dev",
      "http://localhost:5173",
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Authorization", "Content-Type"],
    allowCredentials: true,
  },
});
