import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { extractZodFieldErrors } from "@/modules/auth/auth.schema";
import { AppError, type FieldErrors } from "./errors";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    fieldErrors?: FieldErrors;
  };
}

export function apiSuccess<T>(
  data: T,
  status = 200
): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json({ success: true, data }, { status });
}

export function apiError(
  message: string,
  status = 500,
  code = "INTERNAL_ERROR",
  fieldErrors?: FieldErrors
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(fieldErrors ? { fieldErrors } : {}),
      },
    },
    { status }
  );
}

/**
 * Converts known errors into safe HTTP JSON responses without leaking internals.
 */
export function handleApiError(error: unknown): NextResponse<ApiErrorResponse> {
  unstable_rethrow(error);

  if (error instanceof ZodError) {
    return apiError(
      "Please check the highlighted fields and try again.",
      400,
      "VALIDATION_ERROR",
      extractZodFieldErrors(error)
    );
  }

  if (error instanceof AppError) {
    return apiError(
      error.message,
      error.statusCode,
      error.code,
      error.fieldErrors
    );
  }

  if (isPrismaUniqueError(error)) {
    return apiError(
      "An account with these details already exists.",
      409,
      "CONFLICT"
    );
  }

  console.error("[API_ERROR]", error);
  return apiError(
    "An unexpected error occurred. Please try again later.",
    500,
    "INTERNAL_ERROR"
  );
}

function isPrismaUniqueError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}
