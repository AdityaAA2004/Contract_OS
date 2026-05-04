"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { RefreshCw, CheckCircle2, AlertCircle, Shield, Users, GitBranch, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const SIDEBAR_ITEMS = [
  { id: "general",    label: "General",              icon: Settings2 },
  { id: "users",      label: "Users & Roles",        icon: Users },
  { id: "workflows",  label: "Workflow Templates",   icon: GitBranch },
  { id: "sync",       label: "Sync",                 icon: RefreshCw },
] as const;
type Section = typeof SIDEBAR_ITEMS[number]["id"];

const ROLES = [
  {
    name: "Admin",
    description: "Full access to all settings and operations",
    permissions: ["Manage users and roles", "Create/edit workflow templates", "View all audit logs", "Manage organization settings"],
  },
  {
    name: "Hiring Manager",
    description: "Can create requisitions and manage workflow runs",
    permissions: ["Create requisitions", "Trigger workflow runs", "Approve/reject in workflows", "View talent pool"],
  },
  {
    name: "Reviewer",
    description: "Read-only access with approval capability",
    permissions: ["View workflow runs", "Approve/reject assigned approvals", "View audit log"],
  },
];

interface TeamMember {
  id: string;
  name?: string | null;
  email: string;
  role: string;
  createdAt: string;
}

interface SyncResult {
  synced: string[];
  errors: { file: string; error: string }[];
  skipped: string[];
}

export default function SettingsPage() {
  const [section, setSection] = useState<Section>("users");
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);

  useEffect(() => {
    if (section === "users") {
      fetch("/api/settings/users")
        .then((r) => r.json())
        .then(setMembers)
        .catch(console.error);
    }
  }, [section]);

  async function triggerSync() {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch("/api/admin/sync-workflows", { method: "POST" });
      const data = await res.json();
      setSyncResult(data);
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader title="Settings" subtitle="Organization configuration" />

      <div className="flex flex-1 overflow-hidden">
        {/* Settings sidebar */}
        <div className="w-[220px] shrink-0 border-r border-border bg-card overflow-y-auto p-3 space-y-0.5">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors text-left",
                  active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Main content */}
        <div className="flex-1 overflow-y-auto p-6">
          {section === "users" && (
            <div className="max-w-3xl space-y-6">
              {/* Role cards */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Roles</h3>
                <div className="grid grid-cols-3 gap-3">
                  {ROLES.map((role) => (
                    <Card key={role.name}>
                      <CardContent className="pt-4 pb-4">
                        <div className="flex items-center gap-2 mb-2">
                          <Shield className="h-3.5 w-3.5 text-primary" />
                          <span className="text-xs font-semibold">{role.name}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground mb-2">{role.description}</p>
                        <ul className="space-y-1">
                          {role.permissions.map((p) => (
                            <li key={p} className="text-[10px] text-muted-foreground flex gap-1.5">
                              <CheckCircle2 className="h-3 w-3 text-green-500 shrink-0 mt-0.5" />
                              {p}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Team members table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Team Members</h3>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-[10px] uppercase tracking-wider">User</TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider">Email</TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider">Role</TableHead>
                      <TableHead className="text-[10px] uppercase tracking-wider">Joined</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-xs text-muted-foreground py-8">
                          No team members found.
                        </TableCell>
                      </TableRow>
                    ) : members.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-[10px] bg-zinc-200 dark:bg-zinc-700">
                                {(m.name ?? m.email)[0].toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-medium">{m.name ?? "—"}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{m.email}</TableCell>
                        <TableCell><StatusBadge status={m.role} /></TableCell>
                        <TableCell className="text-xs text-muted-foreground font-mono">
                          {new Date(m.createdAt).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {section === "sync" && (
            <div className="max-w-lg space-y-4">
              <div>
                <h3 className="text-sm font-semibold">Workflow File Sync</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Sync YAML files from <code className="bg-muted px-1 py-0.5 rounded font-mono">/workflows/</code> into the database.
                  File-managed templates are read-only in the UI.
                </p>
              </div>

              <Button
                onClick={triggerSync}
                disabled={syncing}
                className="gap-2"
                size="sm"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", syncing && "animate-spin")} />
                {syncing ? "Syncing…" : "Sync Now"}
              </Button>

              {syncResult && (
                <div className="space-y-3">
                  {syncResult.synced.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Synced</p>
                      {syncResult.synced.map((f) => (
                        <div key={f} className="flex items-center gap-2 text-xs">
                          <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
                          <span className="font-mono">{f}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {syncResult.errors.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Errors</p>
                      {syncResult.errors.map(({ file, error }) => (
                        <div key={file} className="flex items-start gap-2 text-xs">
                          <AlertCircle className="h-3.5 w-3.5 text-red-500 shrink-0 mt-0.5" />
                          <span><span className="font-mono">{file}</span>: {error}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {syncResult.synced.length === 0 && syncResult.errors.length === 0 && (
                    <p className="text-xs text-muted-foreground">No workflow files found to sync.</p>
                  )}
                </div>
              )}
            </div>
          )}

          {section === "general" && (
            <div className="max-w-md space-y-4">
              <h3 className="text-sm font-semibold">General Settings</h3>
              <p className="text-xs text-muted-foreground">Organization-level configuration coming soon.</p>
            </div>
          )}

          {section === "workflows" && (
            <div className="max-w-md space-y-4">
              <h3 className="text-sm font-semibold">Workflow Templates</h3>
              <p className="text-xs text-muted-foreground">
                Manage templates via the <a href="/workflows" className="text-primary hover:underline">Workflows</a> page
                or by editing YAML files in <code className="bg-muted px-1 py-0.5 rounded font-mono">/workflows/</code>.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
