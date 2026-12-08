import type { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { BadRequestError } from "@/lib/errors";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  createSessionFromIdToken,
  createSessionSchema,
  getDefaultRedirectPath,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from "@/modules/auth";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    enforceRateLimit({
      key: `auth:session:${ip}`,
      limit: 20,
      windowMs: 15 * 60 * 1000,
    });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new BadRequestError("Invalid JSON request body.");
    }

    const { idToken } = createSessionSchema.parse(body);
    const { sessionCookie, user } = await createSessionFromIdToken(idToken);

    const response = apiSuccess({
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        roles: user.roles,
      },
      redirectTo: getDefaultRedirectPath(user.roles),
    });

    response.cookies.set(
      SESSION_COOKIE_NAME,
      sessionCookie,
      getSessionCookieOptions()
    );

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
