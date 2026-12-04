import { isWorkspacePreview } from "@/lib/env.server";

/** Sole marketplace owner. Server-only; never imported by client components. */
const OWNER_USER_ID = "4551dda6-a9fd-4def-97ec-97464f1c1d09";

export function isMarketOwner(userId: string): boolean {
  if (!userId || userId === "dev-user") return false;
  if (userId === OWNER_USER_ID) return true;
  // The live preview is private to the person building the app.
  return isWorkspacePreview();
}
