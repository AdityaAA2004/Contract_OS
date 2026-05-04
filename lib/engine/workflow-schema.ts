import { z } from "zod";

const STEP_TYPES = ["form", "approval", "match", "contract", "compliance", "checklist", "assignment"] as const;

export const WorkflowStepFileSchema = z.object({
  id: z.string().min(1),
  type: z.enum(STEP_TYPES),
  label: z.string().min(1),
  dependsOn: z.array(z.string()).default([]),
  config: z.record(z.unknown()).optional(),
});

export const WorkflowTemplateFileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  version: z.number().int().positive().default(1),
  description: z.string().optional(),
  steps: z.array(WorkflowStepFileSchema).min(1),
});

export type WorkflowTemplateFile = z.infer<typeof WorkflowTemplateFileSchema>;
export type WorkflowStepFile = z.infer<typeof WorkflowStepFileSchema>;

export function validateTemplateDag(steps: WorkflowStepFile[]): string[] {
  const errors: string[] = [];
  const stepIds = new Set(steps.map((s) => s.id));

  for (const step of steps) {
    for (const dep of step.dependsOn) {
      if (!stepIds.has(dep)) {
        errors.push(`Step "${step.id}" depends on unknown step "${dep}"`);
      }
    }
  }

  // DFS cycle detection
  const visited = new Set<string>();
  const inStack = new Set<string>();
  const adjacency = new Map<string, string[]>(steps.map((s) => [s.id, s.dependsOn]));

  function dfs(nodeId: string): boolean {
    if (inStack.has(nodeId)) return true; // cycle
    if (visited.has(nodeId)) return false;

    visited.add(nodeId);
    inStack.add(nodeId);

    for (const dep of adjacency.get(nodeId) ?? []) {
      if (dfs(dep)) {
        errors.push(`Circular dependency detected involving step "${nodeId}"`);
        return true;
      }
    }

    inStack.delete(nodeId);
    return false;
  }

  for (const step of steps) {
    if (!visited.has(step.id)) dfs(step.id);
  }

  return errors;
}
