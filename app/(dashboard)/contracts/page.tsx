import { prisma } from "@/lib/db/client";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileLock2, AlertCircle, Search } from "lucide-react";

export default async function ContractsPage() {
  const session = await auth();
  if (!session?.user?.orgId) redirect("/login");

  const packets = await prisma.contractPacket.findMany({
    where: { assignment: { orgId: session.user.orgId } },
    include: {
      assignment: {
        select: {
          id: true,
          title: true,
          contractor: { select: { firstName: true, lastName: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  function formatDate(d?: Date | null) {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  // Pinned action-needed rows first (SENT = awaiting signature)
  const actionNeeded = packets.filter((p) => p.status === "SENT");
  const rest = packets.filter((p) => p.status !== "SENT");
  const sorted = [...actionNeeded, ...rest];

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title="Contract Packets"
        subtitle={`${packets.length} contract${packets.length !== 1 ? "s" : ""}${actionNeeded.length > 0 ? ` · ${actionNeeded.length} awaiting signature` : ""}`}
        actions={
          <Button variant="outline" size="sm" className="h-7 text-xs">
            Export CSV
          </Button>
        }
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Filter bar */}
        <div className="flex items-center gap-3">
          <div className="flex-1 max-w-xs flex items-center gap-2 border border-border rounded-md px-2.5 py-1.5 bg-card">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <input
              placeholder="Search by contractor, role, or ID…"
              className="flex-1 bg-transparent text-xs placeholder:text-muted-foreground focus:outline-none"
            />
          </div>
          <select className="h-8 px-2.5 rounded-md border border-border bg-card text-xs text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring">
            <option>Status: All</option>
            <option>Draft</option>
            <option>Sent</option>
            <option>Signed</option>
            <option>Voided</option>
          </select>
          <select className="h-8 px-2.5 rounded-md border border-border bg-card text-xs text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring">
            <option>Date: Last 90 days</option>
            <option>Last 30 days</option>
            <option>All time</option>
          </select>
          <span className="text-[10px] text-muted-foreground ml-auto">
            {packets.length} result{packets.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Action-needed banner */}
        {actionNeeded.length > 0 && (
          <div className="flex items-center gap-3 rounded-md border border-blue-500/40 bg-blue-500/5 px-4 py-3">
            <AlertCircle className="h-4 w-4 text-blue-400 shrink-0" />
            <p className="text-xs text-blue-300">
              <strong>{actionNeeded.length} contract{actionNeeded.length !== 1 ? "s" : ""}</strong> awaiting countersignature.
            </p>
          </div>
        )}

        {packets.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-3 text-center">
            <FileLock2 className="h-8 w-8 text-muted-foreground/40" />
            <div>
              <p className="text-xs font-medium">No contracts yet</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Contracts appear here once a run reaches the Contract step.
              </p>
            </div>
          </div>
        ) : (
          <div className="border border-border rounded-md overflow-hidden bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[10px] uppercase tracking-wider">Contract ID</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider">Contractor</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider">Role / Assignment</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider">Type</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider">Sign Status</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider">Effective</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider">Expires</TableHead>
                  <TableHead className="text-[10px] uppercase tracking-wider text-right pr-4"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((p) => {
                  const isActionNeeded = p.status === "SENT";
                  return (
                    <TableRow
                      key={p.id}
                      className={isActionNeeded ? "bg-blue-500/[0.03]" : "group"}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-blue-400">{p.id.slice(0, 10)}</span>
                          {isActionNeeded && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] font-medium bg-blue-500/15 text-blue-400">
                              Action
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        {p.assignment
                          ? `${p.assignment.contractor.firstName} ${p.assignment.contractor.lastName}`
                          : "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.assignment?.title ?? "—"}</TableCell>
                      <TableCell className="font-mono text-[11px] text-muted-foreground">{p.contractType}</TableCell>
                      <TableCell><StatusBadge status={p.status} /></TableCell>
                      <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDate(p.effectiveDate)}</TableCell>
                      <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDate(p.expiryDate)}</TableCell>
                      <TableCell className="text-right pr-4">
                        {isActionNeeded ? (
                          <Button size="sm" className="h-7 text-xs">
                            Countersign →
                          </Button>
                        ) : (
                          <Button variant="ghost" size="sm" className="h-7 text-xs opacity-0 group-hover:opacity-100 transition-opacity">
                            {p.status === "SIGNED" ? "Download" : "View"}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
