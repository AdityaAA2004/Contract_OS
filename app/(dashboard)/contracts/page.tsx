import { prisma } from "@/lib/db/client";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileLock2 } from "lucide-react";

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

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title="Contracts"
        subtitle={`${packets.length} contract${packets.length !== 1 ? "s" : ""}`}
      />

      <div className="flex-1 overflow-y-auto p-6">
        {packets.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 gap-3 text-center">
            <FileLock2 className="h-8 w-8 text-muted-foreground/40" />
            <p className="text-xs text-muted-foreground">No contracts yet. They are created automatically when an assignment workflow reaches the contract step.</p>
          </div>
        ) : (
          <div className="border border-border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-[10px]">Contractor</TableHead>
                  <TableHead className="text-[10px]">Assignment</TableHead>
                  <TableHead className="text-[10px]">Type</TableHead>
                  <TableHead className="text-[10px]">Status</TableHead>
                  <TableHead className="text-[10px]">Effective</TableHead>
                  <TableHead className="text-[10px]">Expires</TableHead>
                  <TableHead className="text-[10px]">Parties</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {packets.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-xs">
                      {p.assignment
                        ? `${p.assignment.contractor.firstName} ${p.assignment.contractor.lastName}`
                        : "—"}
                    </TableCell>
                    <TableCell className="text-xs">{p.assignment?.title ?? "—"}</TableCell>
                    <TableCell className="text-xs font-mono">{p.contractType}</TableCell>
                    <TableCell><StatusBadge status={p.status} /></TableCell>
                    <TableCell className="text-xs font-mono">{formatDate(p.effectiveDate)}</TableCell>
                    <TableCell className="text-xs font-mono">{formatDate(p.expiryDate)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{p.parties.join(", ") || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
