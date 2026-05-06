# ContractOS — CLAUDE.md

Operating manual for Claude Code sessions in this repo.
Read this before touching anything. Follow it unless you have a strong reason not to — and if you deviate, document why.

---

## Mission

Build programmable infrastructure for direct contractor hiring, so contractor-heavy companies can eliminate staffing vendor dependency through reusable, auditable workflows.

---

## Startup Thesis

Contractor-heavy companies today rely on three things they shouldn't have to: staffing vendors, manual coordination across fragmented tools, and repeated onboarding of the same contractors. This is expensive, opaque, and un-auditable.

ContractOS is a workflow engine with contractor-specific objects. It gives companies the ability to define, run, and improve their contractor hiring process as a repeatable, configurable system — not a series of one-off emails and spreadsheets.

**This is not a freelancer marketplace. It is operations infrastructure.**

---

## Target Customer (ICP)

- Mid-size to enterprise companies with 20+ active contractors at any time
- Currently running contractor hiring through staffing vendors, manual processes, or both
- Enough internal process maturity to want to own their workflow, not outsource it
- Likely industries: tech, professional services, media, financial services, consulting

The wedge customer has a recurring need for a specific contractor type (e.g., software engineers, compliance specialists, creative producers) and wants to build a private talent pool they control.

---

## MVP Scope

**The MVP must prove one thing: a company can define and execute a repeatable contractor hiring workflow without defaulting to a staffing vendor.**

### Include in MVP

- Organization / workspace model
- User model with roles (admin, hiring manager, reviewer)
- Contractor profile model
- Talent pool (group of contractors per org)
- Requisition model (role request)
- WorkflowTemplate model (declarative step config)
- WorkflowRun + state machine (execution of a template against a requisition)
- Approval steps (human-in-the-loop)
- ContractPacket model (document metadata, not full e-sign in v1)
- ComplianceCheck model (checklist gates, not real legal infra)
- Onboarding checklist / gating
- Assignment lifecycle (active, paused, ended)
- Renewal tracking
- Offboarding task list
- EventLog / audit trail
- Basic admin dashboard

### Not for MVP

