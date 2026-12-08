import type { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { BadRequestError } from "@/lib/errors";
import { enforceRateLimit, getClientIp } from "@/lib/rate-limit";
import { registerSchema, registerUser } from "@/modules/auth";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    enforceRateLimit({
      key: `auth:register:${ip}`,
      limit: 10,
      windowMs: 15 * 60 * 1000,
    });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new BadRequestError("Invalid JSON request body.");
    }

    const input = registerSchema.parse(body);
    const user = await registerUser(input);

    return apiSuccess(
      {
        user: {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          roles: user.roles,
        },
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
