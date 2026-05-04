import fs from "fs";
import path from "path";
import { parse } from "yaml";
import { WorkflowTemplateFileSchema, validateTemplateDag } from "./workflow-schema";
import { prisma } from "@/lib/db/client";
import { Prisma, WorkflowTemplateSource } from "@prisma/client";

export interface SyncError {
  file: string;
  message: string;
}

export interface SyncResult {
  synced: string[];
  errors: SyncError[];
}

// Reads all *.yaml files from /workflows/, validates, and upserts to DB.
// FILE-sourced templates are read-only in the UI — files always win.
export async function syncWorkflowFiles(orgId: string): Promise<SyncResult> {
  const workflowsDir = path.join(process.cwd(), "workflows");
  const synced: string[] = [];
  const errors: SyncError[] = [];

  if (!fs.existsSync(workflowsDir)) {
    return { synced, errors };
  }

  const files = fs.readdirSync(workflowsDir).filter((f) => f.endsWith(".yaml") || f.endsWith(".yml"));

  for (const filename of files) {
    const filePath = path.join(workflowsDir, filename);
    try {
      const raw = fs.readFileSync(filePath, "utf-8");
      const parsed = parse(raw);
      const result = WorkflowTemplateFileSchema.safeParse(parsed);

      if (!result.success) {
        errors.push({ file: filename, message: result.error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ") });
        continue;
      }

      const template = result.data;
      const dagErrors = validateTemplateDag(template.steps);
      if (dagErrors.length > 0) {
        errors.push({ file: filename, message: dagErrors.join("; ") });
        continue;
      }

      await prisma.$transaction(async (tx) => {
        const upserted = await tx.workflowTemplate.upsert({
          where: { orgId_fileKey: { orgId, fileKey: template.id } },
          create: {
            orgId,
            name: template.name,
            description: template.description,
            source: WorkflowTemplateSource.FILE,
            fileKey: template.id,
            version: template.version,
            rawConfig: parsed as object,
          },
          update: {
            name: template.name,
            description: template.description,
            source: WorkflowTemplateSource.FILE,
            version: template.version,
            rawConfig: parsed as object,
          },
        });

        // Only replace steps when there are no active runs referencing this template.
        // Active runs snapshot the step set at creation — mutating steps under them breaks FK constraints.
        const activeRunCount = await tx.workflowRun.count({
          where: { templateId: upserted.id, status: { in: ["ACTIVE", "BLOCKED"] } },
        });

        if (activeRunCount === 0) {
          await tx.workflowStep.deleteMany({ where: { templateId: upserted.id } });
          await tx.workflowStep.createMany({
            data: template.steps.map((step, index) => ({
              templateId: upserted.id,
              stepId: step.id,
              type: step.type.toUpperCase() as "FORM" | "APPROVAL" | "MATCH" | "CONTRACT" | "COMPLIANCE" | "CHECKLIST" | "ASSIGNMENT",
              label: step.label,
              dependsOn: step.dependsOn,
              config: step.config ? (step.config as Prisma.InputJsonValue) : undefined,
              order: index,
            })),
          });
        } else {
          // Template has active runs — upsert steps individually to preserve FK integrity
          for (const [index, step] of template.steps.entries()) {
            await tx.workflowStep.upsert({
              where: { templateId_stepId: { templateId: upserted.id, stepId: step.id } },
              create: {
                templateId: upserted.id,
                stepId: step.id,
                type: step.type.toUpperCase() as "FORM" | "APPROVAL" | "MATCH" | "CONTRACT" | "COMPLIANCE" | "CHECKLIST" | "ASSIGNMENT",
                label: step.label,
                dependsOn: step.dependsOn,
                config: step.config ? (step.config as Prisma.InputJsonValue) : undefined,
                order: index,
              },
              update: {
                label: step.label,
                dependsOn: step.dependsOn,
                config: step.config ? (step.config as Prisma.InputJsonValue) : undefined,
                order: index,
              },
            });
          }
        }
      });

      synced.push(template.id);
    } catch (err) {
      errors.push({ file: filename, message: err instanceof Error ? err.message : String(err) });
    }
  }

  return { synced, errors };
}
