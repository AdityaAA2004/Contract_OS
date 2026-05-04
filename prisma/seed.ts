import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // ── Organization ─────────────────────────────────────────────────────────
  const org = await prisma.organization.upsert({
    where: { slug: "hatch-ventures" },
    update: {},
    create: {
      name: "Hatch Ventures",
      slug: "hatch-ventures",
    },
  });
  console.log(`Org: ${org.name} (${org.id})`);

  // ── Users ─────────────────────────────────────────────────────────────────
  const admin = await prisma.user.upsert({
    where: { email: "admin@hatchventures.com" },
    update: {},
    create: {
      orgId: org.id,
      name: "Aditya Archunan",
      email: "admin@hatchventures.com",
      role: UserRole.ADMIN,
    },
  });

  const hm = await prisma.user.upsert({
    where: { email: "hiring@hatchventures.com" },
    update: {},
    create: {
      orgId: org.id,
      name: "Sarah Chen",
      email: "hiring@hatchventures.com",
      role: UserRole.HIRING_MANAGER,
    },
  });

  const reviewer = await prisma.user.upsert({
    where: { email: "legal@hatchventures.com" },
    update: {},
    create: {
      orgId: org.id,
      name: "Marcus Rivera",
      email: "legal@hatchventures.com",
      role: UserRole.REVIEWER,
    },
  });

  console.log(`Users: ${admin.email}, ${hm.email}, ${reviewer.email}`);

  // ── Talent Pools ──────────────────────────────────────────────────────────
  const engPool = await prisma.talentPool.upsert({
    where: { orgId_name: { orgId: org.id, name: "Engineering" } },
    update: {},
    create: {
      orgId: org.id,
      name: "Engineering",
      description: "Software engineers, architects, and technical leads",
    },
  });

  const designPool = await prisma.talentPool.upsert({
    where: { orgId_name: { orgId: org.id, name: "Design" } },
    update: {},
    create: {
      orgId: org.id,
      name: "Design",
      description: "Product designers, UX researchers, and brand creatives",
    },
  });

  const financePool = await prisma.talentPool.upsert({
    where: { orgId_name: { orgId: org.id, name: "Finance & Legal" } },
    update: {},
    create: {
      orgId: org.id,
      name: "Finance & Legal",
      description: "Fractional CFOs, compliance advisors, and legal contractors",
    },
  });

  console.log(`Pools: Engineering, Design, Finance & Legal`);

  // ── Contractors ───────────────────────────────────────────────────────────
  const contractors = await Promise.all([
    prisma.contractor.upsert({
      where: { orgId_email: { orgId: org.id, email: "jordan.lee@freelance.dev" } },
      update: {},
      create: {
        orgId: org.id,
        firstName: "Jordan",
        lastName: "Lee",
        email: "jordan.lee@freelance.dev",
        title: "Senior Full-Stack Engineer",
        skills: ["TypeScript", "React", "Next.js", "PostgreSQL", "AWS"],
        rateMin: 140,
        rateMax: 175,
      },
    }),
    prisma.contractor.upsert({
      where: { orgId_email: { orgId: org.id, email: "priya.sharma@devops.io" } },
      update: {},
      create: {
        orgId: org.id,
        firstName: "Priya",
        lastName: "Sharma",
        email: "priya.sharma@devops.io",
        title: "Platform Engineer",
        skills: ["Kubernetes", "Terraform", "Go", "AWS", "Datadog"],
        rateMin: 150,
        rateMax: 190,
      },
    }),
    prisma.contractor.upsert({
      where: { orgId_email: { orgId: org.id, email: "alex.kim@design.co" } },
      update: {},
      create: {
        orgId: org.id,
        firstName: "Alex",
        lastName: "Kim",
        email: "alex.kim@design.co",
        title: "Senior Product Designer",
        skills: ["Figma", "User Research", "Design Systems", "Prototyping"],
        rateMin: 110,
        rateMax: 145,
      },
    }),
    prisma.contractor.upsert({
      where: { orgId_email: { orgId: org.id, email: "morgan.wells@cfopartners.com" } },
      update: {},
      create: {
        orgId: org.id,
        firstName: "Morgan",
        lastName: "Wells",
        email: "morgan.wells@cfopartners.com",
        title: "Fractional CFO",
        skills: ["Financial Modeling", "FP&A", "SaaS Metrics", "Fundraising"],
        rateMin: 200,
        rateMax: 250,
      },
    }),
    prisma.contractor.upsert({
      where: { orgId_email: { orgId: org.id, email: "dana.okoye@backend.dev" } },
      update: {},
      create: {
        orgId: org.id,
        firstName: "Dana",
        lastName: "Okoye",
        email: "dana.okoye@backend.dev",
        title: "Backend Engineer",
        skills: ["Python", "FastAPI", "PostgreSQL", "Redis", "Kafka"],
        rateMin: 120,
        rateMax: 155,
      },
    }),
  ]);

  // Pool memberships
  await Promise.all([
    prisma.talentPoolMember.upsert({
      where: { talentPoolId_contractorId: { talentPoolId: engPool.id, contractorId: contractors[0].id } },
      update: {},
      create: { talentPoolId: engPool.id, contractorId: contractors[0].id },
    }),
    prisma.talentPoolMember.upsert({
      where: { talentPoolId_contractorId: { talentPoolId: engPool.id, contractorId: contractors[1].id } },
      update: {},
      create: { talentPoolId: engPool.id, contractorId: contractors[1].id },
    }),
    prisma.talentPoolMember.upsert({
      where: { talentPoolId_contractorId: { talentPoolId: engPool.id, contractorId: contractors[4].id } },
      update: {},
      create: { talentPoolId: engPool.id, contractorId: contractors[4].id },
    }),
    prisma.talentPoolMember.upsert({
      where: { talentPoolId_contractorId: { talentPoolId: designPool.id, contractorId: contractors[2].id } },
      update: {},
      create: { talentPoolId: designPool.id, contractorId: contractors[2].id },
    }),
    prisma.talentPoolMember.upsert({
      where: { talentPoolId_contractorId: { talentPoolId: financePool.id, contractorId: contractors[3].id } },
      update: {},
      create: { talentPoolId: financePool.id, contractorId: contractors[3].id },
    }),
  ]);

  console.log(`Contractors: ${contractors.map((c) => `${c.firstName} ${c.lastName}`).join(", ")}`);

  // ── Workflow Template ─────────────────────────────────────────────────────
  const rawConfig = {
    name: "Standard Contractor Hire",
    steps: [
      { id: "intake", type: "form", label: "Requisition Intake" },
      { id: "pool_match", type: "match", label: "Talent Pool Match", dependsOn: ["intake"] },
      { id: "hiring_approval", type: "approval", label: "Hiring Manager Approval", dependsOn: ["pool_match"] },
      { id: "contract_send", type: "contract", label: "Contract Packet", dependsOn: ["hiring_approval"] },
      { id: "compliance_check", type: "compliance", label: "Compliance Gate", dependsOn: ["contract_send"] },
      { id: "onboarding", type: "checklist", label: "Onboarding", dependsOn: ["compliance_check"] },
      { id: "activate", type: "assignment", label: "Activate Assignment", dependsOn: ["onboarding"] },
    ],
  };

  const template = await prisma.workflowTemplate.upsert({
    where: { orgId_fileKey: { orgId: org.id, fileKey: "standard-hire" } },
    update: {},
    create: {
      orgId: org.id,
      name: "Standard Contractor Hire",
      description: "Full 7-step hiring workflow: intake → match → approval → contract → compliance → onboarding → activate",
      source: "UI",
      fileKey: "standard-hire",
      rawConfig,
      steps: {
        create: [
          { stepId: "intake", type: "FORM", label: "Requisition Intake", dependsOn: [], order: 0 },
          { stepId: "pool_match", type: "MATCH", label: "Talent Pool Match", dependsOn: ["intake"], order: 1 },
          { stepId: "hiring_approval", type: "APPROVAL", label: "Hiring Manager Approval", dependsOn: ["pool_match"], order: 2 },
          { stepId: "contract_send", type: "CONTRACT", label: "Contract Packet", dependsOn: ["hiring_approval"], order: 3 },
          { stepId: "compliance_check", type: "COMPLIANCE", label: "Compliance Gate", dependsOn: ["contract_send"], order: 4 },
          { stepId: "onboarding", type: "CHECKLIST", label: "Onboarding", dependsOn: ["compliance_check"], order: 5 },
          { stepId: "activate", type: "ASSIGNMENT", label: "Activate Assignment", dependsOn: ["onboarding"], order: 6 },
        ],
      },
    },
  });

  console.log(`Workflow template: ${template.name}`);

  // ── Requisitions ──────────────────────────────────────────────────────────
  const req1 = await prisma.requisition.create({
    data: {
      orgId: org.id,
      title: "Senior Full-Stack Engineer",
      description: "6-month engagement building the ContractOS web platform. TypeScript/Next.js/PostgreSQL stack.",
      department: "Engineering",
      rateMax: 170,
      startDate: new Date("2026-05-15"),
      endDate: new Date("2026-11-15"),
    },
  });

  const req2 = await prisma.requisition.create({
    data: {
      orgId: org.id,
      title: "Fractional CFO (Part-Time)",
      description: "Series A prep, financial modeling, and investor reporting. 2 days/week.",
      department: "Finance",
      rateMax: 240,
      startDate: new Date("2026-05-01"),
    },
  });

  console.log(`Requisitions: "${req1.title}", "${req2.title}"`);

  // ── Active WorkflowRun (req1 — currently in Approval step) ───────────────
  const templateWithSteps = await prisma.workflowTemplate.findUniqueOrThrow({
    where: { id: template.id },
    include: { steps: { orderBy: { order: "asc" } } },
  });

  const run1 = await prisma.workflowRun.create({
    data: {
      orgId: org.id,
      templateId: template.id,
      requisitionId: req1.id,
      status: "ACTIVE",
      templateVersion: 1,
      startedAt: new Date("2026-04-20"),
    },
  });

  const stepMap = new Map(templateWithSteps.steps.map((s) => [s.stepId, s]));

  // intake — COMPLETED
  const intakeRun = await prisma.stepRun.create({
    data: {
      workflowRunId: run1.id,
      stepId: stepMap.get("intake")!.id,
      stepKey: "intake",
      status: "COMPLETED",
      startedAt: new Date("2026-04-20"),
      completedAt: new Date("2026-04-20"),
      data: { title: "Senior Full-Stack Engineer", department: "Engineering", rateMax: 170 },
    },
  });

  // pool_match — COMPLETED
  const matchRun = await prisma.stepRun.create({
    data: {
      workflowRunId: run1.id,
      stepId: stepMap.get("pool_match")!.id,
      stepKey: "pool_match",
      status: "COMPLETED",
      startedAt: new Date("2026-04-21"),
      completedAt: new Date("2026-04-22"),
      data: { matched: ["jordan.lee@freelance.dev", "dana.okoye@backend.dev"] },
    },
  });

  // hiring_approval — ACTIVE (waiting for decision)
  const approvalRun = await prisma.stepRun.create({
    data: {
      workflowRunId: run1.id,
      stepId: stepMap.get("hiring_approval")!.id,
      stepKey: "hiring_approval",
      status: "ACTIVE",
      startedAt: new Date("2026-04-22"),
    },
  });

  await prisma.approval.create({
    data: {
      stepRunId: approvalRun.id,
      approverId: hm.id,
    },
  });

  // Remaining steps — PENDING
  for (const key of ["contract_send", "compliance_check", "onboarding", "activate"]) {
    await prisma.stepRun.create({
      data: {
        workflowRunId: run1.id,
        stepId: stepMap.get(key)!.id,
        stepKey: key,
        status: "PENDING",
      },
    });
  }

  console.log(`WorkflowRun for "${req1.title}" — active at hiring_approval step`);

  // ── Active Assignment (Jordan — already hired earlier) ────────────────────
  const assignment = await prisma.assignment.create({
    data: {
      orgId: org.id,
      contractorId: contractors[0].id,
      title: "Platform Eng — ContractOS Core",
      status: "ACTIVE",
      rate: 160,
      startDate: new Date("2026-03-01"),
      endDate: new Date("2026-08-31"),
    },
  });

  await prisma.contractPacket.create({
    data: {
      assignmentId: assignment.id,
      contractType: "SOW",
      status: "SIGNED",
      parties: ["Hatch Ventures", "Jordan Lee"],
      effectiveDate: new Date("2026-03-01"),
      expiryDate: new Date("2026-08-31"),
    },
  });

  console.log(`Assignment: Jordan Lee — ${assignment.title}`);

  // ── Event Log entries ─────────────────────────────────────────────────────
  await prisma.eventLog.createMany({
    data: [
      {
        orgId: org.id,
        entityType: "WorkflowRun",
        entityId: run1.id,
        eventType: "WORKFLOW_RUN_STARTED",
        actorId: hm.id,
        data: { requisitionTitle: req1.title },
        createdAt: new Date("2026-04-20T09:00:00Z"),
      },
      {
        orgId: org.id,
        entityType: "StepRun",
        entityId: intakeRun.id,
        eventType: "STEP_COMPLETED",
        actorId: hm.id,
        data: { stepKey: "intake" },
        createdAt: new Date("2026-04-20T09:15:00Z"),
      },
      {
        orgId: org.id,
        entityType: "StepRun",
        entityId: matchRun.id,
        eventType: "STEP_COMPLETED",
        actorId: null,
        data: { stepKey: "pool_match", matchCount: 2 },
        createdAt: new Date("2026-04-22T10:00:00Z"),
      },
      {
        orgId: org.id,
        entityType: "StepRun",
        entityId: approvalRun.id,
        eventType: "STEP_ACTIVE",
        actorId: null,
        data: { stepKey: "hiring_approval" },
        createdAt: new Date("2026-04-22T10:01:00Z"),
      },
      {
        orgId: org.id,
        entityType: "Assignment",
        entityId: assignment.id,
        eventType: "ASSIGNMENT_CREATED",
        actorId: admin.id,
        data: { contractorEmail: contractors[0].email, title: assignment.title },
        createdAt: new Date("2026-03-01T08:00:00Z"),
      },
    ],
  });

  console.log("\n─── Seed complete ───────────────────────────────────────────");
  console.log("Org:    Hatch Ventures");
  console.log("Users:  admin@hatchventures.com (ADMIN)");
  console.log("        hiring@hatchventures.com (HIRING_MANAGER)");
  console.log("        legal@hatchventures.com (REVIEWER)");
  console.log("Note:   workosUserId is null — link via WorkOS webhook after first SSO login");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
