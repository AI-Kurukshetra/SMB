import { randomBytes, randomInt, createCipheriv, createDecipheriv, createHash, timingSafeEqual } from "node:crypto";
import { Socket } from "node:net";
import { connect as connectTls, TLSSocket } from "node:tls";

type PendingSignupPayload = {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  otp: string;
  expiresAt: string;
};

type SendEmailInput = {
  html: string;
  subject: string;
  text: string;
  to: string;
};

type SmtpSocket = Socket | TLSSocket;

type SmtpResponse = {
  code: number;
  message: string;
};

type PendingSignupData = Omit<PendingSignupPayload, "expiresAt" | "otp">;

const OTP_TTL_SECONDS = 10 * 60;
export const SIGNUP_OTP_COOKIE = "smb-signup-otp";

function getOtpSecret() {
  const secret = process.env.SIGNUP_OTP_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("SIGNUP_OTP_SECRET must be set and at least 32 characters long.");
  }

  return secret;
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST;
  const port = Number.parseInt(process.env.SMTP_PORT ?? "465", 10);
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM;

  if (!host || !Number.isFinite(port) || !user || !password || !from) {
    throw new Error("SMTP credentials are not fully configured.");
  }

  return { from, host, password, port, user };
}

function deriveKey(secret: string) {
  return createHash("sha256").update(secret).digest();
}

function encodeBase64Url(value: Buffer) {
  return value.toString("base64url");
}

function decodeBase64Url(value: string) {
  return Buffer.from(value, "base64url");
}

function generateOtp() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

function normalizeOtp(value: string) {
  return value.replace(/\s+/g, "");
}

function formatSmtpDate(date: Date) {
  return date.toUTCString();
}

function formatMessageId(host: string) {
  const localPart = encodeBase64Url(randomBytes(12));
  return `<${localPart}@${host}>`;
}

function dotStuff(value: string) {
  return value.replace(/\r?\n/g, "\r\n").replace(/^\./gm, "..");
}

