# How a feature gets built

Five roles, defined in `.claude/agents/`, take each feature through five gates. Whoever builds a
feature never tests or approves it.

| Gate | Role | Passes when |
| --- | --- | --- |
| 1. Brief | `clinical-lead` | Every requirement can be tested, and test data exists or is described |
| 2. Design | `ux-designer` | Every state and screen size is covered, and it does not resemble OHIF |
| 3. Build | `viewer-engineer` | Build, flows and the no-OHIF check pass, with a test for each requirement |
| 4. Test | `qa-tester`, with `ux-designer` checking the screen | No open safety or blocker defect, checked on public de-identified and synthetic studies |
| 5. Approve | `safety-approver`, then `clinical-lead` | The diff is safe, and the feature does what the brief asked |

A failed gate sends the work back to the role that owns the problem: a wrong value to the engineer, a
confusing control to the designer, an unclear requirement to the clinical lead. After three returns at
the same gate, stop and ask the owner.

The feature's file, `docs/features/<slug>.md`, carries the brief, the design, the test report and the
decision, so each role starts from the record and not from the previous role's summary.

Small fixes that change no behaviour a reader sees can skip gates 1 and 2. They never skip 4 and 5, and
the approver confirms that the fix is small. If it is not, it returns to gate 1.

Gates 4 and 5 each run in a fresh agent that did no earlier work on the feature, except for the
clinical lead's acceptance. An approval names one commit. Any later change, except to the
records in the feature file, repeats gates 4 and 5.

Nobody, including the owner, may waive an open safety defect.

## Merging

Until the owner records a different choice here, a pull request waits for the owner to merge it. It
needs both gate 5 decisions first.

## What the owner decides

- The order of the gap list, and any change to the main reading layout.
- Anything that costs money, creates an account, or sends data to a service outside the project.
- Anything irreversible, and any public statement about the product.
- Whether finished features may merge on the approver's decision alone.
- Whether to release a feature with an open **Needs a radiologist** item.

## What these roles cannot do

They are AI roles. A practising radiologist still has to try the viewer, and diagnostic use still
needs regulatory clearance. Requirements that need clinical judgement are listed in the feature file
under **Needs a radiologist**.
