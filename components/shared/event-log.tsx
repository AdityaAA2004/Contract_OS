import { cn } from "@/lib/utils/cn";
import { StatusBadge } from "@/components/ui/status-badge";

export interface EventLogEntry {
  id: string;
  createdAt: string | Date;
  eventType: string;
  entityId: string;
  entityType: string;
  actor?: { name?: string | null; email: string } | null;
  data?: Record<string, unknown> | null;
}

interface EventLogProps {
  entries: EventLogEntry[];
  mode?: "sidebar" | "full";
  className?: string;
}

function formatTime(date: string | Date, mode: "sidebar" | "full") {
  const d = new Date(date);
  if (mode === "sidebar") {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toISOString().replace("T", " ").slice(0, 19);
}

const EVENT_TYPE_COLORS: Record<string, "blue" | "amber" | "purple" | "green" | "red" | "gray"> = {
  "WORKFLOW": "blue",
  "APPROVAL": "amber",
  "CONTRACTOR": "purple",
  "COMPLIANCE": "green",
  "ASSIGNMENT": "red",
};

function eventColor(eventType: string) {
  const prefix = eventType.split("_")[0];
  return EVENT_TYPE_COLORS[prefix] ?? "gray";
}

export function EventLog({ entries, mode = "sidebar", className }: EventLogProps) {
  if (entries.length === 0) {
    return (
      <div className={cn("flex items-center justify-center py-8 text-xs text-muted-foreground", className)}>
        No events yet.
      </div>
    );
  }

  return (
    <div className={cn("space-y-0 overflow-y-auto", className)}>
      {entries.map((entry) => {
        const actorLabel = entry.actor
          ? (entry.actor.name ?? entry.actor.email)
          : "system";
        const isSystem = !entry.actor;

        return (
          <div key={entry.id} className="flex gap-3 px-3 py-2.5 border-b border-border/50 last:border-0">
            <span className="font-mono text-2xs text-muted-foreground pt-0.5 shrink-0 w-14">
              {formatTime(entry.createdAt, mode)}
            </span>
            <div className="flex-1 min-w-0">
              {mode === "full" ? (
                <div className="flex items-start gap-2 flex-wrap">
                  <StatusBadge status={entry.eventType} color={eventColor(entry.eventType)} className="shrink-0" />
                  <span className="font-mono text-xs text-primary/80 shrink-0">{entry.entityId.slice(0, 12)}…</span>
                  <span className={cn("text-xs", isSystem ? "text-muted-foreground italic" : "text-muted-foreground")}>
                    {actorLabel}
                  </span>
                </div>
              ) : (
                <p className="text-xs text-foreground/80">
                  <span className="font-medium">{entry.eventType.replace(/_/g, " ").toLowerCase()}</span>
                  {" "}
                  <span className={cn("text-muted-foreground", isSystem && "italic")}>
                    {isSystem ? "by system" : `by ${actorLabel}`}
                  </span>
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
