import { AppSidebar } from "@/components/layout/app-sidebar";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { redirect } from "next/navigation";
import { Toaster } from "sonner";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");

  const pendingApprovals = await prisma.approval.count({
    where: { decision: null, stepRun: { workflowRun: { orgId: session.user.orgId } } },
  });

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <AppSidebar
        pendingApprovals={pendingApprovals}
        user={{ name: session.user.name, email: session.user.email }}
      />
      <div className="flex flex-col flex-1 overflow-hidden">
        {children}
      </div>
      <Toaster position="bottom-right" richColors />
    </div>
  );
}
