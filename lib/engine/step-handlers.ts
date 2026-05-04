import { prisma } from "@/lib/db/client";
import { StepType } from "@prisma/client";

// Called when a StepRun transitions to ACTIVE.
// Returns true if the step should be immediately auto-completed (no human action needed).
export async function activateStep(
  stepRunId: string,
  stepType: StepType,
  config: unknown,
  orgId: string
): Promise<boolean> {
  switch (stepType) {
    case StepType.FORM:
      return false;

    case StepType.APPROVAL:
      await handleApprovalActivation(stepRunId, config, orgId);
      return false;

    case StepType.MATCH:
      return false;

    case StepType.CONTRACT:
      // e-sign is out of MVP scope — create packet as metadata record and auto-complete
      await handleContractActivation(stepRunId, orgId);
      return true;

    case StepType.COMPLIANCE:
      await handleComplianceActivation(stepRunId, config);
      return false;

    case StepType.CHECKLIST:
      await handleChecklistActivation(stepRunId, config);
      return false;

    case StepType.ASSIGNMENT:
      return false;
  }
}

async function handleApprovalActivation(stepRunId: string, config: unknown, orgId: string) {
  const cfg = config as Record<string, unknown> | null | undefined;
  let approverId: string | undefined = cfg?.approverId as string | undefined;

  // Fall back to the first ADMIN user in the org if no approver configured
  if (!approverId) {
    const admin = await prisma.user.findFirst({
      where: { orgId, role: "ADMIN" },
      select: { id: true },
    });
    approverId = admin?.id;
  }

  if (!approverId) return;

  await prisma.approval.create({
    data: { stepRunId, approverId },
  });
}

async function handleContractActivation(stepRunId: string, orgId: string) {
  // Find the assignment linked to this workflow run's requisition (if any)
  const stepRun = await prisma.stepRun.findUniqueOrThrow({
    where: { id: stepRunId },
    include: { workflowRun: { include: { requisition: true } } },
  });

  await prisma.contractPacket.create({
    data: {
      contractType: "SOW",
      status: "DRAFT",
      parties: [],
    },
  });
}

async function handleComplianceActivation(stepRunId: string, config: unknown) {
  const cfg = config as { checks?: { label: string; description?: string }[] } | null | undefined;
  const checks = cfg?.checks ?? [
    { label: "Background Check" },
    { label: "NDA Signed" },
    { label: "Worker Classification Review" },
  ];

  await prisma.complianceCheck.createMany({
    data: checks.map((check) => ({
      stepRunId,
      label: check.label,
      description: check.description,
    })),
  });
}

async function handleChecklistActivation(stepRunId: string, config: unknown) {
  const cfg = config as { tasks?: { label: string; description?: string }[] } | null | undefined;
  const tasks = cfg?.tasks ?? [
    { label: "System access provisioned" },
    { label: "Equipment assigned" },
    { label: "Onboarding call scheduled" },
  ];

  await prisma.offboardingTask.createMany({
    data: tasks.map((task) => ({
      stepRunId,
      label: task.label,
      description: task.description,
    })),
  });
}
