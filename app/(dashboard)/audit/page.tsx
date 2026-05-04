"use client";

import { useEffect, useState, useCallback } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Search, Download } from "lucide-react";

interface AuditEntry {
  id: string;
  eventType: string;
  entityId: string;
  entityType: string;
  createdAt: string;
  actor?: { name?: string | null; email: string } | null;
}

interface AuditResponse {
  entries: AuditEntry[];
  total: number;
  page: number;
  pages: number;
}

const EVENT_TYPE_OPTIONS = [
  { value: "", label: "All types" },
  { value: "WORKFLOW", label: "Workflow" },
  { value: "APPROVAL", label: "Approval" },
  { value: "CONTRACTOR", label: "Contractor" },
  { value: "COMPLIANCE", label: "Compliance" },
  { value: "ASSIGNMENT", label: "Assignment" },
];

function eventTypeColor(eventType: string): "blue" | "amber" | "purple" | "green" | "red" | "gray" {
  const prefix = eventType.split("_")[0];
  const map: Record<string, "blue" | "amber" | "purple" | "green" | "red" | "gray"> = {
    WORKFLOW: "blue", APPROVAL: "amber", CONTRACTOR: "purple",
    COMPLIANCE: "green", ASSIGNMENT: "red",
  };
  return map[prefix] ?? "gray";
}

export default function AuditLogPage() {
  const [data, setData] = useState<AuditResponse | null>(null);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (search) params.set("search", search);
    if (type) params.set("type", type);
    fetch(`/api/audit?${params}`)
      .then((r) => r.json())
      .then(setData)
      .catch(console.error);
  }, [search, type, page]);

  useEffect(() => { load(); }, [load]);

  async function exportJson() {
    const params = new URLSearchParams({ export: "1" });
    if (search) params.set("search", search);
    if (type) params.set("type", type);
    const res = await fetch(`/api/audit?${params}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title="Audit Log"
        subtitle={data ? `${data.total} events` : ""}
        actions={
          <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={exportJson}>
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </Button>
        }
      />

      {/* Filter bar */}
      <div className="shrink-0 px-6 py-2.5 border-b border-border flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-xs">
          <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search events, entities…"
            className="flex-1 bg-transparent text-xs placeholder:text-muted-foreground focus:outline-none"
          />
        </div>
        <select
          value={type}
          onChange={(e) => { setType(e.target.value); setPage(1); }}
          className="bg-background border border-input rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
        >
          {EVENT_TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-[10px] uppercase tracking-wider pl-6 font-mono">Timestamp</TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider">Event Type</TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider font-mono">Entity ID</TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider">Entity</TableHead>
              <TableHead className="text-[10px] uppercase tracking-wider font-mono">Actor</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!data || data.entries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground text-xs py-12">
                  No events found.
                </TableCell>
              </TableRow>
            ) : (
              data.entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="pl-6 font-mono text-[11px] text-muted-foreground">
                    {new Date(entry.createdAt).toISOString().replace("T", " ").slice(0, 19)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={entry.eventType} color={eventTypeColor(entry.eventType)} label={entry.eventType.replace(/_/g, " ")} />
                  </TableCell>
                  <TableCell className="font-mono text-[11px] text-primary">{entry.entityId}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{entry.entityType}</TableCell>
                  <TableCell className="font-mono text-[11px] text-muted-foreground">
                    {entry.actor ? (entry.actor.name ?? entry.actor.email) : <span className="italic">system</span>}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {data && data.pages > 1 && (
        <div className="shrink-0 px-6 py-3 border-t border-border flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            Page {data.page} of {data.pages}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              disabled={page >= data.pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
