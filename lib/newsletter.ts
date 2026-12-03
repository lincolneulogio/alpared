import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";

function signatureFor(id: string) {
  return createHmac("sha256", env.BETTER_AUTH_SECRET).update(`newsletter-unsubscribe:${id}`).digest("base64url");
}

export function createUnsubscribeToken(id: string) {
  return `${id}.${signatureFor(id)}`;
}

export function verifyUnsubscribeToken(token: string): string | null {
  const [id, signature, extra] = token.split(".");
  if (extra !== undefined || !id || !signature || !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(id)) return null;
  const expected = Buffer.from(signatureFor(id));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received) ? id : null;
}
