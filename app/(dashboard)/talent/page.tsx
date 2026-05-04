"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Search, Plus } from "lucide-react";
import { toast } from "sonner";

interface Contractor {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  title?: string | null;
  skills: string[];
  rateMin?: number | null;
  rateMax?: number | null;
  _count: { assignments: number };
  talentPools: { talentPool: { name: string } }[];
}

const STATUSES = ["Available", "On Assignment", "Offboarded"];

export default function TalentPoolPage() {
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [search, setSearch] = useState("");
  const [skillFilter, setSkillFilter] = useState("");

  useEffect(() => {
    fetch("/api/contractors")
      .then((r) => r.json())
      .then(setContractors)
      .catch(() => toast.error("Failed to load contractors"));
  }, []);

  const filtered = contractors.filter((c) => {
    const name = `${c.firstName} ${c.lastName}`.toLowerCase();
    if (search && !name.includes(search.toLowerCase()) && !c.email.toLowerCase().includes(search.toLowerCase())) return false;
    if (skillFilter && !c.skills.some((s) => s.toLowerCase().includes(skillFilter.toLowerCase()))) return false;
    return true;
  });

  const pools = Array.from(new Set(contractors.flatMap((c) => c.talentPools.map((m) => m.talentPool.name))));

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <PageHeader
        title="Talent Pool"
        subtitle={`${contractors.length} contractors`}
        actions={
          <Button size="sm" asChild>
            <Link href="/talent/new"><Plus className="h-3.5 w-3.5 mr-1" />Add Contractor</Link>
          </Button>
        }
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Filter sidebar */}
        <aside className="w-[200px] shrink-0 border-r border-border bg-card overflow-y-auto p-4 space-y-5">
          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Pools</p>
            <div className="space-y-1.5">
              {pools.map((pool) => (
                <label key={pool} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox className="h-3.5 w-3.5" />
                  <span className="text-xs text-foreground/80">{pool}</span>
                </label>
              ))}
              {pools.length === 0 && <p className="text-xs text-muted-foreground">No pools yet</p>}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Status</p>
            <div className="space-y-1.5">
              {STATUSES.map((s) => (
                <label key={s} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox className="h-3.5 w-3.5" />
                  <span className="text-xs text-foreground/80">{s}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Skills</p>
            <input
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              placeholder="Filter skills…"
              className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </aside>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <div className="px-4 py-2.5 border-b border-border flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email…"
              className="flex-1 bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none"
            />
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-[10px] uppercase tracking-wider pl-4 w-8"></TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider">Name</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider">Pool</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider">Skills</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider">Status</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider">Rate</TableHead>
                <TableHead className="text-[10px] uppercase tracking-wider text-right pr-4">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground text-xs py-12">
                    {contractors.length === 0 ? "No contractors yet." : "No results match your filters."}
                  </TableCell>
                </TableRow>
              ) : filtered.map((c) => {
                const initials = `${c.firstName[0]}${c.lastName[0]}`.toUpperCase();
                const pool = c.talentPools[0]?.talentPool.name;
                const status = c._count.assignments > 0 ? "ON_ASSIGNMENT" : "AVAILABLE";
                return (
                  <TableRow key={c.id} className="group">
                    <TableCell className="pl-4">
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="text-[10px] bg-zinc-200 dark:bg-zinc-700">{initials}</AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-medium">{c.firstName} {c.lastName}</p>
                      {c.title && <p className="text-[10px] text-muted-foreground">{c.title}</p>}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{pool ?? "—"}</TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {c.skills.slice(0, 2).map((skill) => (
                          <span key={skill} className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-[10px]">{skill}</span>
                        ))}
                        {c.skills.length > 2 && <span className="text-[10px] text-muted-foreground">+{c.skills.length - 2}</span>}
                      </div>
                    </TableCell>
                    <TableCell><StatusBadge status={status} /></TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {c.rateMin && c.rateMax ? `$${Number(c.rateMin).toFixed(0)}–$${Number(c.rateMax).toFixed(0)}` : "—"}
                    </TableCell>
                    <TableCell className="text-right pr-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                        <Link href={`/talent/${c.id}`}>View</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
