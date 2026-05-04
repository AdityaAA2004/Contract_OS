"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";

const STEP_TYPES = ["form", "approval", "match", "contract", "compliance", "checklist", "assignment"] as const;
type StepType = (typeof STEP_TYPES)[number];

interface Step {
  id: string;
  type: StepType;
  label: string;
  dependsOn: string[];
}

export default function NewWorkflowTemplatePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [steps, setSteps] = useState<Step[]>([
    { id: "intake", type: "form", label: "Requisition Intake", dependsOn: [] },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function addStep() {
    const id = `step_${Date.now()}`;
    setSteps((prev) => [
      ...prev,
      { id, type: "form", label: "New Step", dependsOn: prev.length > 0 ? [prev[prev.length - 1].id] : [] },
    ]);
  }

  function removeStep(index: number) {
    const removed = steps[index];
    setSteps((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((s) => ({ ...s, dependsOn: s.dependsOn.filter((d) => d !== removed.id) }))
    );
  }

  function moveStep(index: number, direction: "up" | "down") {
    const newSteps = [...steps];
    const swap = direction === "up" ? index - 1 : index + 1;
    [newSteps[index], newSteps[swap]] = [newSteps[swap], newSteps[index]];
    setSteps(newSteps);
  }

  function updateStep(index: number, update: Partial<Step>) {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, ...update } : s)));
  }

  async function handleSave() {
    if (!name.trim()) { setError("Template name is required"); return; }
    if (steps.length === 0) { setError("At least one step is required"); return; }

    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/workflow-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, steps }),
      });

      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed to save"); return; }

      router.push(`/workflow-templates/${data.id}`);
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold">New Workflow Template</h2>
        <p className="text-muted-foreground">Build a reusable hiring workflow step by step.</p>
      </div>

      {/* Name & description */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div>
            <label className="text-sm font-medium">Name *</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Engineering Contractor Hire"
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
          </div>
        </CardContent>
      </Card>

      {/* Steps */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">Steps</h3>
          <Button variant="outline" size="sm" onClick={addStep}>
            <Plus className="h-4 w-4" />
            Add Step
          </Button>
        </div>

        {steps.map((step, index) => (
          <Card key={step.id}>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                  {index + 1}
                </div>
                <input
                  value={step.label}
                  onChange={(e) => updateStep(index, { label: e.target.value })}
                  className="flex-1 rounded-md border bg-background px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <select
                  value={step.type}
                  onChange={(e) => updateStep(index, { type: e.target.value as StepType })}
                  className="rounded-md border bg-background px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  {STEP_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <Button variant="ghost" size="icon" onClick={() => moveStep(index, "up")} disabled={index === 0}>
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => moveStep(index, "down")} disabled={index === steps.length - 1}>
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => removeStep(index)}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>

              {/* Step ID */}
              <div className="flex items-center gap-2">
                <label className="text-xs text-muted-foreground w-16 shrink-0">ID:</label>
                <input
                  value={step.id}
                  onChange={(e) => updateStep(index, { id: e.target.value })}
                  className="flex-1 rounded-md border bg-background px-2 py-1 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              {/* Dependencies */}
              {steps.length > 1 && (
                <div className="flex items-start gap-2">
                  <label className="text-xs text-muted-foreground w-16 shrink-0 pt-1">Depends on:</label>
                  <div className="flex flex-wrap gap-1.5">
                    {steps
                      .filter((_, i) => i !== index)
                      .map((other) => (
                        <button
                          key={other.id}
                          onClick={() => {
                            const deps = step.dependsOn.includes(other.id)
                              ? step.dependsOn.filter((d) => d !== other.id)
                              : [...step.dependsOn, other.id];
                            updateStep(index, { dependsOn: deps });
                          }}
                          className={`text-xs px-2 py-0.5 rounded-full border transition-colors ${
                            step.dependsOn.includes(other.id)
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-muted-foreground border-input hover:bg-accent"
                          }`}
                        >
                          {other.label || other.id}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex gap-2">
        <Button onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save Template"}
        </Button>
        <Button variant="outline" onClick={() => router.back()}>Cancel</Button>
      </div>
    </div>
  );
}