- Two-sided marketplace or contractor-facing discovery
- Payroll, invoicing, or payments
- EOR / COR functionality
- Real e-signature integration (metadata model is enough)
- Global compliance coverage (model it, don't implement it)
- Deep ERP integrations (SAP, Workday, etc.)
- AI-powered matching or generation
- Granular RBAC / enterprise permissions
- Multi-tenant billing or subscription management
- Public API / webhooks (design for it, don't ship it yet)

---

## Non-Goals

- Do not become a job board or ATS clone
- Do not build network effects or marketplace dynamics
- Do not pretend compliance is solved — model it honestly, leave room for real rules
- Do not add features that don't support the thesis of direct contractor hiring through programmable workflows
- Do not optimize for hypothetical scale before the core model is validated

---

## Architecture Direction

### Stack

| Layer | Choice | Rationale |
|---|---|---|
| Frontend | Next.js + TypeScript | Full-stack, fast, proven |
| Backend | Next.js API routes (or separate Node/TS service if needed) | Co-located to start, extractable later |
| Database | PostgreSQL | Relational data, strong for workflow state |
| ORM | Prisma | Schema-first, great TS integration |
| Auth | NextAuth.js or Clerk | Proven, not custom |
| UI | shadcn/ui + Tailwind | Clean, composable, not over-styled |
| Infra | Local-first dev, deploy to Railway or Vercel | Speed now, migrate later |

### Architectural Pattern

**Modular monolith first.** No microservices. No event bus (yet). No queues until they're needed. The workflow engine runs in-process in v1.

Directory structure target:

```
/app              → Next.js app router pages and API routes
/lib
  /domain         → Core domain objects and types
  /engine         → Workflow engine: template runner, state machine, step handlers
  /db             → Prisma client, migrations, seed
  /services       → Business logic (one file per domain concept)
  /utils          → Pure utilities, no business logic
/prisma
  schema.prisma   → Single source of truth for data model
/components       → UI components
/types            → Shared TypeScript types
```

---

## Core Domain Entities

These are the canonical names. Use them consistently in schema, code, and product copy.

| Entity | Description |
|---|---|
| `Organization` | A company workspace. All data is org-scoped. |
| `User` | An internal user (admin, hiring manager, reviewer). Not a contractor. |
| `Contractor` | A person in the company's talent pool. Has a profile, skills, history. |
| `TalentPool` | A named collection of Contractors within an Org. |
| `Requisition` | A request to hire a contractor for a role. The triggering object. |
| `WorkflowTemplate` | A reusable, declarative definition of a hiring workflow. Steps, rules, gates. |
| `WorkflowStep` | A single step within a template. Has type, dependencies, config. |
| `WorkflowRun` | A live execution of a WorkflowTemplate, tied to a Requisition. |
| `StepRun` | The execution state of a single WorkflowStep within a WorkflowRun. |
| `Approval` | A human approval request within a WorkflowRun. Has approver, decision, timestamp. |
| `ContractPacket` | Metadata about a contract: type, status, parties, dates. Not the doc itself. |
| `ComplianceCheck` | A gating checklist item: e.g., background check, NDA, classification review. |
| `Assignment` | The active engagement between a Contractor and an Org. Has status, dates, rate. |
| `Renewal` | A tracked renewal event for an Assignment. |
| `OffboardingTask` | A task in the offboarding checklist for an ending Assignment. |
| `EventLog` | An immutable audit record of every meaningful state change in the system. |

---

## Workflow Engine Design

The engine is the heart of the product. Design it as a declarative, step-based state machine.

### WorkflowTemplate Structure (JSON config)

```json
{
  "name": "Standard Contractor Hire",
  "steps": [
    { "id": "intake", "type": "form", "label": "Requisition Intake" },
    { "id": "pool_match", "type": "match", "label": "Talent Pool Matching", "dependsOn": ["intake"] },
    { "id": "hiring_approval", "type": "approval", "label": "Hiring Manager Approval", "dependsOn": ["pool_match"] },
    { "id": "contract_send", "type": "contract", "label": "Contract Packet", "dependsOn": ["hiring_approval"] },
    { "id": "compliance_check", "type": "compliance", "label": "Compliance Gate", "dependsOn": ["contract_send"] },
    { "id": "onboarding", "type": "checklist", "label": "Onboarding", "dependsOn": ["compliance_check"] },
    { "id": "activate", "type": "assignment", "label": "Activate Assignment", "dependsOn": ["onboarding"] }
  ]
}
```

### Step Types (v1)

- `form` — data collection / intake
- `approval` — requires human decision before proceeding
- `match` — selects or presents contractors from pool
- `contract` — triggers a contract packet
- `compliance` — gates on checklist completion
- `checklist` — onboarding or offboarding task list
- `assignment` — creates or updates an Assignment record

### StepRun States

`pending` → `active` → `completed` | `blocked` | `skipped`

### Engine Rules

- Steps only activate when all dependencies are `completed`
- Approval steps block until a decision is recorded
- Compliance gates block until all checks pass
- Every state transition writes to EventLog
- Templates are immutable after a WorkflowRun is started (snapshot the template at run creation)

---

## Coding Standards

- **TypeScript everywhere.** No JavaScript files.
- **Explicit over implicit.** Name things clearly. Avoid abbreviations.
- **No any.** Use `unknown` if the type is genuinely unknown, then narrow.
- **Schema-first.** Prisma schema is the source of truth. Types derive from it.
- **No comments explaining what the code does.** Only add comments for non-obvious WHY.
- **No placeholder/stub code** unless clearly marked `// TODO:` with a specific action.
- **No premature abstraction.** Three similar things can be repeated. Abstract on the fourth.
- **Services are thin.** They coordinate between DB and engine. They don't contain engine logic.
- **Engine logic lives in `/lib/engine`.** Not in routes, not in services, not in components.
- **One Prisma client instance.** Import from `/lib/db/client.ts`.
- **EventLog is non-negotiable.** Every meaningful mutation must write an event.

---

## Expected Workflow for Claude Sessions

Every session should follow this order:

1. **Read CLAUDE.md first.** Understand the operating context before any code.
2. **Explore the repo** — use Glob/Grep/Read before assuming anything about the current state.
3. **Propose a plan** — for any non-trivial task, outline what you'll do before doing it.
4. **Call out risks** — if something is ambiguous, over-scoped, or structurally risky, say so.
5. **Implement** — stay within the scoped task. Do not expand scope mid-task.
6. **Update docs** — if CLAUDE.md or other docs need updating based on decisions made, do it.
7. **Suggest next** — end every session with the top 2-3 next steps, in priority order.

---

## Documentation Rules

- **CLAUDE.md is the primary control document.** Keep it current.
- Update CLAUDE.md any time: the stack changes, a major architectural decision is made, a core entity is added/removed/renamed, or a new convention is established.
- Do not create docs for things that are obvious from reading the code.
- Prefer inline schema comments (in Prisma) over separate docs for data model decisions.
- ADR-style notes (short, decision + rationale) in CLAUDE.md are preferred over separate ADR files until the project is larger.

---

## Decision-Making Under Uncertainty

When requirements are ambiguous, apply these in order:

1. **Does the simplest option preserve the workflow engine thesis?** If yes, do the simple thing.
2. **Does this decision close off important future directions?** If yes, pick the more open option.
3. **Is this a schema decision?** Be conservative. Schema is hard to change. Add only what you'll use.
4. **Is this a UI/UX decision?** Favor functional clarity over visual polish in MVP.
5. **Is this a compliance/legal decision?** Model it honestly. Don't simplify it away. Don't overbuild it.
6. If still uncertain: **ask. Do not guess into large implementations.**

---

## What to Optimize For

- Workflow correctness over feature breadth
- Auditability — every action is traceable
- Schema integrity — the data model should be clean and defensible
- Developer velocity — the codebase should be easy to extend without surprise
- Product coherence — every feature should be explainable in terms of the thesis

## What to Avoid

- Features that belong in an ATS, not a workflow engine
- Hardcoded business logic that should be configurable workflow config
- Magic — no implicit side effects, no hidden state
- Over-engineering the engine before the data model is validated
- UI polish before the core workflow runs end-to-end
- Complexity that requires a PhD to operate
- Anything that requires a staffing vendor to make sense

---

## UI Filler Rule

**Never render a button, link, or interactive element that has no implemented action.**

If a feature isn't built yet:
- Do not add the button as a placeholder
- Do not add `onClick={() => {}}` or `disabled` stubs that imply future functionality
- Either implement it fully, or leave it out entirely

The only exception: buttons explicitly marked as `// TODO:` with a specific ticket/action, and visually disabled with a tooltip explaining why (e.g. "Coming soon"). Even then, prefer omission.

This rule exists because dead UI erodes trust in the product and wastes the user's time investigating non-functional controls.
