import "server-only";

import { db } from "@/lib/db";

export type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
