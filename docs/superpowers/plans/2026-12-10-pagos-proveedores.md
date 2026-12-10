# Pagos profesionales a proveedores

> **For agentic workers:** use the approved user direction and complete the tasks in order.

**Goal:** Replace one-click supplier payment marking with a two-stage payment workflow that records method, destination, operation reference, optional proof, and paid time.

**Architecture:** Store preparation details on each order item for its advance and balance, retaining the existing paid timestamps for backward compatibility. Add an authenticated UploadThing endpoint for optional image/PDF receipts and extend the sourcing PATCH API with prepare and complete actions. The order detail UI will show pending, prepared, and paid states.

**Tech Stack:** Next.js App Router, Drizzle/Postgres, Zod, UploadThing, React.

**Spec:** The available supplier payment methods are bank transfer, Yape, and cash. Preparing payment records destination details; confirming payment records the actual operation/reference and optional receipt. The app records payments but does not initiate a bank transfer or Yape transaction.

## Global Constraints

- Preserve supplier advance and balance gating already enforced by order rules.
- Keep existing supplier paid timestamps as the source of truth for completed legacy payments.
- Require an operation reference for digital payments; cash may be confirmed without one.
- Treat the receipt as optional and restrict uploads to authenticated admins.

## Review Focus

- Legacy paid rows: continue to appear paid with an explanatory “método no registrado” label.
- Unprepared balance: remains blocked until customer balance is confirmed.
- Double submit: reject preparation after payment is complete and reject duplicate completion.
- Digital payment without reference: reject it in both UI and API.
- Upload unavailable: preparation and payment completion remain usable without a proof attachment.

---

### Task 1: Persist supplier payment preparation and evidence

**Files:**
- Modify `lib/db/schema/orders.ts`
- Create migration `drizzle/0041_supplier_payment_workflow.sql`
- Modify `app/api/uploadthing/core.ts`
- Modify `app/api/admin/orders/[id]/sourcing/route.ts`
- Modify `lib/admin/orders/supplier-payments.ts`
- Modify `components/admin/views/orders/abastecimiento/types.ts`

- [x] Add per-installment preparation time, method, destination, reference, and optional receipt URL while retaining existing paid timestamps.
- [x] Add admin-only image/PDF proof upload, and validate prepare/complete actions with the existing sourcing and balance rules.
- [x] Return payment workflow details from the sourcing GET endpoint.

### Task 2: Build the guided payment module

**Files:**
- Modify `components/admin/views/orders/abastecimiento/SupplierPaymentsCard.tsx`

- [x] Show exact amount and three states: pending, prepared, paid.
- [x] Prepare with method and recipient/account details; complete only after the transfer is actually made, with reference and optional proof.
- [x] Keep advance/balance prerequisites and make the next step explicit.

### Verification

- [x] Run typecheck, focused ESLint, and `git diff --check`; do not run tests unless requested.
- [x] Review migration and the final diff without altering unrelated workspace changes.
