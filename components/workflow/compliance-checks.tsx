"use client";

import { useState } from "react";
import { CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils/cn";

interface ComplianceCheck {
  id: string;
  label: string;
  status: string;
  notes?: string | null;
}

interface ComplianceChecksProps {
  checks: ComplianceCheck[];
  stepRunActive: boolean;
}

export function ComplianceChecks({ checks: initial, stepRunActive }: ComplianceChecksProps) {
  const [checks, setChecks] = useState(initial);
  const [loading, setLoading] = useState<string | null>(null);
  const router = useRouter();

  async function resolve(id: string, status: "PASSED" | "FAILED" | "WAIVED") {
    setLoading(id);
    try {
      const res = await fetch(`/api/compliance/checks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error ?? "Failed to update check");
        return;
      }
      setChecks((prev) => prev.map((c) => c.id === id ? { ...c, status } : c));
      toast.success(status === "PASSED" ? "Check passed" : status === "WAIVED" ? "Check waived" : "Check failed");
      // Refresh to pick up step completion if all checks resolved
      router.refresh();
    } catch {
      toast.error("Failed to update check");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-2">
      {checks.map((check) => {
        const resolved = check.status === "PASSED" || check.status === "WAIVED";
        return (
          <div key={check.id} className={cn(
            "flex items-center gap-3 p-2.5 rounded-md border border-border",
            resolved ? "opacity-60" : ""
          )}>
            <div className="shrink-0">
              {check.status === "PASSED" ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
              ) : check.status === "FAILED" ? (
                <AlertCircle className="h-3.5 w-3.5 text-red-500" />
              ) : (
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              )}
            </div>
            <span className={cn("text-xs flex-1", resolved ? "line-through text-muted-foreground" : "")}>
              {check.label}
            </span>
            <StatusBadge status={check.status} />
            {stepRunActive && !resolved && (
              <div className="flex gap-1.5 shrink-0">
                <Button
                  size="sm"
                  className="h-6 text-[11px] px-2"
                  disabled={loading === check.id}
                  onClick={() => resolve(check.id, "PASSED")}
                >
                  Pass
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-6 text-[11px] px-2"
                  disabled={loading === check.id}
                  onClick={() => resolve(check.id, "WAIVED")}
                >
                  Waive
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-6 text-[11px] px-2"
                  disabled={loading === check.id}
                  onClick={() => resolve(check.id, "FAILED")}
                >
                  Fail
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
