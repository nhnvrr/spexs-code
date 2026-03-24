# Spexs Workflow Logic Porting Spec

Use this document as the canonical behavior target for the port in this repo.

The objective is behavioral compatibility, not just similar screens.

## What this feature is

The legacy app has three functional areas:

- `workflow`
- `event`
- `comment`

For the MVP in this repo:

- `workflow` and `event` are in scope
- `comment` is explicitly out of scope
- comment-related behavior remains documented only as legacy reference for a later phase

Important behavior:

- Triggering is manual.
- The app does not evaluate live metrics automatically.
- Threshold and variance config are stored as workflow config and used for preview, snapshots, and rendering.

## Legacy source-of-truth files

These are the legacy files whose behavior should be mirrored:

- `packages/shared/src/schemas/workflow.schema.ts`
- `packages/shared/src/schemas/event.schema.ts`
- `packages/shared/src/schemas/comment.schema.ts`
- `packages/shared/src/utils/interpolate.ts`
- `packages/api/src/workflows/workflows.service.ts`
- `packages/api/src/workflows/workflows.router.ts`
- `packages/api/src/events/events.service.ts`
- `packages/api/src/events/events.router.ts`
- `packages/api/src/comments/comments.service.ts`
- `packages/api/src/comments/comments.router.ts`
- `packages/api/src/notifications/notification.service.ts`
- `packages/api/src/notifications/firestore.adapter.ts`
- `packages/api/src/notifications/resend.adapter.ts`
- `packages/api/prisma/schema.prisma`
- `packages/api/src/app.router.ts`
- `packages/web/src/components/workflow-canvas/WorkflowCanvas.tsx`
- `packages/web/src/components/workflow-canvas/utils/serialization.ts`
- `packages/web/src/components/workflow-canvas/nodes/TriggerNode.tsx`
- `packages/web/src/components/workflow-canvas/nodes/MessageNode.tsx`
- `packages/web/src/components/workflow-canvas/nodes/RecipientNode.tsx`
- `packages/web/src/components/TriggerButton.tsx`
- `packages/web/src/components/EventTable.tsx`
- `packages/web/src/components/ResolveModal.tsx`
- `packages/web/src/components/CommentThread.tsx`
- `packages/web/src/hooks/useNotifications.ts`

## Domain model

### Workflow

- `id: string`
- `name: string`
- `active: boolean`
- `triggerType: 'threshold' | 'variance'`
- `metricName?: string`
- `operator?: 'gt' | 'lt' | 'gte' | 'lte' | 'eq' | 'neq'`
- `thresholdValue?: number`
- `baseValue?: number`
- `deviationPercent?: number`
- `outputMessage: string`
- `recipients: Recipient[]`
- `createdAt`
- `updatedAt`

Important compatibility rules:

- `active` defaults to `true`
- for threshold workflows, variance fields are `null`
- for variance workflows, threshold fields are `null`

### Recipient

- `channel: 'in_app' | 'email'`
- `target: string`

Compatibility rule:

- validate `target` only as non-empty
- do not add email-format validation at schema level

### WorkflowEvent

- `id: string`
- `workflowId: string`
- `status: 'open' | 'resolved'`
- `triggeredAt: Date`
- `resolvedAt: Date | null`
- `triggerSnapshot: string`
- `comments: EventComment[]`

### EventComment

- `id: string`
- `eventId: string`
- `author: string`
- `body: string`
- `createdAt: Date`

MVP note:

- this model is deferred
- do not include it in the MVP schema or API surface

## Shared contracts

The schemas must be shared between API and web.

Key rules:

- use Zod
- use a discriminated union by `triggerType`
- `CreateWorkflowSchema` includes `active`, `outputMessage`, and `recipients`
- `TriggerWorkflowSchema` accepts optional `metricValue`
- `ListEventsSchema` defaults to `page = 1`, `pageSize = 20`
- `ResolveEventSchema` in legacy accepts optional `comment` and `author`

MVP note:

- MVP can use a reduced resolve schema without comment fields

## Template variables

Interpolation is plain replacement with:

- regex `/\{\{\s*(\w+)\s*\}\}/g`
- unknown variables remain unchanged
- values use `String(...)`

Threshold variables:

- `metricName`
- `operator`
- `thresholdValue`
- `metricValue`
- `workflowName`
- `eventId`

Variance variables:

- `baseValue`
- `deviationPercent`
- `metricValue`
- `workflowName`
- `eventId`

Compatibility rule:

- preview does not provide `eventId`
- trigger does provide `eventId`

## API shape

The tRPC app router must expose:

```ts
{
  workflow: ...,
  event: ...,
  comment: ...,
}
```

MVP note:

- in this repo MVP, expose only `workflow` and `event`
- `comment` is deferred

The Nest app must expose:

- `/trpc`
- `GET /health`

### workflow.\*

- `list`
  - ordered by `createdAt desc`
  - returns recipient count, not full recipients
- `getById`
  - returns full recipients
  - throws `NOT_FOUND` if missing
- `create`
  - validates with shared schema
  - persists workflow plus recipients
- `update`
  - fully replaces recipients
