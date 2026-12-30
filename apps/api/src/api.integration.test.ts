import test from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";
import type { AddressInfo } from "node:net";

type Json = any;

test("API integration: auth, trust limits, booking lifecycle, reports, recovery, deletion", async () => {
  const dbName = `test-${process.pid}-${Date.now()}.db`;
  const dbFile = path.resolve(process.cwd(), "prisma", dbName);
  process.env.DATABASE_URL = `file:./${dbName}`;
  process.env.JWT_SECRET = "integration-test-secret";
  process.env.NODE_ENV = "test";
  process.env.CORS_ORIGIN = "*";

  execSync("npx prisma db push --schema prisma/schema.prisma --skip-generate", {
    cwd: process.cwd(),
    env: process.env,
    stdio: "pipe",
  });

  const [{ app }, { prisma }] = await Promise.all([import("./app.js"), import("./prisma.js")]);
  const server = app.listen(0);
  await once(server, "listening");
  const port = (server.address() as AddressInfo).port;
  const base = `http://127.0.0.1:${port}`;

  async function api(pathname: string, opts: { method?: string; token?: string; body?: unknown } = {}) {
    const headers: Record<string, string> = {};
    if (opts.body !== undefined) headers["Content-Type"] = "application/json";
    if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
    const res = await fetch(`${base}${pathname}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    let data: Json = null;
    try { data = await res.json(); } catch {}
    return { status: res.status, data };
  }

  async function register(name: string, deviceId: string, password = "password123") {
    const res = await api("/auth/register", { method: "POST", body: { name, password, termsAccepted: true, deviceId } });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    return res.data as { token: string; user: Json; recoveryCode: string };
  }

  async function createTool(token: string, title: string) {
    const res = await api("/tools", {
      method: "POST",
      token,
      body: { title, description: "Test tool", category: "plumbing", condition: "good", imageUrl: "/uploads/test.jpg" },
    });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    return res.data.tool as { id: string };
  }

  async function book(token: string, toolId: string, handoff?: { handoffMethod?: string; deliveryPlan?: string; handoffNote?: string }) {
    return api("/bookings", {
      method: "POST",
      token,
      body: {
        toolId,
        startDate: "2030-01-10T00:00:00.000Z",
        borrowDays: 2,
        intendedUse: "Fix the sink",
        ...(handoff ?? {}),
        agreementAccepted: true,
      },
    });
  }

  try {
    const health = await api("/health");
    assert.equal(health.status, 200);
    assert.equal(health.data.db, "ok");

    const owner = await register("OwnerOne", "device-owner-1");
    assert.equal(owner.user.trustScore, 60);
    assert.equal(typeof owner.recoveryCode, "string");
    assert.equal(owner.recoveryCode.length, 16);

    const borrower = await register("BorrowerOne", "device-borrower-1");
    const altOwner = await register("AltOwner", "device-owner-1");
    const dup = await api("/auth/register", { method: "POST", body: { name: "ownerone", password: "password123", termsAccepted: true } });
    assert.equal(dup.status, 409);
    assert.equal(dup.data.error.code, "NAME_TAKEN");

    const tool1 = await createTool(owner.token, "Owner Drill");
    const altTool = await createTool(altOwner.token, "Alt Saw");

    const badHandoff = await book(borrower.token, tool1.id, { handoffMethod: "TELEPORT" });
    assert.equal(badHandoff.status, 400);
    assert.equal(badHandoff.data.error.code, "VALIDATION_ERROR");

    const missingDeliveryNote = await book(borrower.token, tool1.id, { handoffMethod: "DELIVERY" });
    assert.equal(missingDeliveryNote.status, 400);
    assert.equal(missingDeliveryNote.data.error.code, "VALIDATION_ERROR");
    assert.ok(missingDeliveryNote.data.error.details.fieldErrors.handoffNote);

    const blankDeliveryNote = await book(borrower.token, tool1.id, { handoffMethod: "DELIVERY", handoffNote: "   " });
    assert.equal(blankDeliveryNote.status, 400);
    assert.equal(blankDeliveryNote.data.error.code, "VALIDATION_ERROR");

    const missingDeliveryPlan = await book(borrower.token, tool1.id, { handoffMethod: "DELIVERY", handoffNote: "Deliver to Brgy hall" });
    assert.equal(missingDeliveryPlan.status, 400);
    assert.equal(missingDeliveryPlan.data.error.code, "VALIDATION_ERROR");
    assert.ok(missingDeliveryPlan.data.error.details.fieldErrors.deliveryPlan);

    const badDeliveryPlan = await book(borrower.token, tool1.id, { handoffMethod: "DELIVERY", deliveryPlan: "TELEPORT", handoffNote: "Deliver to Brgy hall" });
    assert.equal(badDeliveryPlan.status, 400);
    assert.equal(badDeliveryPlan.data.error.code, "VALIDATION_ERROR");

    const firstBooking = await book(borrower.token, tool1.id, { handoffMethod: "MEETUP", handoffNote: "Barangay hall, 5pm" });
    assert.equal(firstBooking.status, 201, JSON.stringify(firstBooking.data));
    const bookingId = firstBooking.data.booking.id as string;
    assert.equal(firstBooking.data.booking.handoffMethod, "MEETUP");
    assert.equal(firstBooking.data.booking.handoffNote, "Barangay hall, 5pm");
    assert.match(firstBooking.data.agreement.snapshot, /HIRAMBAYAN BORROWING AGREEMENT/);
    assert.match(firstBooking.data.agreement.snapshot, /Handoff method: Magkita sa ligtas na public place/);
    assert.match(firstBooking.data.agreement.snapshot, /Handoff note: Barangay hall, 5pm/);

    const secondBooking = await book(borrower.token, altTool.id);
    assert.equal(secondBooking.status, 409);
    assert.equal(secondBooking.data.error.code, "LOW_TRUST_ACTIVE_BOOKING");

    const sameDeviceBooking = await book(owner.token, altTool.id);
    assert.equal(sameDeviceBooking.status, 403);
    assert.equal(sameDeviceBooking.data.error.code, "SAME_DEVICE");

    assert.equal((await api(`/bookings/${bookingId}/status`, { method: "PATCH", token: owner.token, body: { status: "APPROVED" } })).status, 200);
    assert.equal((await api(`/bookings/${bookingId}/status`, { method: "PATCH", token: owner.token, body: { status: "PICKED_UP" } })).status, 200);
    const returned = await api(`/bookings/${bookingId}/return`, { method: "PATCH", token: owner.token, body: {} });
    assert.equal(returned.status, 200, JSON.stringify(returned.data));
    assert.equal(returned.data.booking.status, "RETURNED");
    assert.equal(returned.data.booking.trustDelta, 10);
    assert.equal(returned.data.borrower.trustScore, 70);

    // Borrower can cancel only before handover (PENDING/APPROVED), not after completion.
    const cancelPending = await book(borrower.token, tool1.id);
    assert.equal(cancelPending.status, 201, JSON.stringify(cancelPending.data));
    const cancelPendingId = cancelPending.data.booking.id as string;
    const cancelledPending = await api(`/bookings/${cancelPendingId}/status`, { method: "PATCH", token: borrower.token, body: { status: "CANCELLED" } });
    assert.equal(cancelledPending.status, 200, JSON.stringify(cancelledPending.data));
    assert.equal(cancelledPending.data.booking.status, "CANCELLED");
    const cancelApproved = await book(borrower.token, tool1.id);
    assert.equal(cancelApproved.status, 201, JSON.stringify(cancelApproved.data));
    const cancelApprovedId = cancelApproved.data.booking.id as string;
    assert.equal((await api(`/bookings/${cancelApprovedId}/status`, { method: "PATCH", token: owner.token, body: { status: "APPROVED" } })).status, 200);
    const cancelledApproved = await api(`/bookings/${cancelApprovedId}/status`, { method: "PATCH", token: borrower.token, body: { status: "CANCELLED" } });
    assert.equal(cancelledApproved.status, 200, JSON.stringify(cancelledApproved.data));
    assert.equal(cancelledApproved.data.booking.status, "CANCELLED");
    assert.equal((await api(`/bookings/${bookingId}/status`, { method: "PATCH", token: borrower.token, body: { status: "CANCELLED" } })).status, 403);

    // On-time bonus is capped at once per 7 days even with a different owner.
    const owner2 = await register("OwnerTwo", "device-owner-2");
    const tool2 = await createTool(owner2.token, "Second Drill");
    const thirdBooking = await book(borrower.token, tool2.id);
    assert.equal(thirdBooking.status, 201, JSON.stringify(thirdBooking.data));
    assert.equal(thirdBooking.data.booking.handoffMethod, "MEETUP");
    assert.equal(thirdBooking.data.booking.handoffNote, null);
    const thirdId = thirdBooking.data.booking.id as string;
    assert.equal((await api(`/bookings/${thirdId}/status`, { method: "PATCH", token: owner2.token, body: { status: "APPROVED" } })).status, 200);
    assert.equal((await api(`/bookings/${thirdId}/status`, { method: "PATCH", token: owner2.token, body: { status: "PICKED_UP" } })).status, 200);
    const returned2 = await api(`/bookings/${thirdId}/return`, { method: "PATCH", token: owner2.token, body: {} });
    assert.equal(returned2.status, 200);
    assert.equal(returned2.data.booking.trustDelta, 0);
    assert.equal(returned2.data.borrower.trustScore, 70);

    // Non-courier handoff: either side can confirm handover, then the borrower marks the return as sent.
    const pickupBooking = await book(borrower.token, tool1.id, { handoffMethod: "PICKUP", handoffNote: "Pick up at the gate" });
    assert.equal(pickupBooking.status, 201, JSON.stringify(pickupBooking.data));
    const pickupId = pickupBooking.data.booking.id as string;
    assert.equal((await api(`/bookings/${pickupId}/status`, { method: "PATCH", token: owner.token, body: { status: "APPROVED" } })).status, 200);
    const pickupByBorrower = await api(`/bookings/${pickupId}/status`, { method: "PATCH", token: borrower.token, body: { status: "PICKED_UP" } });
    assert.equal(pickupByBorrower.status, 200, JSON.stringify(pickupByBorrower.data));
    assert.equal(pickupByBorrower.data.booking.status, "PICKED_UP");
    assert.equal((await api(`/bookings/${pickupId}/status`, { method: "PATCH", token: owner.token, body: { status: "RETURNING" } })).status, 403);
    const returningPickup = await api(`/bookings/${pickupId}/status`, { method: "PATCH", token: borrower.token, body: { status: "RETURNING" } });
    assert.equal(returningPickup.status, 200, JSON.stringify(returningPickup.data));
    assert.equal(returningPickup.data.booking.status, "RETURNING");
    const pickupReturned = await api(`/bookings/${pickupId}/return`, { method: "PATCH", token: owner.token, body: {} });
    assert.equal(pickupReturned.status, 200, JSON.stringify(pickupReturned.data));
    assert.equal(pickupReturned.data.booking.status, "RETURNED");

    const deliveryNote = "Deliver to 123 Mabini St, 3pm";
    const deliveryBooking = await book(borrower.token, tool2.id, { handoffMethod: "DELIVERY", deliveryPlan: "OWNER_DELIVERY", handoffNote: deliveryNote });
    assert.equal(deliveryBooking.status, 201, JSON.stringify(deliveryBooking.data));
    assert.equal(deliveryBooking.data.booking.handoffMethod, "DELIVERY");
    assert.equal(deliveryBooking.data.booking.deliveryPlan, "OWNER_DELIVERY");
    assert.equal(deliveryBooking.data.booking.handoffNote, deliveryNote);
    assert.match(deliveryBooking.data.agreement.snapshot, /Handoff method: Delivery/);
    assert.match(deliveryBooking.data.agreement.snapshot, /Delivery plan: Owner ang mag-aayos ng delivery; magkasundo sa fee/);
    assert.match(deliveryBooking.data.agreement.snapshot, new RegExp(`Handoff note: ${deliveryNote}`));

    // Booking-scoped messages let both parties coordinate delivery details.
    const deliveryId = deliveryBooking.data.booking.id as string;
    const emptyThread = await api(`/bookings/${deliveryId}/messages`, { token: borrower.token });
    assert.equal(emptyThread.status, 200, JSON.stringify(emptyThread.data));
    assert.equal(emptyThread.data.other.name, "OwnerTwo");
    assert.equal(emptyThread.data.messages.length, 0);
    const question = await api(`/bookings/${deliveryId}/messages`, {
      method: "POST",
      token: borrower.token,
      body: { body: "Please share the pickup address and who the courier should ask for." },
    });
    assert.equal(question.status, 201, JSON.stringify(question.data));
    const ownerInbox = await api("/bookings/messages/threads", { token: owner2.token });
    assert.equal(ownerInbox.status, 200, JSON.stringify(ownerInbox.data));
    assert.equal(ownerInbox.data.unreadTotal, 1);
    const ownerDeliveryThread = ownerInbox.data.threads.find((t: Json) => t.bookingId === deliveryId);
    assert.equal(ownerDeliveryThread.role, "owner");
    assert.equal(ownerDeliveryThread.other.name, "BorrowerOne");
    assert.equal(ownerDeliveryThread.unreadCount, 1);
    assert.match(ownerDeliveryThread.lastMessage.body, /pickup address/);
    const borrowerInbox = await api("/bookings/messages/threads", { token: borrower.token });
    assert.equal(borrowerInbox.status, 200);
    assert.equal(borrowerInbox.data.unreadTotal, 0);
    const ownerThread = await api(`/bookings/${deliveryId}/messages`, { token: owner2.token });
    assert.equal(ownerThread.status, 200);
    assert.equal(ownerThread.data.other.name, "BorrowerOne");
    assert.ok(ownerThread.data.messages.some((m: Json) => m.body.includes("pickup address")));
    const ownerInboxRead = await api("/bookings/messages/threads", { token: owner2.token });
    assert.equal(ownerInboxRead.data.unreadTotal, 0);
    const reply = await api(`/bookings/${deliveryId}/messages`, {
      method: "POST",
      token: owner2.token,
      body: { body: "Pickup at 12 Mabini St; ask for OwnerTwo." },
    });
    assert.equal(reply.status, 201, JSON.stringify(reply.data));
    const borrowerUnread = await api("/bookings/messages/threads", { token: borrower.token });
    assert.equal(borrowerUnread.data.unreadTotal, 1);
    const borrowerDeliveryThread = borrowerUnread.data.threads.find((t: Json) => t.bookingId === deliveryId);
    assert.equal(borrowerDeliveryThread.role, "borrower");
    assert.equal(borrowerDeliveryThread.other.name, "OwnerTwo");
    assert.equal(borrowerDeliveryThread.unreadCount, 1);
    assert.equal(borrowerDeliveryThread.lastMessage.mine, false);
    assert.match(borrowerDeliveryThread.lastMessage.body, /Mabini/);
    assert.equal((await api("/bookings/messages/threads")).status, 401);
    assert.equal((await api(`/bookings/${deliveryId}/messages`, { token: owner.token })).status, 403);
    assert.equal((await api(`/bookings/${deliveryId}/messages`, { method: "POST", token: owner.token, body: { body: "hi" } })).status, 403);
    assert.equal((await api(`/bookings/${deliveryId}/messages`, { method: "POST", token: borrower.token, body: { body: "   " } })).status, 400);

    // Courier delivery lifecycle: owner marks transit, borrower confirms receipt, borrower sends return, owner confirms return.
    const pendingReport = await api("/reports", {
      method: "POST",
      token: borrower.token,
      body: { bookingId: deliveryId, reason: "OTHER", details: "Pending report check", evidenceUrl: "/uploads/test.jpg" },
    });
    assert.equal(pendingReport.status, 400);
    assert.equal(pendingReport.data.error.code, "INVALID_STATUS");
    assert.equal((await api(`/bookings/${deliveryId}/status`, { method: "PATCH", token: owner2.token, body: { status: "APPROVED" } })).status, 200);
    assert.equal((await api(`/bookings/${deliveryId}/status`, { method: "PATCH", token: borrower.token, body: { status: "PICKED_UP" } })).status, 403);
    assert.equal((await api(`/bookings/${deliveryId}/status`, { method: "PATCH", token: owner2.token, body: { status: "PICKED_UP" } })).status, 403);
    assert.equal((await api(`/bookings/${deliveryId}/status`, { method: "PATCH", token: borrower.token, body: { status: "IN_TRANSIT" } })).status, 403);
    const ownerTransit = await api(`/bookings/${deliveryId}/status`, { method: "PATCH", token: owner2.token, body: { status: "IN_TRANSIT" } });
    assert.equal(ownerTransit.status, 200, JSON.stringify(ownerTransit.data));
    assert.equal(ownerTransit.data.booking.status, "IN_TRANSIT");
    assert.equal((await api(`/bookings/${deliveryId}/status`, { method: "PATCH", token: borrower.token, body: { status: "CANCELLED" } })).status, 403);

    const toolsDuringTransit = await api("/tools");
    const transitTool = toolsDuringTransit.data.tools.find((t: Json) => t.id === tool2.id);
    assert.equal(transitTool.availability, "BORROWED");
    assert.equal(transitTool.activeBooking.status, "IN_TRANSIT");

    const receipt = await api(`/bookings/${deliveryId}/status`, { method: "PATCH", token: borrower.token, body: { status: "PICKED_UP" } });
    assert.equal(receipt.status, 200, JSON.stringify(receipt.data));
    assert.equal(receipt.data.booking.status, "PICKED_UP");
    const returningDelivery = await api(`/bookings/${deliveryId}/status`, { method: "PATCH", token: borrower.token, body: { status: "RETURNING" } });
    assert.equal(returningDelivery.status, 200, JSON.stringify(returningDelivery.data));
    assert.equal(returningDelivery.data.booking.status, "RETURNING");
    const returnedDelivery = await api(`/bookings/${deliveryId}/return`, { method: "PATCH", token: owner2.token, body: {} });
    assert.equal(returnedDelivery.status, 200, JSON.stringify(returnedDelivery.data));
    assert.equal(returnedDelivery.data.booking.status, "RETURNED");

    // Reporting remains available after RETURNED so damaged items can still be reported.
    const reportAfterReturn = await api("/reports", {
      method: "POST",
      token: borrower.token,
      body: { bookingId: deliveryId, reason: "MISSING_PART", details: "Returned without the chuck key", evidenceUrl: "/uploads/test.jpg" },
    });
    assert.equal(reportAfterReturn.status, 201, JSON.stringify(reportAfterReturn.data));
    assert.equal(reportAfterReturn.data.report.reason, "MISSING_PART");
    assert.equal(reportAfterReturn.data.report.evidenceUrl, "/uploads/test.jpg");
    const toolsAfterReturn = await api("/tools");
    const returnedTool = toolsAfterReturn.data.tools.find((t: Json) => t.id === tool2.id);
    assert.equal(returnedTool.availability, "AVAILABLE");

    // Reports require an evidence image, and OTHER requires a specification.
    const noEvidence = await api("/reports", { method: "POST", token: borrower.token, body: { bookingId, reason: "OTHER", details: "No photo" } });
    assert.equal(noEvidence.status, 400);
    assert.equal(noEvidence.data.error.code, "VALIDATION_ERROR");
    assert.ok(noEvidence.data.error.details.fieldErrors.evidenceUrl);

    const otherNoDetails = await api("/reports", {
      method: "POST",
      token: borrower.token,
      body: { bookingId, reason: "OTHER", evidenceUrl: "/uploads/test.jpg" },
    });
    assert.equal(otherNoDetails.status, 400);
    assert.equal(otherNoDetails.data.error.code, "VALIDATION_ERROR");
    assert.ok(otherNoDetails.data.error.details.fieldErrors.details);

    // Report -> admin resolve -> trust penalty + audit event.
    const reportRes = await api("/reports", {
      method: "POST",
      token: borrower.token,
      body: { bookingId, reason: "OTHER", details: "Integration report", evidenceUrl: "/uploads/test.jpg" },
    });
    assert.equal(reportRes.status, 201, JSON.stringify(reportRes.data));
    const admin = await register("AdminOne", "device-admin-1");
    await prisma.user.update({ where: { id: admin.user.id }, data: { role: "ADMIN" } });
    const reportId = reportRes.data.report.id as string;
    const resolved = await api(`/reports/${reportId}/status`, { method: "PATCH", token: admin.token, body: { status: "RESOLVED", adminNote: "verified" } });
    assert.equal(resolved.status, 200, JSON.stringify(resolved.data));
    assert.equal(resolved.data.trustPenalty, 10);
    const reportList = await api("/reports", { token: admin.token });
    assert.equal(reportList.status, 200);
    const listed = reportList.data.reports.find((r: Json) => r.id === reportId);
    assert.ok(listed.events.length >= 1);
    assert.equal(listed.events[0].toStatus, "RESOLVED");
    assert.equal(listed.events[0].note, "verified");
    assert.equal(listed.evidenceUrl, "/uploads/test.jpg");
    assert.equal(listed.booking.status, "RETURNED");
    assert.equal(listed.booking.tool.title, "Owner Drill");
    assert.equal(listed.target.name, "OwnerOne");
    const ownerAfterPenalty = await api("/auth/me", { token: owner.token });
    assert.equal(ownerAfterPenalty.data.user.trustScore, 50);

    // Only admins can delete reports, and deletion removes it from the admin list.
    assert.equal((await api(`/reports/${reportId}`, { method: "DELETE", token: borrower.token })).status, 403);
    const deletedReport = await api(`/reports/${reportId}`, { method: "DELETE", token: admin.token });
    assert.equal(deletedReport.status, 200, JSON.stringify(deletedReport.data));
    assert.equal((await api(`/reports/${reportId}`, { method: "DELETE", token: admin.token })).status, 404);
    const reportListAfterDelete = await api("/reports", { token: admin.token });
    assert.ok(!reportListAfterDelete.data.reports.some((r: Json) => r.id === reportId));

    // Password recovery rotates recovery code and revokes old sessions.
    const recovered = await api("/auth/recover", { method: "POST", body: { name: "ownerone", recoveryCode: owner.recoveryCode, newPassword: "newpassword123" } });
    assert.equal(recovered.status, 200, JSON.stringify(recovered.data));
    assert.equal(recovered.data.recoveryCode.length, 16);
    assert.notEqual(recovered.data.recoveryCode, owner.recoveryCode);
    const revoked = await api("/auth/me", { token: owner.token });
    assert.equal(revoked.status, 401);
    assert.equal(revoked.data.error.code, "TOKEN_REVOKED");
    assert.equal((await api("/auth/login", { method: "POST", body: { name: "ownerone", password: "password123" } })).status, 401);
    assert.equal((await api("/auth/login", { method: "POST", body: { name: "ownerone", password: "newpassword123" } })).status, 200);

    // Account deletion tombstones the account and invalidates its token.
    const deleter = await register("DeleteMe", "device-del-1");
    const deleted = await api("/auth/me", { method: "DELETE", token: deleter.token, body: { password: "password123" } });
    assert.equal(deleted.status, 200);
    const afterDelete = await api("/auth/me", { token: deleter.token });
    assert.equal(afterDelete.status, 401);
    assert.equal(afterDelete.data.error.code, "ACCOUNT_DISABLED");
    assert.equal((await api("/auth/login", { method: "POST", body: { name: "DeleteMe", password: "password123" } })).status, 401);

    // Admin user lookup pagination/search still works.
    const adminUsers = await api("/admin/users?q=owner&limit=10", { token: admin.token });
    assert.equal(adminUsers.status, 200);
    assert.ok(adminUsers.data.total >= 2);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.$disconnect();
    for (const suffix of ["", "-journal", "-wal", "-shm"]) {
      try { fs.rmSync(`${dbFile}${suffix}`, { force: true }); } catch {}
    }
  }
});
