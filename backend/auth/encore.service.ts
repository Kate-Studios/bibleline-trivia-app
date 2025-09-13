import { Service, Gateway } from "encore.dev/service";
import { handler } from "./auth";

export default new Service("auth");

// All APIs in this service are protected by the Clerk auth handler.
export const gateway = new Gateway({
  authHandler: handler,
});
