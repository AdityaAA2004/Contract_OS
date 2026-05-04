import { prisma } from "@/lib/db/client";
import { Prisma, StepRunStatus, WorkflowRunStatus, StepType } from "@prisma/client";
import { activateStep } from "./step-handlers";
import { writeEvent } from "@/lib/utils/event-log";

export async function startWorkflowRun(
  templateId: string,
  requisitionId: string,
  orgId: string,
  actorId?: string
) {
  const template = await prisma.workflowTemplate.findUniqueOrThrow({
    where: { id: templateId },
    include: { steps: { orderBy: { order: "asc" } } },
  });

  const run = await prisma.workflowRun.create({
    data: {
      orgId,
      templateId,
      requisitionId,
      templateVersion: template.version,
      stepRuns: {
        create: template.steps.map((step) => ({
          stepId: step.id,
          stepKey: step.stepId,
          status: StepRunStatus.PENDING,
        })),
      },
    },
    include: { stepRuns: true },
  });

  await writeEvent({
    orgId,
    entityType: "WorkflowRun",
    entityId: run.id,
    eventType: "WORKFLOW_RUN_STARTED",
    actorId,
    data: { templateId, requisitionId },
  });

  // Activate steps with no dependencies
  await advanceWorkflowRun(run.id, orgId, actorId);

  return run;
}

// Checks for PENDING steps whose dependencies are all COMPLETED and activates them.
export async function advanceWorkflowRun(runId: string, orgId: string, actorId?: string) {
  const run = await prisma.workflowRun.findUniqueOrThrow({
    where: { id: runId },
    include: {
      stepRuns: true,
      template: { include: { steps: true } },
    },
  });

  if (run.status !== WorkflowRunStatus.ACTIVE) return;

  const completedKeys = new Set(
    run.stepRuns.filter((sr) => sr.status === StepRunStatus.COMPLETED).map((sr) => sr.stepKey)
  );

  const pendingStepRuns = run.stepRuns.filter((sr) => sr.status === StepRunStatus.PENDING);

  for (const stepRun of pendingStepRuns) {
    const stepDef = run.template.steps.find((s) => s.id === stepRun.stepId);
    if (!stepDef) continue;

    const depsAllComplete = stepDef.dependsOn.every((dep) => completedKeys.has(dep));
    if (!depsAllComplete) continue;

    await prisma.stepRun.update({
      where: { id: stepRun.id },
      data: { status: StepRunStatus.ACTIVE, startedAt: new Date() },
    });

    await writeEvent({
      orgId,
      entityType: "StepRun",
      entityId: stepRun.id,
      eventType: "STEP_ACTIVATED",
      actorId,
      data: { stepKey: stepRun.stepKey, stepType: stepDef.type },
    });

    const autoComplete = await activateStep(stepRun.id, stepDef.type as StepType, stepDef.config, orgId);
    if (autoComplete) {
      await completeStep(stepRun.id, orgId, { autoCompleted: true }, actorId);
    }
  }

  // Check if all steps are complete → mark run complete
  const allStepRuns = await prisma.stepRun.findMany({ where: { workflowRunId: runId } });
  const allDone = allStepRuns.every(
    (sr) => sr.status === StepRunStatus.COMPLETED || sr.status === StepRunStatus.SKIPPED
  );
  if (allDone) {
    await prisma.workflowRun.update({
      where: { id: runId },
      data: { status: WorkflowRunStatus.COMPLETED, completedAt: new Date() },
    });
    await writeEvent({
      orgId,
      entityType: "WorkflowRun",
      entityId: runId,
      eventType: "WORKFLOW_RUN_COMPLETED",
      actorId,
    });
  }
}

export async function completeStep(
  stepRunId: string,
  orgId: string,
  data?: Record<string, unknown>,
  actorId?: string
) {
  const stepRun = await prisma.stepRun.findUniqueOrThrow({
    where: { id: stepRunId },
    include: { workflowRun: true },
  });

  await prisma.stepRun.update({
    where: { id: stepRunId },
    data: {
      status: StepRunStatus.COMPLETED,
      completedAt: new Date(),
      ...(data ? { data: data as Prisma.InputJsonValue } : {}),
    },
  });

  await writeEvent({
    orgId,
    entityType: "StepRun",
    entityId: stepRunId,
    eventType: "STEP_COMPLETED",
    actorId,
    data,
  });

  await advanceWorkflowRun(stepRun.workflowRunId, orgId, actorId);
}

export async function recordApproval(
  approvalId: string,
  decision: "APPROVED" | "REJECTED",
  orgId: string,
  actorId: string,
  note?: string
) {
  const approval = await prisma.approval.findUniqueOrThrow({
    where: { id: approvalId },
    include: { stepRun: { include: { workflowRun: true } } },
  });

  await prisma.approval.update({
    where: { id: approvalId },
    data: { decision, note, decidedAt: new Date() },
  });

  await writeEvent({
    orgId,
    entityType: "Approval",
    entityId: approvalId,
    eventType: "APPROVAL_RECORDED",
    actorId,
    data: { decision, note },
  });

  if (decision === "APPROVED") {
    await completeStep(approval.stepRunId, orgId, { approvalDecision: "APPROVED" }, actorId);
  } else {
    await prisma.stepRun.update({
      where: { id: approval.stepRunId },
      data: { status: StepRunStatus.BLOCKED },
    });
    await prisma.workflowRun.update({
      where: { id: approval.stepRun.workflowRunId },
      data: { status: WorkflowRunStatus.BLOCKED },
    });
    await writeEvent({
      orgId,
      entityType: "WorkflowRun",
      entityId: approval.stepRun.workflowRunId,
      eventType: "WORKFLOW_RUN_BLOCKED",
      actorId,
      data: { reason: "Approval rejected", approvalId },
    });
  }
}
