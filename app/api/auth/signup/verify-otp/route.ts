import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { authUserExistsByEmail, createAdminClient } from "@/lib/supabase/admin";
import {
  getSignupOtpCookieOptions,
  SIGNUP_OTP_COOKIE,
  verifyPendingSignupToken,
} from "@/lib/auth/signup-otp";

export const runtime = "nodejs";

const verifyOtpSchema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
});

function jsonResponse(status: number, success: boolean, error: string | null) {
  return NextResponse.json(
    {
      success,
      data: success ? { redirectTo: "/auth/login?confirmed=1" } : null,
      error,
    },
    { status }
  );
}

export async function POST(request: Request) {
  const cookieStore = cookies();
  const pendingToken = cookieStore.get(SIGNUP_OTP_COOKIE)?.value;

  if (!pendingToken) {
    return jsonResponse(400, false, "Your verification session expired. Request a new code.");
  }

  try {
    const body = await request.json();
    const parsed = verifyOtpSchema.safeParse(body);

    if (!parsed.success) {
      return jsonResponse(400, false, parsed.error.issues[0]?.message ?? "Invalid code.");
    }

    const pendingSignup = verifyPendingSignupToken(pendingToken, parsed.data.otp);
    const adminClient = createAdminClient();
    const { data: existingUser, error: lookupError } = await adminClient
      .from("users")
      .select("id")
      .eq("work_email", pendingSignup.email)
      .maybeSingle();

    if (lookupError) {
      return jsonResponse(500, false, "Unable to validate this email right now.");
    }

    if (existingUser) {
      const response = jsonResponse(409, false, "An account already exists for this email.");
      response.cookies.set(SIGNUP_OTP_COOKIE, "", {
        ...getSignupOtpCookieOptions(),
        maxAge: 0,
      });
      return response;
    }

    if (await authUserExistsByEmail(pendingSignup.email)) {
      const response = jsonResponse(409, false, "An account already exists for this email.");
      response.cookies.set(SIGNUP_OTP_COOKIE, "", {
        ...getSignupOtpCookieOptions(),
        maxAge: 0,
      });
      return response;
    }

    const { error: createUserError } = await adminClient.auth.admin.createUser({
      email: pendingSignup.email,
      email_confirm: true,
      password: pendingSignup.password,
      user_metadata: {
        first_name: pendingSignup.firstName,
        last_name: pendingSignup.lastName,
      },
    });

    if (createUserError) {
      return jsonResponse(500, false, createUserError.message);
    }

    const response = jsonResponse(200, true, null);
    response.cookies.set(SIGNUP_OTP_COOKIE, "", {
      ...getSignupOtpCookieOptions(),
      maxAge: 0,
    });

    return response;
  } catch (error) {
    const message =
      process.env.NODE_ENV !== "production" && error instanceof Error
        ? error.message
        : "Unable to verify the code right now.";

    return jsonResponse(400, false, message);
  }
}
