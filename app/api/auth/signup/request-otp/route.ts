import { NextResponse } from "next/server";
import { z } from "zod";
import { authUserExistsByEmail, createAdminClient } from "@/lib/supabase/admin";
import {
  createPendingSignupToken,
  getSignupOtpCookieOptions,
  sendSignupOtpEmail,
  SIGNUP_OTP_COOKIE,
} from "@/lib/auth/signup-otp";

export const runtime = "nodejs";

const requestOtpSchema = z.object({
  email: z.string().trim().email(),
  firstName: z.string().trim().min(1, "First name is required."),
  lastName: z.string().trim().min(1, "Last name is required."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

function jsonResponse(status: number, success: boolean, error: string | null) {
  return NextResponse.json(
    {
      success,
      data: null,
      error,
    },
    { status }
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = requestOtpSchema.safeParse(body);

    if (!parsed.success) {
      return jsonResponse(400, false, parsed.error.issues[0]?.message ?? "Invalid input.");
    }

    const { email, firstName, lastName, password } = parsed.data;
    const adminClient = createAdminClient();
    const { data: existingUser, error: lookupError } = await adminClient
      .from("users")
      .select("id")
      .eq("work_email", email)
      .maybeSingle();

    if (lookupError) {
      return jsonResponse(500, false, "Unable to validate this email right now.");
    }

    if (existingUser) {
      return jsonResponse(409, false, "An account already exists for this email.");
    }

    if (await authUserExistsByEmail(email)) {
      return jsonResponse(409, false, "An account already exists for this email.");
    }

    const pendingSignup = createPendingSignupToken({
      email,
      firstName,
      lastName,
      password,
    });

    await sendSignupOtpEmail({
      email,
      firstName,
      otp: pendingSignup.otp,
    });

    const response = NextResponse.json({
      success: true,
      data: null,
      error: null,
    });

    response.cookies.set(
      SIGNUP_OTP_COOKIE,
      pendingSignup.token,
      getSignupOtpCookieOptions()
    );

    return response;
  } catch (error) {
    console.error("request-otp error", error);
    const message =
      process.env.NODE_ENV !== "production" && error instanceof Error
        ? error.message
        : "Unable to send the verification code.";
    return jsonResponse(500, false, message);
  }
}
