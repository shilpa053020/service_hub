import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireApiAuth } from "@/modules/auth";

export async function GET() {
  try {
    const user = await requireApiAuth();
    return apiSuccess({
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        roles: user.roles,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
