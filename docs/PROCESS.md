# How a feature gets built

Five roles, defined in `.claude/agents/`, take each feature through five gates. Whoever builds a
feature never tests or approves it.

| Gate | Role | Passes when |
| --- | --- | --- |
| 1. Brief | `clinical-lead` | Every requirement can be tested, and test data exists or is described |
| 2. Design | `ux-designer` | Every state and screen size is covered, and it does not resemble OHIF |
| 3. Build | `viewer-engineer` | Build, flows and the no-OHIF check pass, with a test for each requirement |
| 4. Test | `qa-tester` | No open safety or blocker defect, checked on real and synthetic studies |
| 5. Approve | `safety-approver`, then `clinical-lead` | The diff is safe, and the feature does what the brief asked |

A failed gate sends the work back to the role that owns the problem: a wrong value to the engineer, a
confusing control to the designer, an unclear requirement to the clinical lead. After three returns at
the same gate, stop and ask the owner.

The feature's file, `docs/features/<slug>.md`, carries the brief, the design, the test report and the
decision, so each role starts from the record and not from the previous role's summary.

Small fixes that change no behaviour a reader sees can skip gates 1 and 2. They never skip 4 and 5.

## What the owner decides

- The order of the gap list, and any change to the main reading layout.
- Anything that costs money, creates an account, or sends data to a service outside the project.
- Anything irreversible, and any public statement about the product.
- Whether finished features merge on the approver's decision or wait for the owner.

## What these roles cannot do

They are AI roles. A practising radiologist still has to try the viewer, and diagnostic use still
needs regulatory clearance. Requirements that need clinical judgement are listed in the feature file
under **Needs a radiologist**.
