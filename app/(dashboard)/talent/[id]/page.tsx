import { prisma } from "@/lib/db/client";
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Mail, Phone } from "lucide-react";

export default async function ContractorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");

  const { id } = await params;
  const contractor = await prisma.contractor.findFirst({
    where: { id, orgId: session.user.orgId },
    include: {
      talentPools: { include: { talentPool: { select: { id: true, name: true } } } },
      assignments: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });

  if (!contractor) notFound();

  const initials = `${contractor.firstName[0]}${contractor.lastName[0]}`.toUpperCase();
  const activeAssignment = contractor.assignments.find((a) => a.status === "ACTIVE");
  const status = contractor.assignments.some((a) => a.status === "ACTIVE") ? "ON_ASSIGNMENT" : "AVAILABLE";

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title={`${contractor.firstName} ${contractor.lastName}`}
        subtitle={contractor.title ?? "Contractor"}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link href="/talent">
              <ArrowLeft className="h-3.5 w-3.5 mr-1" />
              Back to Talent Pool
            </Link>
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl space-y-5">
          {/* Profile card */}
          <Card>
            <CardContent className="pt-5 pb-5">
              <div className="flex items-start gap-4">
                <Avatar className="h-12 w-12 shrink-0">
                  <AvatarFallback className="text-sm font-semibold bg-zinc-200 dark:bg-zinc-700">{initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-sm font-semibold">{contractor.firstName} {contractor.lastName}</h2>
                    <StatusBadge status={status} />
                  </div>
                  {contractor.title && <p className="text-xs text-muted-foreground mt-0.5">{contractor.title}</p>}
                  <div className="flex flex-wrap gap-4 mt-3">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Mail className="h-3 w-3" />
                      <span>{contractor.email}</span>
                    </div>
                    {contractor.phone && (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        <span>{contractor.phone}</span>
                      </div>
                    )}
                  </div>
                </div>
                {(contractor.rateMin || contractor.rateMax) && (
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">Rate</p>
                    <p className="font-mono text-sm font-medium">
                      {contractor.rateMin && contractor.rateMax
                        ? `$${Number(contractor.rateMin).toFixed(0)}–$${Number(contractor.rateMax).toFixed(0)}`
                        : contractor.rateMin
                        ? `$${Number(contractor.rateMin).toFixed(0)}+`
                        : `–$${Number(contractor.rateMax).toFixed(0)}`}
                      <span className="text-[10px] text-muted-foreground ml-1">/hr</span>
                    </p>
                    <p className="text-[10px] text-muted-foreground">{contractor.rateCurrency ?? "USD"}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            {/* Skills */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Skills</CardTitle>
              </CardHeader>
              <CardContent>
                {contractor.skills.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No skills listed.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {contractor.skills.map((skill) => (
                      <span
                        key={skill}
                        className="bg-muted text-muted-foreground rounded px-2 py-0.5 text-[11px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Talent Pools */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Talent Pools</CardTitle>
              </CardHeader>
              <CardContent>
                {contractor.talentPools.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Not in any pool.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {contractor.talentPools.map((m) => (
                      <span
                        key={m.id}
                        className="border border-border rounded px-2 py-0.5 text-[11px] text-foreground/70"
                      >
                        {m.talentPool.name}
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Assignments */}
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Assignment History</CardTitle>
                <Button variant="ghost" size="sm" className="text-xs h-7" asChild>
                  <Link href="/assignments">View all</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {contractor.assignments.length === 0 ? (
                <p className="text-xs text-muted-foreground px-4 pb-4">No assignments yet.</p>
              ) : (
                <div className="divide-y divide-border">
                  {contractor.assignments.map((a) => (
                    <div key={a.id} className="flex items-center justify-between px-4 py-2.5">
                      <div>
                        <p className="text-xs font-medium">{a.title}</p>
                        <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                          {a.startDate ? new Date(a.startDate).toLocaleDateString() : "—"}
                          {a.endDate ? ` → ${new Date(a.endDate).toLocaleDateString()}` : ""}
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Notes */}
          {contractor.notes && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground whitespace-pre-wrap">{contractor.notes}</p>
              </CardContent>
            </Card>
          )}

          {/* Meta */}
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <span className="font-mono">{contractor.id}</span>
            <Separator orientation="vertical" className="h-3" />
            <span>Added {new Date(contractor.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
