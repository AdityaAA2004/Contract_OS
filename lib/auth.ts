import { cache } from "react";
import { withAuth } from "@workos-inc/authkit-nextjs";
import { prisma } from "@/lib/db/client";

export interface AppSession {
  user: {
    id: string;
    orgId: string;
    role: string;
    name: string | null;
    email: string;
  };
}

// cache() memoizes within a single server render pass — avoids duplicate Prisma lookups
// when auth() is called in both layout.tsx and a page on the same request.
export const auth = cache(async (): Promise<AppSession | null> => {
  const { user: workosUser } = await withAuth();
  if (!workosUser) return null;

  const dbUser = await prisma.user.findUnique({
    where: { workosUserId: workosUser.id },
    select: { id: true, orgId: true, role: true, name: true, email: true },
  });

  if (!dbUser?.orgId) return null;
  return { user: dbUser };
});

export { signOut } from "@workos-inc/authkit-nextjs";
export { getSignInUrl as signIn } from "@workos-inc/authkit-nextjs";
