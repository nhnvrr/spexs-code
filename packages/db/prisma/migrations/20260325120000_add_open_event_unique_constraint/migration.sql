-- Partial unique index: at most one OPEN event per workflow at any time.
-- A full unique constraint on (workflowId, status) would block multiple
-- RESOLVED events, breaking history. The WHERE clause scopes the constraint
-- to OPEN rows only.
-- See docs/race-condition-bug.md for full context.
CREATE UNIQUE INDEX "WorkflowEvent_workflowId_open_unique"
    ON "WorkflowEvent" ("workflowId")
    WHERE status = 'OPEN';
