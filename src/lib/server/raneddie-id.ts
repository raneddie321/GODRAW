import "server-only";

import { createRemoteJWKSet, jwtVerify } from "jose";

import { CLERK_ISSUER } from "@/lib/env";
import { HttpError } from "@/lib/server/http";

const jwks = createRemoteJWKSet(new URL(`${CLERK_ISSUER}/.well-known/jwks.json`));

/**
 * Verifies a RanEddie ID (Clerk) session token issued for this site and returns the Clerk user id.
 * Only the public JWKS is needed, so no Clerk secret key is stored in ChatIT.
 */
export async function verifyRanEddieToken(token: string, origin: string): Promise<string> {
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer: CLERK_ISSUER, clockTolerance: 10 });
    const azp = typeof payload.azp === "string" ? payload.azp : null;
    if (azp && azp.replace(/\/$/, "") !== origin.replace(/\/$/, "")) {
      throw new Error(`Token was issued for ${azp}`);
    }
    if (!payload.sub) throw new Error("Token has no subject");
    return payload.sub;
  } catch (e) {
    throw new HttpError(401, `RanEddie ID sign-in could not be verified: ${e instanceof Error ? e.message : e}`, "raneddie_invalid");
  }
}
