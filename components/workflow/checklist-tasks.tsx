"use client";

import { useState } from "react";
import { CheckCircle2, Circle, MinusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils/cn";

interface Task {
  id: string;
  label: string;
  description?: string | null;
  status: string;
}

interface ChecklistTasksProps {
  tasks: Task[];
  stepRunActive: boolean;
}

export function ChecklistTasks({ tasks: initial, stepRunActive }: ChecklistTasksProps) {
  const [tasks, setTasks] = useState(initial);
  const [loading, setLoading] = useState<string | null>(null);
  const router = useRouter();

  async function update(id: string, status: "COMPLETED" | "SKIPPED") {
    setLoading(id);
    try {
      const res = await fetch(`/api/checklist/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error ?? "Failed to update task");
        return;
      }
      setTasks((prev) => prev.map((t) => t.id === id ? { ...t, status } : t));
      toast.success(status === "COMPLETED" ? "Task completed" : "Task skipped");
      router.refresh();
    } catch {
      toast.error("Failed to update task");
    } finally {
      setLoading(null);
    }
  }

  const done = tasks.filter((t) => t.status === "COMPLETED" || t.status === "SKIPPED").length;

  return (
    <div className="space-y-1.5">
      <p className="text-[10px] text-muted-foreground">{done}/{tasks.length} completed</p>
      {tasks.map((task) => {
        const completed = task.status === "COMPLETED";
        const skipped = task.status === "SKIPPED";
        const resolved = completed || skipped;
        return (
          <div key={task.id} className={cn(
            "flex items-center gap-3 p-2.5 rounded-md border border-border",
            resolved ? "opacity-60" : ""
          )}>
            <div className="shrink-0">
              {completed ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
              ) : skipped ? (
                <MinusCircle className="h-3.5 w-3.5 text-muted-foreground" />
              ) : (
                <Circle className="h-3.5 w-3.5 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className={cn("text-xs", resolved ? "line-through text-muted-foreground" : "font-medium")}>
                {task.label}
              </p>
              {task.description && (
                <p className="text-[10px] text-muted-foreground truncate">{task.description}</p>
              )}
            </div>
            {stepRunActive && !resolved && (
              <div className="flex gap-1.5 shrink-0">
                <Button
                  size="sm"
                  className="h-6 text-[11px] px-2"
                  disabled={loading === task.id}
                  onClick={() => update(task.id, "COMPLETED")}
                >
                  Done
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-6 text-[11px] px-2"
                  disabled={loading === task.id}
                  onClick={() => update(task.id, "SKIPPED")}
                >
                  Skip
                </Button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
