# ContractOS

> Workflow engine for direct contractor hiring. Define, run, and audit repeatable hiring workflows — without staffing vendors.

---

## What is ContractOS?

Contractor-heavy companies today rely on three things they shouldn't have to: staffing vendors, manual coordination across fragmented tools, and repeated onboarding of the same contractors. This is expensive, opaque, and un-auditable.

**ContractOS is operations infrastructure, not a marketplace.** It gives companies a programmable system to define their contractor hiring process as a reusable, configurable workflow — and execute it with full auditability, from requisition intake through assignment activation and offboarding.

---

## Core Thesis

> A company should be able to define and execute a repeatable contractor hiring workflow without defaulting to a staffing vendor.

ContractOS makes that possible by treating the hiring process as a first-class, declarative object — a `WorkflowTemplate` — that can be versioned, run against any requisition, and audited step by step.

---

## Who is it for?

- Mid-size to enterprise companies with 20+ active contractors at a time
- Currently running contractor hiring through staffing vendors or manual processes
- Teams with enough internal process maturity to want to own their workflow

---

## Features (MVP)

| Area | What's included |
|---|---|
| **Workflow Engine** | Declarative step-based state machine with dependency resolution |
| **Workflow Builder** | Visual drag-and-drop template editor (UI or YAML file-synced) |
| **Step Types** | Form intake, talent pool match, approval gate, contract packet, compliance check, onboarding checklist, assignment activation |
| **Approvals** | Human-in-the-loop approval steps with decision tracking |
| **Compliance Gates** | Checklist-based gating (background check, NDA, worker classification, etc.) |
| **Talent Pools** | Curated contractor rosters scoped to your organization |
| **Requisitions** | Structured role requests that trigger workflow runs |
| **Assignments** | Lifecycle management: active, paused, ended — with renewal tracking |
| **Contract Packets** | Metadata model for contract type, status, parties, and dates |
| **Offboarding** | Task-based offboarding checklist tied to assignment lifecycle |
| **Audit Trail** | Immutable `EventLog` — every state change is recorded, attributed, and queryable |
| **Admin Dashboard** | Overview of active runs, pending approvals, and org-wide activity |

---

## Architecture

ContractOS is a **modular monolith** — one deployable unit, cleanly separated internally.

```
/app              → Next.js App Router: pages and API routes
/lib
  /domain         → Core domain types
  /engine         → Workflow state machine, step handlers, file sync
  /db             → Prisma client (single instance)
  /services       → Business logic per domain concept
  /utils          → Pure utilities
/components
  /ui             → shadcn/ui primitives
  /workflow       → Workflow-specific components (builder, stepper, etc.)
  /shared         → Shared cross-domain components
/prisma
  schema.prisma   → Single source of truth for the data model
/workflows        → YAML workflow template definitions (version-controlled)
```

**Stack:**

| Layer | Technology |
|---|---|
| Framework | Next.js 16 + TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | WorkOS (AuthKit) |
| UI | shadcn/ui + Tailwind CSS |
| Workflow canvas | React Flow (`@xyflow/react`) |
| Validation | Zod |

---

## Data Model (Core Entities)

| Entity | Description |
|---|---|
| `Organization` | A company workspace. All data is org-scoped. |
| `User` | Internal user: admin, hiring manager, or reviewer. |
| `Contractor` | A person in the org's talent pool with skills, rate, and history. |
| `TalentPool` | A named collection of contractors within an org. |
| `Requisition` | A request to hire a contractor for a role — the triggering object. |
| `WorkflowTemplate` | A reusable, declarative workflow definition with ordered steps. |
| `WorkflowStep` | A single step in a template: type, dependencies, config. |
| `WorkflowRun` | A live execution of a template tied to a requisition. |
| `StepRun` | Execution state of a step within a run: `pending → active → completed / blocked / skipped`. |
| `Approval` | A human approval request with decision, approver, and timestamp. |
| `ContractPacket` | Contract metadata: type, status, parties, dates (not the document itself). |
| `ComplianceCheck` | A gating checklist item: background check, NDA, classification review, etc. |
| `Assignment` | The active engagement between a contractor and an org, with lifecycle tracking. |
| `Renewal` | A renewal event tied to an assignment. |
| `OffboardingTask` | A task in the offboarding checklist. |
| `EventLog` | Immutable audit record for every meaningful state change in the system. |

---

## Workflow Templates

Templates can be defined in YAML and version-controlled alongside the codebase, or built visually in the UI. Example (`workflows/standard-hire.yaml`):

```yaml
id: standard-hire
name: Standard Contractor Hire
steps:
  - id: intake
    type: form
    label: Requisition Intake

  - id: pool_match
    type: match
    label: Talent Pool Matching
    dependsOn: [intake]

  - id: hiring_approval
    type: approval
    label: Hiring Manager Approval
    dependsOn: [pool_match]

  - id: contract_send
    type: contract
    label: Contract Packet
    dependsOn: [hiring_approval]

  - id: compliance_check
    type: compliance
    label: Compliance Gate
    dependsOn: [contract_send]

  - id: onboarding
    type: checklist
    label: Onboarding
    dependsOn: [compliance_check]

  - id: activate
    type: assignment
    label: Activate Assignment
    dependsOn: [onboarding]
```

YAML templates are synced into the database on startup and can be re-synced from **Settings → Sync** in the dashboard. Templates are immutable once a `WorkflowRun` has started — the version is snapshotted at run creation.

---

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL (or run via Docker)
- A [WorkOS](https://workos.com) account for auth

### 1. Clone and install

```bash
git clone https://github.com/AdityaAA2004/Contract_OS.git
cd Contract_OS
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your database URL and WorkOS credentials:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/contract_os"
WORKOS_API_KEY="sk_..."
WORKOS_CLIENT_ID="client_..."
NEXT_PUBLIC_WORKOS_CLIENT_ID="client_..."
NEXTAUTH_SECRET="your-secret"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Start the database

```bash
docker-compose up -d
```

### 4. Run migrations and seed

```bash
npm run db:migrate
npm run db:seed
```

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed the database with demo data |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:generate` | Regenerate Prisma client after schema changes |

---

## What's Not in MVP

- Contractor-facing discovery or two-sided marketplace
- Payroll, invoicing, or payments
- EOR / COR functionality
- Real e-signature integration
- Deep ERP integrations (SAP, Workday, etc.)
- AI-powered matching
- Public API / webhooks

These are intentional omissions. The MVP proves that a company can own and run a repeatable contractor hiring workflow. Everything else follows once that's validated.

---

## License

Private repository. All rights reserved.