- `delete`
  - in legacy cascades recipients, events, comments
  - in MVP it only needs to cascade recipients and events
- `toggleActive`
  - flips active
- `trigger`
  - manual action
  - throws `NOT_FOUND` if missing
  - throws `BAD_REQUEST` if inactive
  - throws `CONFLICT` if an open event already exists
  - creates a new open event
  - stores `triggerSnapshot`
  - renders `outputMessage`
  - dispatches notifications in fire-and-forget style
- `preview`
  - returns rendered message
  - does not create an event
  - does not notify

### event.\*

- `list`
  - filters by `workflowId` and `status`
  - orders by `triggeredAt desc`
  - returns `data`, `total`, `page`, `pageSize`
  - in legacy includes workflow name and comments ordered by `createdAt asc`
  - in MVP comments are not included
- `getById`
  - in legacy returns workflow and comments
  - in MVP returns workflow only
- `resolve`
  - marks resolved
  - sets `resolvedAt`
  - in legacy creates a comment only if both `comment` and `author` are present
  - in MVP just resolves the event

### comment.\*

Legacy only, not part of MVP.

## Backend business rules

### Open-event conflict rule

Only one open event may exist per workflow at a time.

### Trigger behavior

- triggering is manual
- if `metricValue` is omitted, backend uses `0`
- no automatic threshold or variance evaluation happens server-side

### Trigger snapshot

Store JSON with trigger variables plus `triggerType`.

### Notification fan-out

- render the final message with `eventId`
- dispatch to all recipients
- use `Promise.allSettled`
- delivery failures must not fail the trigger request

## Persistence model

The port should preserve:

- `Workflow`
- `Recipient`
- `WorkflowEvent`
- `EventComment`

MVP note:

- preserve `Workflow`, `Recipient`, and `WorkflowEvent`
- defer `EventComment`

Cascade rules:

- Workflow -> Recipient
- Workflow -> WorkflowEvent
- WorkflowEvent -> EventComment

MVP note:

- only the first two cascades are required

## Notifications

### Email

- provider: Resend
- `to = recipient.target`
- `subject = "Alert: " + workflow.name`
- body = rendered message
- if `RESEND_API_KEY` is missing, log warning and skip

### In-app

- backend writes a Firestore document into `notifications`
- payload includes `userId`, `workflowId`, `workflowName`, `eventId`, `message`, `read`, `createdAt`
- if `FIREBASE_SERVICE_ACCOUNT_JSON` is missing, log warning and skip

MVP note for this repo:

- Firebase / Firestore is not required
- in-app is reduced to local toast feedback
- a full notification center is not required for MVP
- recipient delivery for `in_app` is not persisted in MVP

## Frontend behavior

### Workflow list

Show:

- workflow name
- active/inactive badge
- trigger type badge
- recipient count
- actions to trigger, toggle active, edit, and delete

### Trigger button

- calls `workflow.trigger`
- sends only `{ workflowId }`
- does not send `metricValue`
- backend therefore uses `metricValue = 0`

### Workflow builder

The editor is a node-based canvas with:

- one `trigger` node
- one `message` node
- one or more `recipient` nodes

Toolbar state:

- `name`
- `active`

Canvas state:

- trigger config
- output message
- recipients

Compatibility rule:

- save must serialize canvas state into the same payload as `CreateWorkflowSchema`

### Event history

Must support:

- workflow filter
- status filter
- pagination
- resolve action for open events

### Comments

Legacy only, not part of MVP.

### In-app notifications UI

The client hook expects:

- `notifications`
- `unreadCount`
- `markRead`
- `markAllRead`
- `ready`

Current legacy limitation:

- current user id is hardcoded as `admin`

MVP note for this repo:

- in-app notification UX is simplified to toast display
- no `useNotifications` hook or Firestore-backed notification center is required for MVP
- the legacy notification center behavior remains reference-only

## Test-backed behavior to preserve

- threshold workflow can be created
- variance workflow can be created
- updating a workflow replaces recipients
- toggling workflow flips active
- triggering creates an open event
- duplicate trigger throws `CONFLICT`
- inactive workflow trigger throws `BAD_REQUEST`
- preview interpolates variables
- deleting workflow cascades
- event listing supports pagination and filters
- resolving an event marks it resolved
- resolving with `author + comment` creates a comment in legacy only
- resolving without both values creates no comment in legacy only
- comment creation on missing event throws `NOT_FOUND` in legacy only

## Porting note for this repo

If this repo differs from the legacy app, prefer the legacy behavior when:

- the difference changes API shape
- the difference changes persistence
- the difference changes trigger or resolve semantics
- the difference changes rendering or notification fan-out

Exception for MVP:

- comments are intentionally excluded from MVP scope
- this is a product-scope reduction, not a behavioral improvement
- it is acceptable because comments do not affect workflow creation, trigger conflict rules, preview rendering, notifications, or event resolution state
- Firestore-backed in-app delivery is also intentionally excluded from MVP scope
- this is acceptable because the MVP keeps email as the real delivery channel and uses toast only as local UX feedback

The branch roadmap in this `docs/` folder is a delivery plan.
This file is the behavior contract.
