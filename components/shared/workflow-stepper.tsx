import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface WorkflowStep {
  id: string;
  label: string;
  status: "completed" | "active" | "pending" | "blocked" | "skipped";
}

interface WorkflowStepperProps {
  steps: WorkflowStep[];
  className?: string;
}

export function WorkflowStepper({ steps, className }: WorkflowStepperProps) {
  return (
    <div className={cn("flex flex-col gap-0", className)}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <div key={step.id} className="flex gap-3">
            {/* Indicator + connector */}
            <div className="flex flex-col items-center">
              <div className="shrink-0 mt-0.5">
                {step.status === "completed" && (
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                )}
                {step.status === "active" && (
                  <div className="h-4 w-4 rounded-full bg-primary flex items-center justify-center">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                  </div>
                )}
                {step.status === "blocked" && (
                  <div className="h-4 w-4 rounded-full bg-red-500/20 border border-red-500 flex items-center justify-center">
                    <div className="h-1.5 w-1.5 rounded-full bg-red-500" />
                  </div>
                )}
                {(step.status === "pending" || step.status === "skipped") && (
                  <div className="h-4 w-4 rounded-full border border-border bg-background" />
                )}
              </div>
              {!isLast && (
                <div className={cn(
                  "w-px flex-1 my-1",
                  step.status === "completed" ? "bg-green-500/50" : "bg-border"
                )} />
              )}
            </div>
            {/* Label */}
            <div className="pb-4">
              <p className={cn(
                "text-xs font-medium",
                step.status === "active" && "text-primary",
                step.status === "completed" && "text-muted-foreground",
                step.status === "blocked" && "text-red-500",
                (step.status === "pending" || step.status === "skipped") && "text-muted-foreground"
              )}>
                {step.label}
              </p>
              {step.status === "active" && (
                <p className="text-2xs text-primary/70 mt-0.5">In progress</p>
              )}
              {step.status === "blocked" && (
                <p className="text-2xs text-red-500/70 mt-0.5">Blocked</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
