import "server-only";

export {
  getDefaultRedirectPath,
  PUBLIC_REGISTRATION_ROLES,
  type AuthRole,
  type AuthUser,
  type PublicRegistrationRole,
} from "./auth.types";
export {
  createSessionSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  type CreateSessionInput,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterInput,
} from "./auth.schema";
export {
  createSessionFromIdToken,
  registerUser,
  revokeSessionCookie,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  verifySessionAndLoadUser,
} from "./auth.service";
export {
  getServerSessionUser,
  getSessionCookieOptions,
} from "./auth.session";
export {
  hasAnyRole,
  redirectIfAuthenticated,
  requireApiAuth,
  requireApiRole,
  requireAuth,
  requireRole,
} from "./auth.guards";