function buildMimeMessage(input: SendEmailInput) {
  const { from } = getSmtpConfig();
  const boundary = `smb-boundary-${encodeBase64Url(randomBytes(9))}`;
  const headers = [
    `From: ${from}`,
    `To: ${input.to}`,
    `Subject: ${input.subject}`,
    `Date: ${formatSmtpDate(new Date())}`,
    `Message-ID: ${formatMessageId(from.split("@")[1] ?? "localhost")}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];

  const body = [
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 8bit",
    "",
    dotStuff(input.text),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: 8bit",
    "",
    dotStuff(input.html),
    `--${boundary}--`,
    "",
  ].join("\r\n");

  return `${headers.join("\r\n")}\r\n\r\n${body}`;
}

function createSecureToken(payload: PendingSignupPayload) {
  const key = deriveKey(getOtpSecret());
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return encodeBase64Url(Buffer.concat([iv, authTag, encrypted]));
}

function parseSecureToken(token: string) {
  const decoded = decodeBase64Url(token);
  const iv = decoded.subarray(0, 12);
  const authTag = decoded.subarray(12, 28);
  const encrypted = decoded.subarray(28);
  const key = deriveKey(getOtpSecret());
  const decipher = createDecipheriv("aes-256-gcm", key, iv);

  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]).toString("utf8");

  return JSON.parse(decrypted) as PendingSignupPayload;
}

function compareOtp(expected: string, received: string) {
  const normalized = normalizeOtp(received);
  const left = Buffer.from(expected);
  const right = Buffer.from(normalized);

  if (left.length !== right.length) {
    return false;
  }

  return timingSafeEqual(left, right);
}

function getLocalHostname() {
  return process.env.NEXT_PUBLIC_APP_URL
    ?.replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "") ?? "localhost";
}

async function waitForConnect(socket: SmtpSocket) {
  await new Promise<void>((resolve, reject) => {
    const onConnect = () => {
      cleanup();
      resolve();
    };
    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };
    const cleanup = () => {
      socket.off("error", onError);
      socket.off("connect", onConnect);
      if ("off" in socket) {
        socket.off("secureConnect", onConnect);
      }
    };

    socket.once("error", onError);
    if ("encrypted" in socket && socket.encrypted) {
      socket.once("secureConnect", onConnect);
    } else {
      socket.once("connect", onConnect);
    }
  });
}

async function createSocket() {
  const { host, port } = getSmtpConfig();

  if (port === 465) {
    const socket = connectTls({
      host,
      port,
      rejectUnauthorized: true,
      servername: host,
    });

    await waitForConnect(socket);
    return socket as SmtpSocket;
  }

  const socket = new Socket();
  await new Promise<void>((resolve, reject) => {
    socket.once("connect", resolve);
    socket.once("error", reject);
    socket.connect(port, host);
  });

  return socket as SmtpSocket;
}

async function upgradeToTls(socket: Socket) {
  const { host } = getSmtpConfig();
  const secureSocket = connectTls({
    rejectUnauthorized: true,
    servername: host,
    socket,
  });

  await waitForConnect(secureSocket);
  return secureSocket as SmtpSocket;
}

async function writeToSocket(socket: SmtpSocket, value: string) {
  await new Promise<void>((resolve, reject) => {
    socket.write(value, "utf8", (error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

async function readResponse(state: { buffer: string; socket: SmtpSocket }) {
  while (true) {
    const lines = state.buffer.split("\r\n");

    for (let index = 0; index < lines.length - 1; index += 1) {
      const line = lines[index];

      if (/^\d{3} /.test(line)) {
        state.buffer = lines.slice(index + 1).join("\r\n");
        return {
          code: Number.parseInt(line.slice(0, 3), 10),
          message: line,
        } satisfies SmtpResponse;
      }
    }

    const chunk = await new Promise<string>((resolve, reject) => {
      state.socket.once("data", (data: Buffer | string) => {
        resolve(data.toString());
      });
      state.socket.once("error", reject);
      state.socket.once("end", () => reject(new Error("SMTP connection closed unexpectedly.")));
    });

    state.buffer += chunk;
  }
}

async function expectCode(
  state: { buffer: string; socket: SmtpSocket },
  expectedCodes: number[],
  context: string
) {
  const response = await readResponse(state);

  if (!expectedCodes.includes(response.code)) {
    throw new Error(`${context} failed with SMTP ${response.code}: ${response.message}`);
  }

  return response;
}

async function sendCommand(
  state: { buffer: string; socket: SmtpSocket },
  command: string,
  expectedCodes: number[],
  context: string
) {
  await writeToSocket(state.socket, `${command}\r\n`);
  return expectCode(state, expectedCodes, context);
}

export function createPendingSignupToken(data: PendingSignupData) {
  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000).toISOString();
  const token = createSecureToken({
    ...data,
    expiresAt,
    otp,
  });

  return {
    expiresAt,
    otp,
    token,
  };
}

export function verifyPendingSignupToken(token: string, otp: string) {
  const payload = parseSecureToken(token);

  if (new Date(payload.expiresAt).getTime() < Date.now()) {
    throw new Error("This verification code has expired. Request a new code.");
  }

  if (!compareOtp(payload.otp, otp)) {
    throw new Error("The verification code is invalid.");
  }

  return {
    email: payload.email,
    firstName: payload.firstName,
    lastName: payload.lastName,
    password: payload.password,
  };
}

export function getSignupOtpCookieOptions() {
  return {
    httpOnly: true,
    maxAge: OTP_TTL_SECONDS,
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
  };
}

export async function sendSignupOtpEmail({
  email,
  firstName,
  otp,
}: {
  email: string;
  firstName: string;
  otp: string;
}) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const subject = "Your SMB verification code";
  const text = [
    `Hi ${firstName || "there"},`,
    "",
    `Your SMB verification code is ${otp}.`,
    "",
    "Enter this code in the sign up form to finish creating your account.",
    "This code expires in 10 minutes.",
    "",
    `If you did not request this, you can ignore this email.`,
    appUrl,
  ].join("\n");
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
      <p>Hi ${firstName || "there"},</p>
      <p>Your SMB verification code is:</p>
      <p style="font-size: 32px; font-weight: 700; letter-spacing: 0.35em; margin: 24px 0;">
        ${otp}
      </p>
      <p>Enter this code in the sign up form to finish creating your account.</p>
      <p>This code expires in 10 minutes.</p>
      <p>If you did not request this, you can ignore this email.</p>
    </div>
  `.trim();

  await sendEmail({
    html,
    subject,
    text,
    to: email,
  });
}

export async function sendEmail(input: SendEmailInput) {
  const { from, host, password, user } = getSmtpConfig();
  let socket = await createSocket();
  const state = { buffer: "", socket };

  try {
    await expectCode(state, [220], "SMTP greeting");
    await sendCommand(state, `EHLO ${getLocalHostname()}`, [250], "EHLO");

    if (!(socket instanceof TLSSocket) || !socket.encrypted) {
      await sendCommand(state, "STARTTLS", [220], "STARTTLS");
      socket = await upgradeToTls(socket as Socket);
      state.socket = socket;
      state.buffer = "";
      await sendCommand(state, `EHLO ${getLocalHostname()}`, [250], "EHLO after STARTTLS");
    }

    const authPayload = Buffer.from(`\u0000${user}\u0000${password}`).toString("base64");
    await sendCommand(state, `AUTH PLAIN ${authPayload}`, [235], "SMTP auth");
    await sendCommand(state, `MAIL FROM:<${from}>`, [250], "MAIL FROM");
    await sendCommand(state, `RCPT TO:<${input.to}>`, [250, 251], "RCPT TO");
    await sendCommand(state, "DATA", [354], "DATA");
    await writeToSocket(state.socket, `${buildMimeMessage(input)}\r\n.\r\n`);
    await expectCode(state, [250], "message delivery");
    await sendCommand(state, "QUIT", [221], "QUIT");
  } finally {
    state.socket.destroy();
  }
}
