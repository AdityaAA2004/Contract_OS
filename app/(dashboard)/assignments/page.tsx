"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils/cn";

interface Assignment {
  id: string;
  title: string;
  status: string;
  rate?: string | null;
  currency?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  contractor: { id: string; firstName: string; lastName: string };
  requisition?: { title: string } | null;
}

const TABS = ["All", "Active", "Renewal Due", "Ending Soon", "Paused", "Ended"] as const;
type Tab = typeof TABS[number];

function daysLeft(endDate?: string | null): number | null {
  if (!endDate) return null;
  const diff = new Date(endDate).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function RenewalBadge({ endDate }: { endDate?: string | null }) {
  const days = daysLeft(endDate);
  if (days === null) return null;
  if (days <= 7)  return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-500/15 text-red-600 dark:text-red-400">Ending in {days}d</span>;
  if (days <= 30) return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/15 text-amber-600 dark:text-amber-400">Ending in {days}d</span>;
  return <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-green-500/15 text-green-600 dark:text-green-400">{days}d left</span>;
}

function rowHighlight(assignment: Assignment) {
  const days = daysLeft(assignment.endDate);
  if (days !== null && days <= 7 && assignment.status === "ACTIVE") return "bg-red-500/5";
  if (assignment.status === "PAUSED") return "bg-amber-500/5";
  return "";
}

function filterByTab(assignments: Assignment[], tab: Tab): Assignment[] {
  const now = Date.now();
  switch (tab) {
    case "Active":       return assignments.filter((a) => a.status === "ACTIVE");
    case "Ended":        return assignments.filter((a) => a.status === "ENDED");
    case "Paused":       return assignments.filter((a) => a.status === "PAUSED");
    case "Renewal Due":
      return assignments.filter((a) => {
        const d = daysLeft(a.endDate);
        return a.status === "ACTIVE" && d !== null && d <= 30 && d > 7;
      });
    case "Ending Soon":
      return assignments.filter((a) => {
        const d = daysLeft(a.endDate);
        return a.status === "ACTIVE" && d !== null && d <= 7;
      });
    default: return assignments;
  }
}

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [tab, setTab] = useState<Tab>("All");

  useEffect(() => {
    fetch("/api/assignments")
      .then((r) => r.json())
      .then(setAssignments)
      .catch(console.error);
  }, []);

  const filtered = filterByTab(assignments, tab);

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader title="Assignments" subtitle={`${assignments.length} total`} />

      <div className="flex-1 overflow-hidden flex flex-col">
        {/* Pill tabs */}
        <div className="shrink-0 px-6 pt-4 pb-3 border-b border-border flex items-center gap-2 flex-wrap">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-medium transition-colors",
                tab === t
                  ? "bg-primary text-primary-foreground"
                  : "border border-border text-muted-foreground hover:bg-muted"
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase tracking-wider pl-6">Contractor</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider">Role</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider">Start</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider">End</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider">Rate</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider">Days Left</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider">Status</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider text-right pr-6">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground text-xs py-12">
                    {assignments.length === 0 ? "No assignments yet." : "No results for this filter."}
                  </TableCell>
                </TableRow>
              ) : filtered.map((a) => (
                <TableRow key={a.id} className={cn("group", rowHighlight(a))}>
                  <TableCell className="pl-6">
                    <Link href={`/talent/${a.contractor.id}`} className="text-xs font-medium hover:underline">
                      {a.contractor.firstName} {a.contractor.lastName}
                    </Link>
                  </TableCell>
                  <TableCell className="text-xs">{a.title}</TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono">
                    {a.startDate ? new Date(a.startDate).toLocaleDateString() : "—"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground font-mono">
                    {a.endDate ? new Date(a.endDate).toLocaleDateString() : "—"}
                  </TableCell>
                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {a.rate ? `$${Number(a.rate).toFixed(0)}/hr` : "—"}
                  </TableCell>
                  <TableCell>
                    <RenewalBadge endDate={a.endDate} />
                  </TableCell>
                  <TableCell><StatusBadge status={a.status} /></TableCell>
                  <TableCell className="text-right pr-6 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                      <Link href={`/compliance/${a.id}`}>Compliance</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
