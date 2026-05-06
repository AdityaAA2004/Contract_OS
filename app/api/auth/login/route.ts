import { getSignInUrl } from "@workos-inc/authkit-nextjs";
import { redirect } from "next/navigation";
import { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const loginHint = req.nextUrl.searchParams.get("loginHint") ?? undefined;
  const url = await getSignInUrl({ loginHint });
  redirect(url);
}
