import { createAuthClient } from "better-auth/react";
import { env } from "@/lib/env";

/**
 * Better Auth browser client.
 * La URL base se valida con @t3-oss/env-nextjs en lib/env.ts.
 * Docs: https://better-auth.com/docs/installation#client
 *
 * Usage in a component:
 *   import { authClient } from "@/lib/auth-client";
 *   const session = authClient.useSession();
 */
export const authClient = createAuthClient({
  baseURL: env.NEXT_PUBLIC_APP_URL,
});

