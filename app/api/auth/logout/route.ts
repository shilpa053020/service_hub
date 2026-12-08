import { cookies } from "next/headers";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import {
  getSessionCookieOptions,
  revokeSessionCookie,
  SESSION_COOKIE_NAME,
} from "@/modules/auth";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (sessionCookie) {
      await revokeSessionCookie(sessionCookie);
    }

    const response = apiSuccess({ loggedOut: true });
    response.cookies.set(SESSION_COOKIE_NAME, "", getSessionCookieOptions(0));
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
