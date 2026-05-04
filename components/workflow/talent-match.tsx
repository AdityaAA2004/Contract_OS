"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";

interface Contractor {
  id: string;
  firstName: string;
  lastName: string;
  title?: string | null;
  skills: string[];
  rateMin?: number | null;
  rateMax?: number | null;
}

interface TalentMatchProps {
  stepRunId: string;
}

export function TalentMatch({ stepRunId }: TalentMatchProps) {
  const [contractors, setContractors] = useState<Contractor[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/contractors")
      .then((r) => r.json())
      .then((data: Contractor[]) => setContractors(Array.isArray(data) ? data : []))
      .catch(() => toast.error("Failed to load contractors"));
  }, []);

  async function confirmMatch() {
    if (!selected) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/step-runs/${stepRunId}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: { matchedContractorId: selected } }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error ?? "Failed to confirm match");
        return;
      }
      toast.success("Contractor matched — moving to next step");
      router.refresh();
    } catch {
      toast.error("Failed to confirm match");
    } finally {
      setSubmitting(false);
    }
  }

  if (contractors.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        No contractors in the talent pool yet.{" "}
        <a href="/talent/new" className="underline">Add one</a>.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
        Select a contractor to match
      </p>

      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {contractors.map((c) => {
          const isSelected = selected === c.id;
          return (
            <button
              key={c.id}
              onClick={() => setSelected(isSelected ? null : c.id)}
              className={cn(
                "w-full flex items-center gap-3 p-3 rounded-md border text-left transition-colors",
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-border hover:bg-muted/50"
              )}
            >
              <Avatar className="h-7 w-7 shrink-0">
                <AvatarFallback className="text-[10px]">
                  {c.firstName[0]}{c.lastName[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium">{c.firstName} {c.lastName}</p>
                {c.title && <p className="text-[10px] text-muted-foreground truncate">{c.title}</p>}
                {c.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {c.skills.slice(0, 3).map((s) => (
                      <span key={s} className="px-1.5 py-0.5 bg-muted rounded text-[10px]">{s}</span>
                    ))}
                    {c.skills.length > 3 && (
                      <span className="text-[10px] text-muted-foreground">+{c.skills.length - 3}</span>
                    )}
                  </div>
                )}
              </div>
              {c.rateMax && (
                <p className="text-[11px] font-mono text-muted-foreground shrink-0">${c.rateMax}/hr</p>
              )}
              {isSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
            </button>
          );
        })}
      </div>

      <Button
        size="sm"
        className="h-7 text-xs"
        disabled={!selected || submitting}
        onClick={confirmMatch}
      >
        {submitting ? "Confirming…" : "Confirm Match & Continue"}
      </Button>
    </div>
  );
}
