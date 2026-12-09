"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// features/keystone/access.ts
function isSignedIn({ session }) {
  return Boolean(session?.itemId) && session?.data?.isActive !== false;
}
function customerFilter(read, path2) {
  const names = Array.isArray(read) ? read : [read];
  return ({ session }) => {
    if (names.some((name) => has(session, name))) return true;
    const customerId2 = customerIdOf(session);
    if (!customerId2 || !isSignedIn({ session })) return false;
    return path2(customerId2);
  };
}
function staffOrCustomer(read, path2) {
  const names = Array.isArray(read) ? read : [read];
  return {
    operation: {
      query: ({ session }) => names.some((name) => has(session, name)) || Boolean(customerIdOf(session)),
      create: sys,
      update: sys,
      delete: sys
    },
    filter: { query: customerFilter(names, path2) }
  };
}
var permissionNames, has, permissions, anyOf, sys, isStaff, customerIdOf, rules, legacy;
var init_access = __esm({
  "features/keystone/access.ts"() {
    "use strict";
    permissionNames = [
      "canAccessDashboard",
      "canManageSettings",
      "canManageUsers",
      "canManageOnboarding",
      "canManageCatalog",
      "canManageInventory",
      "canManageLeads",
      "canSeeAllLeads",
      "canManageQuotes",
      "canApproveDiscounts",
      "canManageOrders",
      "canManageVisits",
      "canDoFieldWork",
      "canManageSystems",
      "canManageTickets",
      "canManagePlans",
      "canReadPayments",
      "canManagePayments",
      "canIssueRefunds",
      "canManageIncentives",
      "canManageCommissions",
      "canReadReports"
    ];
    has = (session, permission) => Boolean(session?.itemId) && session?.data?.isActive !== false && session?.data?.role?.[permission] === true;
    permissions = Object.fromEntries(
      permissionNames.map((name) => [name, ({ session }) => has(session, name)])
    );
    anyOf = (...names) => ({ session }) => names.some((name) => has(session, name));
    sys = () => false;
    isStaff = permissions.canAccessDashboard;
    customerIdOf = (session) => session?.data?.customer?.id ?? null;
    rules = {
      canReadPeople: ({ session }) => {
        if (!session) return false;
        if (has(session, "canManageUsers") || has(session, "canAccessDashboard")) return true;
        return { id: { equals: session.itemId } };
      },
      canUpdatePeople: ({ session }) => {
        if (!session) return false;
        if (has(session, "canManageUsers")) return true;
        return { id: { equals: session.itemId } };
      }
    };
    legacy = {
      canManagePeople: permissions.canManageUsers,
      canManageRoles: permissions.canManageUsers
    };
  }
});

// features/webhooks/subscriptions.ts
var subscriptions_exports = {};
__export(subscriptions_exports, {
  WEBHOOK_EVENTS: () => WEBHOOK_EVENTS,
  normalizeWebhookEvents: () => normalizeWebhookEvents,
  normalizeWebhookUrl: () => normalizeWebhookUrl
});
function normalizeWebhookUrl(value) {
  let url;
  try {
    url = new URL(String(value || "").trim());
  } catch {
    throw new Error("Webhook URL must be an absolute URL");
  }
  const localDevelopment = process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  if (url.protocol !== "https:" && !(localDevelopment && url.protocol === "http:")) throw new Error("Webhook URL must use HTTPS");
  if (url.username || url.password || url.hash) throw new Error("Webhook URL cannot contain credentials or a fragment");
  return url.toString();
}
function normalizeWebhookEvents(value) {
  if (!Array.isArray(value) || value.length === 0) throw new Error("At least one webhook event is required");
  const events = value.map((event) => String(event || "").trim()).filter(Boolean);
  if (events.length !== value.length) throw new Error("Webhook event names cannot be empty");
  const known = /* @__PURE__ */ new Set([...WEBHOOK_EVENTS, "*"]);
  const unknown = events.filter((e) => !known.has(e));
  if (unknown.length) throw new Error(`Unknown webhook event: ${unknown[0]}`);
  return [...new Set(events)].sort();
}
var WEBHOOK_EVENTS;
var init_subscriptions = __esm({
  "features/webhooks/subscriptions.ts"() {
    "use strict";
    WEBHOOK_EVENTS = [
      "lead.created",
      "quote.sent",
      "quote.accepted",
      "order.confirmed",
      "order.cancelled",
      "payment.verified",
      "payment.captured",
      "payment.refunded",
      "visit.scheduled",
      "visit.completed",
      "system.commissioned",
      "ticket.opened",
      "ticket.resolved",
      "installment.paid",
      "plan.completed"
    ];
  }
});

// features/keystone/lib/errors.ts
var DomainError, isDomainError, Codes;
var init_errors = __esm({
  "features/keystone/lib/errors.ts"() {
    "use strict";
    DomainError = class extends Error {
      constructor(code, message, details = {}) {
        super(message);
        this.name = "DomainError";
        this.code = code;
        this.details = details;
      }
    };
    isDomainError = (error) => error instanceof DomainError;
    Codes = {
      NOT_AUTHORIZED: "NOT_AUTHORIZED",
      NOT_FOUND: "NOT_FOUND",
      INVALID_INPUT: "INVALID_INPUT",
      INVALID_TRANSITION: "INVALID_TRANSITION",
      STALE_STATE: "STALE_STATE",
      GUARD_FAILED: "GUARD_FAILED",
      IDEMPOTENCY_KEY_REQUIRED: "IDEMPOTENCY_KEY_REQUIRED",
      IDEMPOTENCY_KEY_REUSED: "IDEMPOTENCY_KEY_REUSED",
      APPROVAL_REQUIRED: "APPROVAL_REQUIRED",
      CAPACITY_FULL: "CAPACITY_FULL",
      OUT_OF_STOCK: "OUT_OF_STOCK",
      OUT_OF_AREA: "OUT_OF_AREA",
      EXPIRED: "EXPIRED",
      DUPLICATE_REFERENCE: "DUPLICATE_REFERENCE",
      OVER_REFUND: "OVER_REFUND",
      PROVIDER_UNAVAILABLE: "PROVIDER_UNAVAILABLE",
      PROVIDER_ERROR: "PROVIDER_ERROR"
    };
  }
});

// features/keystone/services/stock.ts
var stock_exports = {};
__export(stock_exports, {
  adjust: () => adjust,
  availableQuantity: () => availableQuantity,
  consume: () => consume,
  lockLevel: () => lockLevel,
  pickReserved: () => pickReserved,
  pickUnreserved: () => pickUnreserved,
  receive: () => receive,
  release: () => release,
  releaseReservations: () => releaseReservations,
  reserve: () => reserve,
  reserveLines: () => reserveLines,
  returnToStock: () => returnToStock,
  sourceLocations: () => sourceLocations,
  stockUnits: () => stockUnits,
  transfer: () => transfer
});
async function lockLevel(tx2, productId, locationId) {
  await tx2.stockLevel.upsert({ where: { productId_locationId: { productId, locationId } }, create: { productId, locationId }, update: {} });
  const rows = await tx2.$queryRaw`SELECT id, "onHand", reserved FROM "StockLevel" WHERE product = ${productId} AND location = ${locationId} FOR UPDATE`;
  return rows[0];
}
async function move(tx2, type, productId, locationId, quantity, change, ref) {
  if (!Number.isSafeInteger(quantity) || quantity === 0) throw new DomainError(Codes.INVALID_INPUT, "Quantity must be a whole number other than zero.");
  const level = await lockLevel(tx2, productId, locationId);
  const onHand = level.onHand + (change.onHand ?? 0);
  const reserved = level.reserved + (change.reserved ?? 0);
  if (onHand < 0 || reserved < 0 || reserved > onHand) {
    const product = await tx2.product.findUnique({ where: { id: productId }, select: { name: true } });
    throw new DomainError(Codes.OUT_OF_STOCK, `Not enough ${product?.name ?? "stock"} at this location (on hand ${level.onHand}, reserved ${level.reserved}).`, { field: productId });
  }
  await tx2.stockLevel.update({ where: { id: level.id }, data: { onHand, reserved } });
  await tx2.stockMovement.create({
    data: { type, quantity, productId, locationId, userId: ref.userId ?? null, refType: ref.refType, refId: ref.refId, reason: ref.reason ?? "", unitCostAmount: ref.unitCostAmount ?? 0 }
  });
  return { onHand, reserved };
}
async function transfer(tx2, productId, fromId, toId, quantity, ref) {
  if (fromId === toId) throw new DomainError(Codes.INVALID_INPUT, "Pick two different locations.");
  const [a, b] = fromId < toId ? [fromId, toId] : [toId, fromId];
  await lockLevel(tx2, productId, a);
  await lockLevel(tx2, productId, b);
  await move(tx2, "transfer_out", productId, fromId, quantity, { onHand: -quantity }, ref);
  await move(tx2, "transfer_in", productId, toId, quantity, { onHand: quantity }, ref);
}
async function stockUnits(tx2, productId, quantity) {
  const product = await tx2.product.findUnique({ where: { id: productId }, select: { id: true, type: true, kitComponents: { select: { quantity: true, componentId: true } } } });
  if (!product || product.type === "service") return [];
  if (product.kitComponents.length) return product.kitComponents.filter((c) => c.componentId).map((c) => ({ productId: c.componentId, quantity: c.quantity * quantity }));
  return [{ productId, quantity }];
}
async function sourceLocations(tx2, branchId) {
  const locations = await tx2.stockLocation.findMany({ where: { isActive: true, type: { in: ["warehouse", "branch"] } }, select: { id: true, branchId: true, type: true, name: true } });
  return locations.sort((x, y) => Number(y.branchId === branchId) - Number(x.branchId === branchId) || Number(y.type === "warehouse") - Number(x.type === "warehouse") || x.name.localeCompare(y.name));
}
async function reserveLines(tx2, lines, branchId, ref) {
  const needs = /* @__PURE__ */ new Map();
  for (const line of lines) for (const unit of await stockUnits(tx2, line.productId, line.quantity)) needs.set(unit.productId, (needs.get(unit.productId) ?? 0) + unit.quantity);
  const locations = await sourceLocations(tx2, branchId);
  const out = [];
  for (const [productId, quantity] of [...needs.entries()].sort(([x], [y]) => x < y ? -1 : 1)) {
    let done = false;
    for (const location of locations) {
      const level = await lockLevel(tx2, productId, location.id);
      if (level.onHand - level.reserved >= quantity) {
        await reserve(tx2, productId, location.id, quantity, ref);
        out.push({ productId, locationId: location.id, quantity });
        done = true;
        break;
      }
    }
    if (!done) {
      const product = await tx2.product.findUnique({ where: { id: productId }, select: { name: true } });
      throw new DomainError(Codes.OUT_OF_STOCK, `${product?.name ?? "An item"} is out of stock.`, { field: productId });
    }
  }
  return out;
}
async function releaseReservations(tx2, reservations, ref) {
  for (const r of reservations) await release(tx2, r.productId, r.locationId, r.quantity, ref);
}
async function availableQuantity(tx2, productId) {
  const levels = await tx2.stockLevel.findMany({ where: { productId, location: { isActive: true, type: { in: ["warehouse", "branch"] } } }, select: { onHand: true, reserved: true } });
  return levels.reduce((sum, l) => sum + Math.max(0, l.onHand - l.reserved), 0);
}
var receive, reserve, release, pickReserved, pickUnreserved, consume, returnToStock, adjust;
var init_stock = __esm({
  "features/keystone/services/stock.ts"() {
    "use strict";
    init_errors();
    receive = (tx2, p, l, q, ref) => move(tx2, "receipt", p, l, q, { onHand: q }, ref);
    reserve = (tx2, p, l, q, ref) => move(tx2, "reserve", p, l, q, { reserved: q }, ref);
    release = (tx2, p, l, q, ref) => move(tx2, "release", p, l, q, { reserved: -q }, ref);
    pickReserved = (tx2, p, l, q, ref) => move(tx2, "pick", p, l, q, { onHand: -q, reserved: -q }, ref);
    pickUnreserved = (tx2, p, l, q, ref) => move(tx2, "pick", p, l, q, { onHand: -q }, ref);
    consume = (tx2, p, l, q, ref) => move(tx2, "consume", p, l, q, { onHand: -q }, ref);
    returnToStock = (tx2, p, l, q, ref) => move(tx2, "return", p, l, q, { onHand: q }, ref);
    adjust = (tx2, p, l, delta, ref) => move(tx2, "adjust", p, l, delta, { onHand: delta }, ref);
  }
});

// features/keystone/lib/time.ts
var time_exports = {};
__export(time_exports, {
  DAY: () => DAY,
  SUBSCRIPTION_GRACE_DAYS: () => SUBSCRIPTION_GRACE_DAYS,
  addDays: () => addDays,
  addMonths: () => addMonths,
  addWorkingDays: () => addWorkingDays,
  dateOnly: () => dateOnly,
  daysLate: () => daysLate,
  installmentEffectiveStatus: () => installmentEffectiveStatus,
  isoDate: () => isoDate,
  leadIsLate: () => leadIsLate,
  localDay: () => localDay,
  planEffectiveStatus: () => planEffectiveStatus,
  plusDays: () => plusDays,
  quoteEffectiveStatus: () => quoteEffectiveStatus,
  quoteIsOpen: () => quoteIsOpen,
  sessionEffectiveStatus: () => sessionEffectiveStatus,
  slotWindow: () => slotWindow,
  startOfDayUtc: () => startOfDayUtc,
  subscriptionEffectiveStatus: () => subscriptionEffectiveStatus,
  subscriptionGivesBenefits: () => subscriptionGivesBenefits,
  ticketEffectiveStatus: () => ticketEffectiveStatus,
  ticketPastTarget: () => ticketPastTarget,
  zonedTime: () => zonedTime
});
function addWorkingDays(at, days) {
  const d = new Date(at);
  let left = days;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) left -= 1;
  }
  return d;
}
function quoteEffectiveStatus(q, now) {
  if (["sent", "viewed"].includes(q.status) && q.validUntil && new Date(q.validUntil).getTime() < now.getTime()) return "expired";
  return q.status;
}
function installmentEffectiveStatus(i, now, graceDays) {
  if (["paid", "waived", "cancelled"].includes(i.status)) return i.status;
  if (!i.dueDate) return i.paidAmount > 0 ? "partially_paid" : "scheduled";
  const due = new Date(i.dueDate).getTime();
  if (now.getTime() < due) return i.paidAmount > 0 ? "partially_paid" : "scheduled";
  if (now.getTime() >= due + (graceDays + 1) * DAY) return "overdue";
  return i.paidAmount > 0 ? "partially_paid" : "due";
}
function daysLate(dueDate, now) {
  if (!dueDate) return 0;
  return Math.max(0, Math.floor((now.getTime() - new Date(dueDate).getTime()) / DAY));
}
function planEffectiveStatus(plan, installments, now, graceDays, defaultAfterDays) {
  if (!["active", "in_arrears"].includes(plan.status)) return plan.status;
  const overdue = installments.filter((i) => installmentEffectiveStatus(i, now, graceDays) === "overdue");
  if (!overdue.length) return "active";
  const worst = Math.max(...overdue.map((i) => daysLate(i.dueDate, now)));
  return worst >= defaultAfterDays ? "defaulted" : "in_arrears";
}
function subscriptionEffectiveStatus(s, now) {
  if (!["active", "renewal_due"].includes(s.status) || !s.currentPeriodEnd) return s.status;
  const end = new Date(s.currentPeriodEnd).getTime();
  if (now.getTime() < end - 30 * DAY) return "active";
  if (now.getTime() < end) return "renewal_due";
  if (now.getTime() < end + SUBSCRIPTION_GRACE_DAYS * DAY) return "grace";
  return "lapsed";
}
function ticketEffectiveStatus(t, now) {
  if (t.status === "resolved" && t.resolvedAt && now.getTime() >= new Date(t.resolvedAt).getTime() + 7 * DAY) return "closed";
  return t.status;
}
function tzOffsetMs(at, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(at);
  const get = (type) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(at.getTime() / 1e3) * 1e3;
}
function zonedTime(day, minutes, timeZone) {
  const guess = dateOnly(day).getTime() + minutes * 6e4;
  let tz = timeZone;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
  } catch {
    tz = "UTC";
  }
  const first = tzOffsetMs(new Date(guess), tz);
  let at = guess - first;
  const second = tzOffsetMs(new Date(at), tz);
  if (second !== first) at = guess - second;
  return new Date(at);
}
function localDay(at, timeZone) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
  } catch {
    return isoDate(at);
  }
}
function slotWindow(day, slotIndex, slotsPerDay, timeZone) {
  const length = Math.floor(600 / Math.max(1, slotsPerDay));
  const start = 8 * 60 + slotIndex * length;
  return { windowStart: zonedTime(day, start, timeZone), windowEnd: zonedTime(day, start + length, timeZone) };
}
var DAY, addDays, startOfDayUtc, isoDate, dateOnly, addMonths, OPEN_QUOTE, quoteIsOpen, SUBSCRIPTION_GRACE_DAYS, subscriptionGivesBenefits, leadIsLate, ticketPastTarget, sessionEffectiveStatus, plusDays;
var init_time = __esm({
  "features/keystone/lib/time.ts"() {
    "use strict";
    DAY = 864e5;
    addDays = (at, days) => new Date(at.getTime() + days * DAY);
    startOfDayUtc = (at) => new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate()));
    isoDate = (at) => at.toISOString().slice(0, 10);
    dateOnly = (value) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Dates are YYYY-MM-DD");
      return /* @__PURE__ */ new Date(`${value}T00:00:00.000Z`);
    };
    addMonths = (at, months) => {
      const d = new Date(at);
      const day = d.getUTCDate();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() + months);
      const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
      d.setUTCDate(Math.min(day, last));
      return d;
    };
    OPEN_QUOTE = ["sent", "viewed", "approved", "draft", "pending_approval"];
    quoteIsOpen = (status2) => OPEN_QUOTE.includes(status2);
    SUBSCRIPTION_GRACE_DAYS = 30;
    subscriptionGivesBenefits = (effective) => ["active", "renewal_due"].includes(effective);
    leadIsLate = (l, now) => l.status === "new" && !l.firstContactAt && !!l.firstResponseDueAt && new Date(l.firstResponseDueAt).getTime() < now.getTime();
    ticketPastTarget = (t, now) => ["open", "triaged", "visit_scheduled", "in_progress", "reopened", "awaiting_customer_approval"].includes(t.status) && !!t.responseDueAt && new Date(t.responseDueAt).getTime() < now.getTime();
    sessionEffectiveStatus = (s, now) => s.status === "pending" && s.expiresAt && new Date(s.expiresAt).getTime() < now.getTime() ? "expired" : s.status;
    plusDays = (day, days) => isoDate(addDays(dateOnly(day), days));
  }
});

// features/keystone/lib/actor.ts
var actor_exports = {};
__export(actor_exports, {
  actorFromSession: () => actorFromSession,
  actorOrGuest: () => actorOrGuest,
  actorUserId: () => actorUserId,
  can: () => can,
  isStaffActor: () => isStaffActor,
  principalKey: () => principalKey,
  requireCustomer: () => requireCustomer,
  requirePermission: () => requirePermission,
  systemActor: () => systemActor
});
function actorFromSession(session) {
  if (!session || !isSignedIn({ session })) throw new DomainError(Codes.NOT_AUTHORIZED, "Sign in to continue.");
  const role = session.data.role;
  const granted = new Set(role ? permissionNames.filter((name) => role[name] === true) : []);
  return {
    kind: "user",
    userId: session.itemId,
    name: session.data.name,
    customerId: session.data.customer?.id ?? null,
    discountLimitPercent: Number(role?.discountLimitPercent ?? 0),
    permissions: granted
  };
}
function actorOrGuest(session, guestKey) {
  if (session && isSignedIn({ session })) return actorFromSession(session);
  return { kind: "guest", key: guestKey };
}
function requirePermission(actor, ...anyOf2) {
  if (actor.kind === "system") return;
  if (actor.kind !== "user" || !anyOf2.some((permission) => actor.permissions.has(permission))) {
    throw new DomainError(Codes.NOT_AUTHORIZED, `This needs the ${anyOf2.join(" or ")} permission.`);
  }
}
function requireCustomer(actor) {
  if (actor.kind !== "user" || !actor.customerId) throw new DomainError(Codes.NOT_AUTHORIZED, "Sign in with your customer account.");
  return actor.customerId;
}
var systemActor, can, isStaffActor, principalKey, actorUserId;
var init_actor = __esm({
  "features/keystone/lib/actor.ts"() {
    "use strict";
    init_access();
    init_errors();
    systemActor = (name) => ({ kind: "system", name });
    can = (actor, permission) => actor.kind === "system" || actor.kind === "user" && actor.permissions.has(permission);
    isStaffActor = (actor) => actor.kind === "system" || actor.kind === "user" && actor.permissions.has("canAccessDashboard");
    principalKey = (actor) => actor.kind === "user" ? `user:${actor.userId}` : actor.kind === "guest" ? `guest:${actor.key}` : `system:${actor.name}`;
    actorUserId = (actor) => actor.kind === "user" ? actor.userId : null;
  }
});

// features/keystone/lib/canonical.ts
var canonical_exports = {};
__export(canonical_exports, {
  canonicalJson: () => canonicalJson,
  canonicalize: () => canonicalize,
  payloadHash: () => payloadHash,
  sha256: () => sha256,
  toJsonValue: () => toJsonValue
});
function canonicalize(value) {
  if (value === null || value === void 0) return null;
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Canonical JSON cannot hold a non-finite number");
    return value;
  }
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(canonicalize);
  if (typeof value === "object") {
    const decimalLike = value;
    if (typeof decimalLike.isFinite === "function" && typeof decimalLike.toFixed === "function") return decimalLike.toString();
    return Object.fromEntries(
      Object.entries(value).filter(([, entry]) => entry !== void 0).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, entry]) => [key, canonicalize(entry)])
    );
  }
  throw new Error(`Canonical JSON cannot hold a ${typeof value}`);
}
var import_node_crypto2, canonicalJson, sha256, payloadHash, toJsonValue;
var init_canonical = __esm({
  "features/keystone/lib/canonical.ts"() {
    "use strict";
    import_node_crypto2 = require("node:crypto");
    canonicalJson = (value) => JSON.stringify(canonicalize(value));
    sha256 = (text10) => (0, import_node_crypto2.createHash)("sha256").update(text10).digest("hex");
    payloadHash = (value) => sha256(canonicalJson(value));
    toJsonValue = (value) => canonicalize(value);
  }
});

// features/keystone/lib/db.ts
async function advisoryLock(tx2, key) {
  await tx2.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}
function tableName(model) {
  if (!MODEL_NAME.test(model)) throw new Error(`Invalid model name: ${model.slice(0, 40)}`);
  return `"${model}"`;
}
function delegateOf(tx2, model) {
  tableName(model);
  const delegate = tx2[model[0].toLowerCase() + model.slice(1)];
  if (!delegate) throw new Error(`Unknown model: ${model}`);
  return delegate;
}
var MODEL_NAME, TRANSACTION_OPTIONS;
var init_db = __esm({
  "features/keystone/lib/db.ts"() {
    "use strict";
    MODEL_NAME = /^[A-Z][A-Za-z0-9]*$/;
    TRANSACTION_OPTIONS = { maxWait: 15e3, timeout: Number(process.env.DB_TRANSACTION_TIMEOUT_MS) || 6e4 };
  }
});

// features/keystone/lib/idempotency.ts
var idempotency_exports = {};
__export(idempotency_exports, {
  IDEMPOTENCY_KEY: () => IDEMPOTENCY_KEY,
  assertIdempotencyKey: () => assertIdempotencyKey,
  claimReceipt: () => claimReceipt,
  keyHash: () => keyHash,
  writeReceipt: () => writeReceipt
});
function assertIdempotencyKey(key) {
  if (typeof key !== "string" || !key.trim()) throw new DomainError(Codes.IDEMPOTENCY_KEY_REQUIRED, "An idempotency key is required.");
  if (!IDEMPOTENCY_KEY.test(key)) throw new DomainError(Codes.INVALID_INPUT, "The idempotency key must be 8 to 200 letters, digits or . _ : -");
}
async function claimReceipt(tx2, input) {
  assertIdempotencyKey(input.key);
  const hash = keyHash(input.key);
  await advisoryLock(tx2, `receipt:${hash}`);
  const existing = await tx2.commandReceipt.findUnique({ where: { keyHash: hash } });
  if (!existing) return { replay: false };
  const fingerprint = payloadHash({ operation: input.operation, params: input.params });
  if (existing.operation !== input.operation || existing.actorId !== input.principal || existing.requestFingerprint !== fingerprint) {
    throw new DomainError(Codes.IDEMPOTENCY_KEY_REUSED, "This request key was already used for a different request.");
  }
  return { replay: true, result: existing.resultJson };
}
async function writeReceipt(tx2, input) {
  await tx2.commandReceipt.create({
    data: {
      keyHash: keyHash(input.key),
      actorId: input.principal,
      operation: input.operation,
      requestFingerprint: payloadHash({ operation: input.operation, params: input.params }),
      resultJson: toJsonValue(input.result),
      createdAt: input.now
    }
  });
}
var IDEMPOTENCY_KEY, keyHash;
var init_idempotency = __esm({
  "features/keystone/lib/idempotency.ts"() {
    "use strict";
    init_canonical();
    init_db();
    init_errors();
    IDEMPOTENCY_KEY = /^[A-Za-z0-9._:-]{8,200}$/;
    keyHash = (key) => sha256(`receipt:${key}`);
  }
});

// features/webhooks/outbound.ts
var outbound_exports = {};
__export(outbound_exports, {
  WEBHOOK_TIMEOUT_MS: () => WEBHOOK_TIMEOUT_MS,
  deliverWebhookEvent: () => deliverWebhookEvent,
  deliverWebhookEvents: () => deliverWebhookEvents,
  recordWebhookEvents: () => recordWebhookEvents,
  signWebhookBody: () => signWebhookBody
});
async function recordWebhookEvents(tx2, intents, now) {
  if (!intents.length) return [];
  const endpoints = await tx2.webhookEndpoint.findMany({ where: { isActive: true }, select: { id: true, events: true } });
  const ids = [];
  for (const intent of intents) {
    const subscribed = endpoints.filter((e) => Array.isArray(e.events) && (e.events.includes(intent.eventType) || e.events.includes("*")));
    for (const endpoint of subscribed) {
      const payload = { event: intent.eventType, timestamp: now.toISOString(), listKey: intent.resourceType, id: intent.resourceId, data: intent.data };
      const row = await tx2.webhookEvent.create({
        data: { eventType: intent.eventType, resourceType: intent.resourceType, resourceId: intent.resourceId, payload, endpointId: endpoint.id, delivered: false, deliveryAttempts: 0 },
        select: { id: true }
      });
      ids.push(row.id);
    }
  }
  return ids;
}
async function deliverWebhookEvent(db, eventId) {
  const event = await db.webhookEvent.findUnique({ where: { id: eventId }, include: { endpoint: true } });
  if (!event?.endpoint || event.delivered) return;
  const body = JSON.stringify(event.payload);
  const attempts = (event.deliveryAttempts ?? 0) + 1;
  try {
    if (!event.endpoint.secret) throw new Error("Webhook endpoint secret is required");
    const response = await fetch(event.endpoint.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Openfront-Webhook-Signature": `sha256=${signWebhookBody(event.endpoint.secret, body)}`,
        "X-Openfront-Topic": event.eventType,
        "X-Openfront-Delivery-ID": event.id
      },
      body,
      redirect: "error",
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS)
    });
    const text10 = (await response.text()).slice(0, 4e3);
    await db.webhookEvent.update({ where: { id: event.id }, data: { delivered: response.ok, deliveryAttempts: attempts, responseStatus: response.status, responseBody: text10, lastAttempt: /* @__PURE__ */ new Date() } });
    await db.webhookEndpoint.update({ where: { id: event.endpoint.id }, data: response.ok ? { failureCount: 0, lastTriggered: /* @__PURE__ */ new Date() } : { failureCount: { increment: 1 } } });
  } catch (error) {
    await db.webhookEvent.update({ where: { id: event.id }, data: { delivered: false, deliveryAttempts: attempts, responseStatus: 0, responseBody: error instanceof Error ? error.message.slice(0, 500) : "Delivery failed", lastAttempt: /* @__PURE__ */ new Date() } });
    await db.webhookEndpoint.update({ where: { id: event.endpoint.id }, data: { failureCount: { increment: 1 } } });
  }
}
async function deliverWebhookEvents(db, ids) {
  await Promise.allSettled(ids.map((id) => deliverWebhookEvent(db, id).catch(() => void 0)));
}
var import_node_crypto3, WEBHOOK_TIMEOUT_MS, signWebhookBody;
var init_outbound = __esm({
  "features/webhooks/outbound.ts"() {
    "use strict";
    import_node_crypto3 = __toESM(require("node:crypto"));
    WEBHOOK_TIMEOUT_MS = 8e3;
    signWebhookBody = (secret2, body) => import_node_crypto3.default.createHmac("sha256", secret2).update(body).digest("hex");
  }
});

// features/keystone/lib/unitOfWork.ts
async function runInTransaction(db, work, options2 = {}) {
  return db.$transaction(async (tx2) => {
    const uow = new UnitOfWork(tx2, options2.now ?? /* @__PURE__ */ new Date());
    const value = await work(uow);
    if (uow.audits.length) {
      await tx2.auditEvent.createMany({
        data: uow.audits.map((a) => ({
          action: a.action,
          entityType: a.entityType,
          entityId: a.entityId,
          actorId: a.actorUserId ?? null,
          actorLabel: a.actorLabel ?? "",
          fromStatus: a.fromStatus ?? "",
          toStatus: a.toStatus ?? "",
          reason: a.reason ?? "",
          dataJson: toJsonValue(a.data ?? {}),
          createdAt: uow.now
        }))
      });
    }
    const { recordWebhookEvents: recordWebhookEvents2 } = await Promise.resolve().then(() => (init_outbound(), outbound_exports));
    const webhookEventIds = await recordWebhookEvents2(tx2, uow.webhooks, uow.now);
    return { value, webhookEventIds, afterCommit: uow.afterCommit };
  }, options2.timeoutMs ? { ...TRANSACTION_OPTIONS, timeout: options2.timeoutMs } : TRANSACTION_OPTIONS);
}
var UnitOfWork;
var init_unitOfWork = __esm({
  "features/keystone/lib/unitOfWork.ts"() {
    "use strict";
    init_db();
    init_canonical();
    UnitOfWork = class {
      constructor(tx2, now) {
        this.tx = tx2;
        this.now = now;
        this.audits = [];
        this.webhooks = [];
        /** Network work (Stripe calls) that must run only after this transaction commits. */
        this.afterCommit = [];
      }
      audit(event) {
        this.audits.push(event);
      }
      after(fn) {
        this.afterCommit.push(fn);
      }
      emit(eventType, resourceType, resourceId, data = {}) {
        this.webhooks.push({ eventType, resourceType, resourceId, data });
      }
    };
  }
});

// features/keystone/lib/cas.ts
async function lockRow(tx2, model, id) {
  const rows = await tx2.$queryRawUnsafe(`SELECT id FROM ${tableName(model)} WHERE id = $1 FOR UPDATE`, id);
  if (!rows.length) throw new DomainError(Codes.NOT_FOUND, `${model} not found.`);
  return await delegateOf(tx2, model).findUnique({ where: { id } });
}
async function transition(uow, spec) {
  const row = await lockRow(uow.tx, spec.model, spec.id);
  const currentStatus = String(row.status);
  const vf = spec.versionField ?? "version";
  const currentVersion = Number(row[vf]);
  if (spec.expectedVersion !== void 0 && spec.expectedVersion !== null && spec.expectedVersion !== currentVersion) {
    throw new DomainError(Codes.STALE_STATE, "This was changed by someone else. Reload and try again.", { currentStatus, currentVersion });
  }
  if (!spec.from.includes(currentStatus)) {
    throw new DomainError(Codes.INVALID_TRANSITION, `Can't move from ${currentStatus.replaceAll("_", " ")} to ${spec.to.replaceAll("_", " ")}.`, { currentStatus, currentVersion, to: spec.to });
  }
  if (spec.guard) await spec.guard(row);
  const extra = typeof spec.data === "function" ? await spec.data(row) : spec.data ?? {};
  const isNested = (v) => Boolean(v) && typeof v === "object" && !(v instanceof Date) && !Array.isArray(v) && ["set", "connect", "disconnect", "create"].some((k) => k in v);
  const scalar = Object.fromEntries(Object.entries(extra).filter(([, v]) => !isNested(v)));
  const nested = Object.fromEntries(Object.entries(extra).filter(([, v]) => isNested(v)));
  const result = await delegateOf(uow.tx, spec.model).updateMany({
    where: { id: spec.id, [vf]: currentVersion, status: currentStatus },
    data: { ...scalar, status: spec.to, [vf]: { increment: 1 } }
  });
  if (result.count !== 1) throw new DomainError(Codes.STALE_STATE, "This was changed by someone else. Reload and try again.", { currentStatus, currentVersion });
  if (Object.keys(nested).length) await delegateOf(uow.tx, spec.model).update({ where: { id: spec.id }, data: nested });
  uow.audit({
    action: spec.action,
    entityType: spec.model,
    entityId: spec.id,
    actorUserId: actorUserId(spec.actor),
    actorLabel: actorLabel(spec.actor),
    fromStatus: currentStatus,
    toStatus: spec.to,
    reason: spec.reason ?? null,
    data: extra
  });
  return await delegateOf(uow.tx, spec.model).findUnique({ where: { id: spec.id } });
}
function auditChange(uow, actor, model, id, action, data = {}, extra = {}) {
  uow.audit({ action, entityType: model, entityId: id, actorUserId: actorUserId(actor), actorLabel: actorLabel(actor), data, ...extra });
}
var actorLabel;
var init_cas = __esm({
  "features/keystone/lib/cas.ts"() {
    "use strict";
    init_db();
    init_errors();
    init_actor();
    actorLabel = (actor) => actor.kind === "user" ? actor.name ?? "" : actor.kind === "guest" ? "customer (by code)" : actor.name;
  }
});

// features/keystone/lib/sequence.ts
async function nextNumber(tx2, prefix, width = 6) {
  if (!/^[A-Z]{1,4}$/.test(prefix)) throw new Error("Number prefix must be 1-4 capital letters");
  await advisoryLock(tx2, `sequence:${prefix}`);
  const row = await tx2.sequence.upsert({ where: { key: prefix }, create: { key: prefix, nextValue: 2 }, update: { nextValue: { increment: 1 } } });
  return `${prefix}-${String(row.nextValue - 1).padStart(width, "0")}`;
}
function publicCode(prefix, groups = 4) {
  const bytes = (0, import_node_crypto4.randomBytes)(groups * 4);
  const chars = Array.from(bytes, (byte) => CROCKFORD[byte % 32]);
  const parts = Array.from({ length: groups }, (_, i) => chars.slice(i * 4, i * 4 + 4).join(""));
  return `${prefix}-${parts.join("-")}`;
}
var import_node_crypto4, CROCKFORD, randomToken2;
var init_sequence = __esm({
  "features/keystone/lib/sequence.ts"() {
    "use strict";
    import_node_crypto4 = require("node:crypto");
    init_db();
    CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    randomToken2 = (bytes = 24) => (0, import_node_crypto4.randomBytes)(bytes).toString("base64url");
  }
});

// features/keystone/services/settings.ts
var settings_exports = {};
__export(settings_exports, {
  DEFAULT_SETTINGS: () => DEFAULT_SETTINGS,
  getSettings: () => getSettings
});
async function getSettings(tx2) {
  const row = await tx2.companySettings.findFirst();
  if (!row) return { ...DEFAULT_SETTINGS };
  const days = Array.isArray(row.followUpScheduleDays) ? row.followUpScheduleDays.map(Number).filter((n2) => Number.isInteger(n2) && n2 > 0) : [];
  return {
    ...DEFAULT_SETTINGS,
    ...row,
    taxRatePercent: String(row.taxRatePercent ?? "0"),
    restockingFeePercent: String(row.restockingFeePercent ?? "10"),
    followUpScheduleDays: days.length ? days.sort((a, b) => a - b) : DEFAULT_SETTINGS.followUpScheduleDays,
    offlinePaymentInstructions: row.offlinePaymentInstructions ?? {}
  };
}
var DEFAULT_SETTINGS;
var init_settings = __esm({
  "features/keystone/services/settings.ts"() {
    "use strict";
    DEFAULT_SETTINGS = {
      name: "Biogas company",
      country: "US",
      currencyCode: "USD",
      timezone: "America/Chicago",
      units: "metric",
      phone: "",
      whatsappNumber: "",
      email: "",
      address: "",
      taxRatePercent: "0",
      taxLabel: "Sales tax",
      taxInclusive: false,
      quoteValidDays: 30,
      coolingOffDays: 3,
      restockingFeePercent: "10",
      surveyFeeAmount: 0,
      surveyRequiredByDefault: true,
      visitCancelCutoffHours: 24,
      slotsPerTechnicianPerDay: 4,
      leadResponseWorkingDays: 1,
      serviceResponseTargetDays: 5,
      instalmentGraceDays: 5,
      defaultAfterDays: 60,
      payBeforeServiceWork: false,
      keepFeeOnLateCancel: true,
      returnWindowDays: 30,
      referralRewardAmount: 0,
      waivePlanFeeOnPayoff: true,
      commissionClawbackDays: 90,
      incentiveRejectionPolicy: "absorb",
      followUpScheduleDays: [7, 30, 90, 365],
      offlinePaymentInstructions: {}
    };
  }
});

// features/keystone/services/util.ts
var util_exports = {};
__export(util_exports, {
  dec: () => dec,
  guard: () => guard,
  int: () => int,
  isUnique: () => isUnique,
  must: () => must,
  n: () => n,
  normEmail: () => normEmail,
  normPhone: () => normPhone,
  notFound: () => notFound,
  oneOf: () => oneOf,
  optInt: () => optInt,
  req: () => req,
  str: () => str
});
var str, req, int, optInt, dec, normPhone, normEmail, oneOf, notFound, must, guard, isUnique, n;
var init_util = __esm({
  "features/keystone/services/util.ts"() {
    "use strict";
    init_errors();
    str = (v, max = 2e3) => typeof v === "string" ? v.trim().slice(0, max) : "";
    req = (v, field, max = 2e3) => {
      const s = str(v, max);
      if (!s) throw new DomainError(Codes.INVALID_INPUT, `${field} is required.`);
      return s;
    };
    int = (v, field, { min = 0, max = 1e9 } = {}) => {
      const n2 = typeof v === "string" && /^-?\d+$/.test(v.trim()) ? Number(v) : v;
      if (typeof n2 !== "number" || !Number.isSafeInteger(n2) || n2 < min || n2 > max) throw new DomainError(Codes.INVALID_INPUT, `${field} must be a whole number from ${min} to ${max}.`);
      return n2;
    };
    optInt = (v, field, opts) => v === null || v === void 0 || v === "" ? null : int(v, field, opts);
    dec = (v, field) => {
      if (v === null || v === void 0 || v === "") return null;
      const s = String(v).trim();
      if (!/^-?\d{1,9}(\.\d{1,6})?$/.test(s)) throw new DomainError(Codes.INVALID_INPUT, `${field} must be a number.`);
      return s;
    };
    normPhone = (v) => str(v, 40).replace(/[^\d+]/g, "");
    normEmail = (v) => str(v, 200).toLowerCase();
    oneOf = (v, values, field) => {
      if (typeof v !== "string" || !values.includes(v)) throw new DomainError(Codes.INVALID_INPUT, `${field} must be one of: ${values.join(", ")}.`);
      return v;
    };
    notFound = (what) => {
      throw new DomainError(Codes.NOT_FOUND, `${what} not found.`);
    };
    must = (v, what) => v === null || v === void 0 ? notFound(what) : v;
    guard = (ok, message, code = "GUARD_FAILED") => {
      if (!ok) throw new DomainError(Codes[code], message);
    };
    isUnique = (e) => e?.code === "P2002";
    n = (v) => Number(v ?? 0);
  }
});

// features/keystone/services/scheduling.ts
var scheduling_exports = {};
__export(scheduling_exports, {
  firstFree: () => firstFree,
  freeSlots: () => freeSlots,
  openSlots: () => openSlots,
  takeSlots: () => takeSlots,
  technicians: () => technicians,
  todayLocal: () => todayLocal
});
async function technicians(tx2, branchId) {
  const users = await tx2.user.findMany({
    where: { isActive: true, role: { canDoFieldWork: true }, ...branchId ? { OR: [{ branchId }, { branchId: null }] } : {} },
    select: { id: true, name: true, branchId: true, role: { select: { canManageSettings: true, canManageVisits: true } } },
    orderBy: { name: "asc" }
  });
  const rank = (u) => u.role?.canManageSettings ? 2 : u.role?.canManageVisits ? 1 : 0;
  return users.sort((a, b) => rank(a) - rank(b)).map(({ role: _role, ...u }) => u);
}
async function openSlots(tx2, input) {
  const settings = await getSettings(tx2);
  const days = Math.min(Math.max(input.days, 1), 31);
  const techs = (await technicians(tx2, input.branchId)).filter((t) => !input.technicianId || t.id === input.technicianId);
  const end = plusDays(input.from, days - 1);
  const [used, off] = await Promise.all([
    tx2.visitSlotUsage.findMany({ where: { date: { gte: dateOnly(input.from), lte: dateOnly(end) }, technicianId: { in: techs.map((t) => t.id) } }, select: { technicianId: true, date: true, slotIndex: true } }),
    tx2.technicianTimeOff.findMany({ where: { date: { gte: dateOnly(input.from), lte: dateOnly(end) }, technicianId: { in: techs.map((t) => t.id) } }, select: { technicianId: true, date: true } })
  ]);
  const taken = new Set(used.map((u) => `${u.technicianId}|${u.date.toISOString().slice(0, 10)}|${u.slotIndex}`));
  const away = new Set(off.map((o) => `${o.technicianId}|${o.date.toISOString().slice(0, 10)}`));
  const now = /* @__PURE__ */ new Date();
  const out = [];
  for (let d = 0; d < days; d++) {
    const day = plusDays(input.from, d);
    const weekday = dateOnly(day).getUTCDay();
    if (weekday === 0) continue;
    for (let s = 0; s < settings.slotsPerTechnicianPerDay; s++) {
      const w = slotWindow(day, s, settings.slotsPerTechnicianPerDay, settings.timezone);
      if (w.windowStart.getTime() <= now.getTime()) continue;
      const free = techs.filter((t) => !away.has(`${t.id}|${day}`) && !taken.has(`${t.id}|${day}|${s}`)).map((t) => t.id);
      if (free.length) out.push({ date: day, slotIndex: s, windowStart: w.windowStart.toISOString(), windowEnd: w.windowEnd.toISOString(), technicianIds: free });
    }
  }
  return out;
}
async function takeSlots(tx2, visitId, date, slotIndex, technicianIds) {
  const settings = await getSettings(tx2);
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= settings.slotsPerTechnicianPerDay) throw new DomainError(Codes.INVALID_INPUT, "That time slot does not exist.");
  const day = dateOnly(date);
  for (const technicianId of [...new Set(technicianIds)].sort()) {
    const offDay = await tx2.technicianTimeOff.findFirst({ where: { technicianId, date: day }, select: { id: true } });
    if (offDay) throw new DomainError(Codes.CAPACITY_FULL, "That technician is off that day.");
    try {
      await tx2.$executeRaw`SAVEPOINT slot`;
      await tx2.visitSlotUsage.create({ data: { visitId, technicianId, date: day, slotIndex } });
      await tx2.$executeRaw`RELEASE SAVEPOINT slot`;
    } catch (error) {
      await tx2.$executeRaw`ROLLBACK TO SAVEPOINT slot`;
      if (error.code === "P2002") throw new DomainError(Codes.CAPACITY_FULL, "That slot was just taken. Pick another time.");
      throw error;
    }
  }
  return slotWindow(date, slotIndex, settings.slotsPerTechnicianPerDay, settings.timezone);
}
async function firstFree(tx2, from, branchId) {
  const slots = await openSlots(tx2, { from, days: 14, branchId });
  return slots[0] ?? null;
}
var freeSlots, todayLocal;
var init_scheduling = __esm({
  "features/keystone/services/scheduling.ts"() {
    "use strict";
    init_errors();
    init_time();
    init_settings();
    freeSlots = (tx2, visitId) => tx2.visitSlotUsage.deleteMany({ where: { visitId } });
    todayLocal = async (tx2) => localDay(/* @__PURE__ */ new Date(), (await getSettings(tx2)).timezone);
  }
});

// features/integrations/payment/stripe.ts
function secretKey() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Card payments are not set up for this company. Pay by mobile money, bank transfer or cash.");
  return key;
}
function form(values) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value !== void 0 && value !== "") body.append(key, String(value));
  return body;
}
async function call(path2, init = {}) {
  let response;
  try {
    response = await fetch(`${API}${path2}`, {
      method: init.method || "GET",
      headers: {
        Authorization: `Bearer ${secretKey()}`,
        "Stripe-Version": "2024-06-20",
        ...init.body ? { "Content-Type": "application/x-www-form-urlencoded" } : {},
        ...init.idempotencyKey ? { "Idempotency-Key": init.idempotencyKey } : {}
      },
      body: init.body,
      redirect: "error",
      signal: AbortSignal.timeout(2e4)
    });
  } catch {
    throw new StripeError("Could not reach Stripe. Try again.", 0, true);
  }
  const json10 = await response.json().catch(() => ({}));
  if (!response.ok) throw new StripeError(json10.error?.message || `Stripe request failed (${response.status}).`, response.status, response.status >= 500 || response.status === 429);
  return json10;
}
async function createPaymentIntent(input) {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) throw new Error("Payment amount must be greater than zero.");
  return call("/payment_intents", {
    method: "POST",
    idempotencyKey: input.idempotencyKey,
    body: form({
      amount: input.amount,
      currency: input.currency.toLowerCase(),
      description: input.description.slice(0, 500),
      "automatic_payment_methods[enabled]": "true",
      "automatic_payment_methods[allow_redirects]": "never",
      ...input.receiptEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.receiptEmail) ? { receipt_email: input.receiptEmail } : {},
      ...Object.fromEntries(Object.entries(input.metadata).map(([k, v]) => [`metadata[${k}]`, v]))
    })
  });
}
function createRefund(input) {
  return call("/refunds", {
    method: "POST",
    idempotencyKey: input.idempotencyKey,
    body: form({ payment_intent: input.paymentIntentId, amount: input.amount, "metadata[reason]": (input.reason || "").slice(0, 400) })
  });
}
function verifyStripeSignature(rawBody, header, secret2, now = Date.now(), toleranceSec = 300) {
  if (!header || !secret2) return false;
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !/^\d+$/.test(t) || !signatures.length) return false;
  if (Math.abs(now / 1e3 - Number(t)) > toleranceSec) return false;
  const expected = import_node_crypto5.default.createHmac("sha256", secret2).update(`${t}.`).update(rawBody).digest();
  return signatures.some((sig) => {
    if (!/^[0-9a-f]{64}$/i.test(sig)) return false;
    const given = Buffer.from(sig, "hex");
    return given.length === expected.length && import_node_crypto5.default.timingSafeEqual(given, expected);
  });
}
function intentOutcome(intent) {
  switch (intent.status) {
    case "succeeded":
      return "captured";
    case "requires_capture":
      return "authorized";
    case "canceled":
      return "cancelled";
    case "requires_payment_method":
    case "requires_confirmation":
    case "requires_action":
    case "processing":
      return "pending";
    default:
      return "unknown";
  }
}
var import_node_crypto5, API, stripeConfigured, stripePublishableKey, StripeError, retrievePaymentIntent, retrieveRefund;
var init_stripe = __esm({
  "features/integrations/payment/stripe.ts"() {
    "use strict";
    import_node_crypto5 = __toESM(require("node:crypto"));
    API = "https://api.stripe.com/v1";
    stripeConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY);
    stripePublishableKey = () => process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || process.env.STRIPE_PUBLISHABLE_KEY || "";
    StripeError = class extends Error {
      constructor(message, status2, retryable) {
        super(message);
        this.status = status2;
        this.retryable = retryable;
      }
    };
    retrievePaymentIntent = (id) => call(`/payment_intents/${encodeURIComponent(id)}`);
    retrieveRefund = (id) => call(`/refunds/${encodeURIComponent(id)}`);
  }
});

// features/integrations/payment/index.ts
var PROVIDER_CODES, PROVIDERS, isProviderCode, referenceKey;
var init_payment = __esm({
  "features/integrations/payment/index.ts"() {
    "use strict";
    init_stripe();
    PROVIDER_CODES = ["stripe", "mobile_money", "bank_transfer", "cash"];
    PROVIDERS = {
      stripe: { code: "stripe", settlement: "processor", method: "card", label: "Card", available: stripeConfigured, customerCanSubmit: false, sessionMinutes: 30 },
      mobile_money: { code: "mobile_money", settlement: "offline", method: "mobile_money", label: "Mobile money", available: () => true, customerCanSubmit: true, sessionMinutes: 3 * 24 * 60 },
      bank_transfer: { code: "bank_transfer", settlement: "offline", method: "bank_transfer", label: "Bank transfer", available: () => true, customerCanSubmit: true, sessionMinutes: 3 * 24 * 60 },
      // Cash is handed to staff, who record it; a customer cannot "submit" cash online.
      cash: { code: "cash", settlement: "offline", method: "cash", label: "Cash to our staff", available: () => true, customerCanSubmit: false, sessionMinutes: 3 * 24 * 60 }
    };
    isProviderCode = (code) => typeof code === "string" && PROVIDER_CODES.includes(code);
    referenceKey = (code, reference) => `${code}:${reference.trim().toUpperCase().replace(/[\s-]+/g, "")}`;
  }
});

// features/keystone/services/subscriptions.ts
var subscriptions_exports2 = {};
__export(subscriptions_exports2, {
  activateSubscription: () => activateSubscription,
  assertSellable: () => assertSellable,
  periodMonths: () => periodMonths,
  proRataRefund: () => proRataRefund
});
async function activateSubscription(uow, actor, subscriptionId, available) {
  const tx2 = uow.tx;
  const sub = await lockRow(tx2, "ServicePlanSubscription", subscriptionId);
  if (available < sub.priceAmount) return 0;
  const effective = subscriptionEffectiveStatus(sub, uow.now);
  const months = periodMonths(sub.billing);
  const from = sub.currentPeriodEnd && ["active", "renewal_due", "grace"].includes(effective) ? new Date(sub.currentPeriodEnd) : uow.now;
  const to = addMonths(from, months);
  await transition(uow, {
    model: "ServicePlanSubscription",
    id: sub.id,
    from: ["pending_payment", "active", "renewal_due", "grace", "lapsed"],
    to: "active",
    actor,
    action: sub.status === "pending_payment" ? "subscription.started" : "subscription.renewed",
    data: { startedAt: sub.startedAt ?? uow.now, currentPeriodStart: from, currentPeriodEnd: to, visitsUsed: 0 }
  });
  const plan = await tx2.servicePlan.findUnique({ where: { id: sub.planId } });
  const system = sub.systemId ? await tx2.installedSystem.findUnique({ where: { id: sub.systemId } }) : null;
  const started = sub.startedAt ? new Date(sub.startedAt) : from;
  const monthsIn = Math.round((from.getTime() - started.getTime()) / (30.44 * 864e5));
  const bookYear = months === 12 || monthsIn % 12 === 0;
  const count2 = plan && bookYear ? plan.visitsPerYear ?? 0 : 0;
  const yearEnd = addMonths(from, 12);
  for (let i = 0; i < count2; i++) {
    const due = new Date(from.getTime() + (yearEnd.getTime() - from.getTime()) * (i + 1) / (count2 + 1));
    await tx2.visit.create({ data: { number: await nextNumber(tx2, "V"), type: "maintenance", status: "requested", dueAt: due, customerId: sub.customerId, siteId: system?.siteId ?? null, systemId: sub.systemId, subscriptionId: sub.id } });
  }
  return sub.priceAmount;
}
function proRataRefund(sub, visitListPrice, now) {
  if (!sub.currentPeriodStart || !sub.currentPeriodEnd) return 0;
  const months = periodMonths(sub.billing);
  let used = 0;
  while (used < months && addMonths(new Date(sub.currentPeriodStart), used).getTime() <= now.getTime()) used += 1;
  const unused = Math.max(0, months - used);
  const value = Math.floor(sub.priceAmount * unused / months);
  return Math.max(0, value - sub.visitsUsed * visitListPrice);
}
function assertSellable(plan) {
  if (!plan || !plan.isPublished) throw new DomainError(Codes.NOT_FOUND, "Service plan not found.");
}
var periodMonths;
var init_subscriptions2 = __esm({
  "features/keystone/services/subscriptions.ts"() {
    "use strict";
    init_errors();
    init_cas();
    init_time();
    init_sequence();
    periodMonths = (billing) => billing === "monthly" ? 1 : 12;
  }
});

// features/keystone/services/money.ts
var money_exports = {};
__export(money_exports, {
  allocateToPlan: () => allocateToPlan,
  applyMoney: () => applyMoney,
  confirmOrder: () => confirmOrder,
  createPlan: () => createPlan,
  openSession: () => openSession,
  orderBalance: () => orderBalance,
  providerRow: () => providerRow,
  triggerMilestones: () => triggerMilestones
});
async function providerRow(tx2, code) {
  const info = PROVIDERS[code];
  const row = await tx2.paymentProvider.upsert({
    where: { code },
    create: { code, name: info.label, isEnabled: true, isOnline: info.settlement === "processor", sortOrder: Object.keys(PROVIDERS).indexOf(code) },
    update: {}
  });
  if (!row.isEnabled) throw new DomainError(Codes.PROVIDER_UNAVAILABLE, `${row.name} is switched off for this company.`);
  return row;
}
async function openSession(uow, input) {
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) throw new DomainError(Codes.INVALID_INPUT, "Nothing to pay.");
  const provider = await providerRow(uow.tx, input.code);
  const t = input.target;
  return uow.tx.paymentSession.create({
    data: {
      status: "pending",
      publicCode: publicCode("PAY"),
      amount: input.amount,
      currencyCode: input.currencyCode,
      purpose: input.purpose,
      description: input.description.slice(0, 300),
      expiresAt: new Date(uow.now.getTime() + PROVIDERS[input.code].sessionMinutes * 6e4),
      idempotencyKeyHash: input.keyHash ?? null,
      providerId: provider.id,
      orderId: t.orderId ?? null,
      subscriptionId: t.subscriptionId ?? null,
      ticketId: t.ticketId ?? null,
      quoteId: t.quoteId ?? null,
      visitId: t.visitId ?? null,
      orderChangeId: t.orderChangeId ?? null,
      customerId: t.customerId ?? null,
      ...t.installmentIds?.length ? { installments: { connect: t.installmentIds.map((id) => ({ id })) } } : {}
    },
    include: { installments: { select: { id: true } } }
  });
}
async function customerFor(tx2, s) {
  if (s.customerId) return s.customerId;
  if (s.orderId) return (await tx2.order.findUnique({ where: { id: s.orderId }, select: { customerId: true } }))?.customerId ?? null;
  return null;
}
async function applyMoney(uow, actor, paymentId) {
  const tx2 = uow.tx;
  const payment = await lockRow(tx2, "Payment", paymentId);
  if (!["verified", "captured"].includes(payment.status)) throw new DomainError(Codes.GUARD_FAILED, "Only verified or captured money is applied.");
  if (payment.allocatedAmount > 0) return payment;
  const session = payment.sessionId ? await tx2.paymentSession.findUnique({ where: { id: payment.sessionId }, include: { installments: { select: { id: true } } } }) : null;
  let left = payment.amount;
  const allocate = async (kind, amount, link) => {
    if (amount <= 0) return;
    await tx2.paymentAllocation.create({ data: { paymentId, amount, kind, ...link } });
    left -= amount;
  };
  const orderId = payment.orderId ?? session?.orderId ?? null;
  if (orderId) {
    const order = await lockRow(tx2, "Order", orderId);
    if (order.currencyCode !== payment.currencyCode) throw new DomainError(Codes.GUARD_FAILED, "Payment currency does not match the order.");
    const outstanding = Math.max(0, order.totalAmount - (order.paidAmount - order.refundedAmount));
    const toOrder = Math.min(left, outstanding);
    if (toOrder > 0) {
      await tx2.order.update({ where: { id: orderId }, data: { paidAmount: { increment: toOrder } } });
      const planned = await allocateToPlan(uow, order, toOrder, session?.purpose === "payoff", paymentId);
      if (toOrder - planned > 0) await tx2.paymentAllocation.create({ data: { paymentId, amount: toOrder - planned, kind: "order", orderId } });
      left -= toOrder;
    }
    if (session?.orderChangeId) {
      const change = await tx2.orderChange.findUnique({ where: { id: session.orderChangeId } });
      if (change?.status === "approved") await transition(uow, { model: "OrderChange", id: change.id, from: ["approved"], to: "applied", actor, action: "orderChange.applied" });
    }
    if (order.status === "pending_payment") await confirmOrder(uow, actor, orderId);
  }
  if (session?.subscriptionId) {
    const { activateSubscription: activateSubscription2 } = await Promise.resolve().then(() => (init_subscriptions2(), subscriptions_exports2));
    const used = await activateSubscription2(uow, actor, session.subscriptionId, left);
    await allocate("subscription", used, { subscriptionId: session.subscriptionId });
  }
  if (session?.visitId && session.purpose === "survey_fee") {
    await tx2.visit.update({ where: { id: session.visitId }, data: { feePaid: true } });
    await allocate("visit", Math.min(left, payment.amount), {});
  }
  if (session?.ticketId && !orderId) await allocate("ticket", left, {});
  if (left > 0) {
    const customerId2 = payment.customerId ?? (session ? await customerFor(tx2, session) : null);
    if (customerId2) {
      await tx2.customer.update({ where: { id: customerId2 }, data: { storeCreditAmount: { increment: left } } });
      await allocate("credit", left, {});
      auditChange(uow, actor, "Customer", customerId2, "customer.credit_added", { amount: left, paymentId });
    }
  }
  const allocated = payment.amount - left;
  await tx2.payment.update({ where: { id: paymentId }, data: { allocatedAmount: allocated, receiptNumber: payment.receiptNumber ?? await nextNumber(tx2, "R") } });
  return tx2.payment.findUnique({ where: { id: paymentId } });
}
async function allocateToPlan(uow, order, amount, payoff = false, paymentId) {
  if (!order.planId) return 0;
  const tx2 = uow.tx;
  const plan = await lockRow(tx2, "PaymentPlan", order.planId);
  if (["cancelled", "completed", "settled_early"].includes(plan.status)) return 0;
  const settings = await getSettings(tx2);
  const rows = await tx2.installment.findMany({ where: { planId: plan.id, status: { notIn: ["paid", "waived", "cancelled"] } }, orderBy: { sequence: "asc" } });
  let left = amount;
  for (const row of rows) {
    if (left <= 0) break;
    const take = Math.min(left, row.amount - row.paidAmount);
    if (take <= 0) continue;
    const paidAmount2 = row.paidAmount + take;
    const paid = paidAmount2 >= row.amount;
    await tx2.installment.update({ where: { id: row.id }, data: { paidAmount: paidAmount2, status: paid ? "paid" : "partially_paid", paidAt: paid ? uow.now : row.paidAt, version: { increment: 1 } } });
    if (paymentId) await tx2.paymentAllocation.create({ data: { paymentId, amount: take, kind: "installment", installmentId: row.id, orderId: order.id } });
    left -= take;
    if (paid) uow.emit("installment.paid", "Installment", row.id, { planId: plan.id, amount: row.amount });
  }
  const paidAmount = Math.min(plan.totalAmount, plan.paidAmount + (amount - left));
  const remaining = await tx2.installment.findMany({ where: { planId: plan.id, status: { notIn: ["paid", "waived", "cancelled"] } }, orderBy: { sequence: "asc" } });
  let status2 = plan.status === "pending" ? "active" : plan.status;
  if (!remaining.length) status2 = payoff && settings.waivePlanFeeOnPayoff && rows.length > 1 ? "settled_early" : "completed";
  else if (plan.status === "in_arrears" && !remaining.some((r) => installmentEffectiveStatus(r, uow.now, settings.instalmentGraceDays) === "overdue")) status2 = "active";
  await tx2.paymentPlan.update({ where: { id: plan.id }, data: { paidAmount, status: status2, version: { increment: 1 }, nextDueAt: remaining.find((r) => r.dueDate)?.dueDate ?? null } });
  if (status2 !== plan.status) {
    auditChange(uow, systemActor("payments"), "PaymentPlan", plan.id, "plan.status", { paidAmount }, { fromStatus: plan.status, toStatus: status2 });
    if (["completed", "settled_early"].includes(status2)) uow.emit("plan.completed", "PaymentPlan", plan.id, { orderId: order.id });
  }
  return amount - left;
}
async function confirmOrder(uow, actor, orderId) {
  const tx2 = uow.tx;
  const order = await tx2.order.findUnique({ where: { id: orderId }, include: { lines: true, quote: { include: { acceptedPlanOffer: true, acceptedOption: { include: { lines: true } } } } } });
  if (!order) throw new DomainError(Codes.NOT_FOUND, "Order not found.");
  let reservations = [];
  let stockShort = false;
  try {
    await tx2.$executeRaw`SAVEPOINT reserve_stock`;
    reservations = await reserveLines(tx2, order.lines.filter((l) => l.productId && l.kind === "product").map((l) => ({ productId: l.productId, quantity: l.quantity })), order.branchId, { refType: "Order", refId: order.id, userId: actor.kind === "user" ? actor.userId : null });
    await tx2.$executeRaw`RELEASE SAVEPOINT reserve_stock`;
  } catch (error) {
    await tx2.$executeRaw`ROLLBACK TO SAVEPOINT reserve_stock`;
    if (error.code !== "OUT_OF_STOCK") throw error;
    stockShort = true;
  }
  await transition(uow, { model: "Order", id: orderId, from: ["pending_payment"], to: "confirmed", actor, action: "order.confirmed", data: { confirmedAt: uow.now, reservations, stockShort } });
  uow.emit("order.confirmed", "Order", orderId, { number: order.number, totalAmount: order.totalAmount, currencyCode: order.currencyCode });
  const offer = order.quote?.acceptedPlanOffer;
  if (offer && !order.planId && Array.isArray(offer.schedule) && offer.schedule.length > 1) await createPlan(uow, order, offer);
  const needsInstall = order.fulfilment === "install" && order.lines.some((l) => l.requiresInstallation);
  if (needsInstall) {
    const existing = await tx2.installation.findUnique({ where: { orderId } });
    if (!existing) {
      const kitLine = order.lines.find((l) => l.requiresInstallation && l.productId);
      const spec = kitLine?.productId ? await tx2.digesterSpec.findUnique({ where: { productId: kitLine.productId }, include: { preInstallTemplate: { include: { items: { orderBy: { sortOrder: "asc" } } } } } }) : null;
      const items = spec?.preInstallTemplate?.items ?? [];
      const inst2 = await tx2.installation.create({
        data: { number: await nextNumber(tx2, "IN"), status: items.some((i) => i.isRequired) ? "awaiting_site_prep" : "ready_to_schedule", orderId, siteId: order.siteId, customerId: order.customerId, productId: kitLine?.productId ?? null, prepTasks: { create: items.map((i) => ({ prompt: i.prompt, helpText: i.helpText, sortOrder: i.sortOrder, isRequired: i.isRequired, status: "pending" })) } }
      });
      auditChange(uow, actor, "Installation", inst2.id, "installation.created", { orderId }, { toStatus: inst2.status });
    }
  }
  const incentiveLines = order.quote?.acceptedOption?.lines.filter((l) => l.kind === "incentive" && l.incentiveProgramId) ?? [];
  for (const line of incentiveLines) {
    const program = await tx2.incentiveProgram.findUnique({ where: { id: line.incentiveProgramId } });
    if (!program) continue;
    const app = await tx2.incentiveApplication.create({ data: { status: "draft", programId: program.id, orderId, customerId: order.customerId, amount: -line.totalAmount, currencyCode: order.currencyCode, treatment: program.treatment } });
    auditChange(uow, actor, "IncentiveApplication", app.id, "incentive.opened", { orderId }, { toStatus: "draft" });
  }
  if (order.quote?.leadId) {
    const lead = await tx2.lead.findUnique({ where: { id: order.quote.leadId } });
    if (lead && !["won", "lost", "unqualified"].includes(lead.status)) await transition(uow, { model: "Lead", id: lead.id, from: [lead.status], to: "won", actor: systemActor("orders"), action: "lead.won" });
  }
  if (order.quote?.kind === "service" && order.quote.ticketId) {
    const t = await tx2.serviceTicket.findUnique({ where: { id: order.quote.ticketId } });
    if (t?.status === "awaiting_customer_approval") await transition(uow, { model: "ServiceTicket", id: t.id, from: ["awaiting_customer_approval"], to: "in_progress", actor: systemActor("payments"), action: "ticket.in_progress", reason: "Repair paid" });
  }
  if (order.customerId && order.channel === "quote") {
    const fee = await tx2.visit.findFirst({ where: { customerId: order.customerId, type: "survey", feePaid: true, feeAmount: { gt: 0 } }, orderBy: { createdAt: "desc" } });
    if (fee && order.surveyFeeCreditAmount === 0) await tx2.order.update({ where: { id: orderId }, data: { surveyFeeCreditAmount: fee.feeAmount } });
  }
}
async function createPlan(uow, order, offer) {
  const tx2 = uow.tx;
  const schedule = offer.schedule;
  const start = uow.now;
  const due = (row) => {
    if (row.trigger === "on_order") return start;
    if (row.trigger !== "date") return null;
    return offer.frequency === "weekly" ? addDays(start, 7 * (row.offset ?? row.sequence)) : addMonths(start, row.offset ?? row.sequence);
  };
  const plan = await tx2.paymentPlan.create({
    data: {
      status: "pending",
      kind: offer.instalmentCount > 0 && schedule.every((r) => r.trigger === "on_order" || r.trigger === "date") ? "instalments" : "milestones",
      currencyCode: order.currencyCode,
      principalAmount: order.totalAmount,
      planFeeAmount: offer.planFeeAmount,
      depositAmount: offer.depositAmount,
      totalAmount: schedule.reduce((s, r) => s + r.amount, 0),
      startDate: start,
      frequency: offer.frequency ?? "",
      customerId: order.customerId,
      templateId: offer.templateId ?? null,
      installments: { create: schedule.map((r) => ({ sequence: r.sequence, label: r.label, amount: r.amount, dueDate: due(r), trigger: r.trigger, status: r.trigger === "on_order" ? "due" : "scheduled" })) }
    }
  });
  await tx2.order.update({ where: { id: order.id }, data: { planId: plan.id } });
  if (plan.totalAmount !== order.totalAmount) await tx2.order.update({ where: { id: order.id }, data: { totalAmount: plan.totalAmount } });
  const current = await tx2.order.findUnique({ where: { id: order.id }, select: { paidAmount: true, refundedAmount: true, planId: true, id: true } });
  if (current && current.paidAmount - current.refundedAmount > 0) await allocateToPlan(uow, current, current.paidAmount - current.refundedAmount);
  auditChange(uow, systemActor("orders"), "PaymentPlan", plan.id, "plan.created", { orderId: order.id }, { toStatus: "active" });
  return plan;
}
async function triggerMilestones(uow, orderId, trigger) {
  const order = await uow.tx.order.findUnique({ where: { id: orderId }, select: { planId: true } });
  if (!order?.planId) return;
  await uow.tx.installment.updateMany({ where: { planId: order.planId, trigger, dueDate: null, status: "scheduled" }, data: { dueDate: uow.now, status: "due" } });
}
async function orderBalance(tx2, orderId) {
  const order = await tx2.order.findUnique({ where: { id: orderId }, select: { totalAmount: true, paidAmount: true, refundedAmount: true } });
  if (!order) throw new DomainError(Codes.NOT_FOUND, "Order not found.");
  return Math.max(0, order.totalAmount - (order.paidAmount - order.refundedAmount));
}
var init_money = __esm({
  "features/keystone/services/money.ts"() {
    "use strict";
    init_errors();
    init_cas();
    init_sequence();
    init_time();
    init_actor();
    init_settings();
    init_stock();
    init_payment();
  }
});

// features/keystone/lib/money.ts
function percentOf(amount, percent2) {
  const bps = percentToBps(percent2);
  return Math.floor((amount * bps + 5e3) / 1e4);
}
function percentToBps(percent2) {
  const text10 = String(percent2 ?? 0).trim();
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(text10);
  if (!match) throw new DomainError(Codes.INVALID_INPUT, "A percentage has at most two decimals.");
  const bps = Number(match[2]) * 100 + Number((match[3] ?? "").padEnd(2, "0"));
  return match[1] ? -bps : bps;
}
function splitEvenly(total, count2) {
  if (count2 <= 0) return [];
  const base = Math.floor(total / count2);
  const rest = total - base * count2;
  return Array.from({ length: count2 }, (_, i) => base + (i >= count2 - rest ? 1 : 0));
}
var init_money2 = __esm({
  "features/keystone/lib/money.ts"() {
    "use strict";
    init_errors();
  }
});

// features/keystone/services/pricing.ts
function priceLines(lines, settings) {
  for (const l of lines) {
    if (!Number.isSafeInteger(l.quantity) || l.quantity <= 0) throw new DomainError(Codes.INVALID_INPUT, "Each line needs a quantity of at least 1.");
    if (!Number.isSafeInteger(l.unitAmount)) throw new DomainError(Codes.INVALID_INPUT, "Prices are whole minor units.");
    if (NEGATIVE.has(l.kind) ? l.unitAmount > 0 : l.unitAmount < 0) throw new DomainError(Codes.INVALID_INPUT, `A ${l.kind} line has the wrong sign.`);
  }
  const totals = lines.map((l) => l.quantity * l.unitAmount);
  const subtotalAmount = totals.filter((t) => t > 0).reduce((a, b) => a + b, 0);
  const discountAmount = 0 - totals.filter((t) => t < 0).reduce((a, b) => a + b, 0);
  if (discountAmount > subtotalAmount) throw new DomainError(Codes.INVALID_INPUT, "Discounts cannot be more than the price.");
  const taxablePositive = lines.reduce((sum, l, i) => sum + (l.taxable && totals[i] > 0 ? totals[i] : 0), 0);
  const taxableDiscount = subtotalAmount ? Math.floor(discountAmount * taxablePositive / subtotalAmount) : 0;
  const base = Math.max(0, taxablePositive - taxableDiscount);
  const bps = percentToBps(settings.taxRatePercent);
  const taxAmount = bps <= 0 ? 0 : settings.taxInclusive ? base - Math.floor((base * 1e4 + Math.floor((1e4 + bps) / 2)) / (1e4 + bps)) : percentOf(base, settings.taxRatePercent);
  const net = subtotalAmount - discountAmount;
  const totalAmount = settings.taxInclusive ? net : net + taxAmount;
  const taxable = lines.map((l, i) => l.taxable && totals[i] > 0 ? totals[i] : 0);
  const shares = taxable.map((t) => taxablePositive ? Math.floor(taxAmount * t / taxablePositive) : 0);
  const lastTaxable = taxable.map((t, i) => t > 0 ? i : -1).filter((i) => i >= 0).pop();
  if (lastTaxable !== void 0) shares[lastTaxable] += taxAmount - shares.reduce((a, b) => a + b, 0);
  return { lines: lines.map((l, i) => ({ ...l, totalAmount: totals[i], taxAmount: shares[i] })), subtotalAmount, discountAmount, taxAmount, totalAmount };
}
function discountBps(lines) {
  const subtotal = lines.filter((l) => l.unitAmount > 0).reduce((s, l) => s + l.quantity * l.unitAmount, 0);
  const discount = -lines.filter((l) => l.kind === "discount").reduce((s, l) => s + l.quantity * l.unitAmount, 0);
  return subtotal ? Math.ceil(discount * 1e4 / subtotal) : 0;
}
function planOffer(t, total) {
  if (total <= 0 || total < Number(t.minOrderAmount ?? 0)) return null;
  if (t.kind === "full" || t.kind === "instalments" && t.instalmentCount === 0) {
    return { templateId: t.id, label: t.name, kind: "full", depositAmount: total, instalmentAmount: 0, instalmentCount: 0, frequency: "", planFeeAmount: 0, totalAmount: total, schedule: [{ sequence: 0, label: "Full payment", amount: total, trigger: "on_order" }] };
  }
  if (t.kind === "milestones") {
    const ms = Array.isArray(t.milestones) ? t.milestones : [];
    const bpsList = ms.map((m) => percentToBps(String(m.percent ?? 0)));
    if (!ms.length || bpsList.reduce((a, b) => a + b, 0) !== 1e4) throw new DomainError(Codes.INVALID_INPUT, `Plan "${t.name}": milestone percentages must add up to 100.`);
    const amounts = bpsList.map((b) => Math.floor(total * b / 1e4));
    amounts[amounts.length - 1] += total - amounts.reduce((a, b) => a + b, 0);
    const schedule2 = ms.map((m, i) => ({ sequence: i, label: m.label || `Milestone ${i + 1}`, amount: amounts[i], trigger: ["on_order", "on_delivery", "on_commissioning"].includes(String(m.trigger)) ? m.trigger : i === 0 ? "on_order" : "on_commissioning" }));
    if (schedule2[0].trigger !== "on_order") schedule2[0].trigger = "on_order";
    return { templateId: t.id, label: t.name, kind: "milestones", depositAmount: amounts[0], instalmentAmount: 0, instalmentCount: ms.length - 1, frequency: "", planFeeAmount: 0, totalAmount: total, schedule: schedule2 };
  }
  const deposit = percentOf(total, String(t.depositPercent ?? 0));
  const financed = total - deposit;
  const fee = percentOf(financed, String(t.planFeePercent ?? 0));
  const parts = splitEvenly(financed + fee, t.instalmentCount);
  const schedule = [
    { sequence: 0, label: "Deposit", amount: deposit, trigger: "on_order" },
    ...parts.map((amount, i) => ({ sequence: i + 1, label: `Instalment ${i + 1} of ${t.instalmentCount}`, amount, trigger: "date", offset: i + 1 }))
  ];
  return { templateId: t.id, label: t.name, kind: "instalments", depositAmount: deposit, instalmentAmount: parts[0] ?? 0, instalmentCount: t.instalmentCount, frequency: t.frequency, planFeeAmount: fee, totalAmount: total + fee, schedule };
}
function incentiveAmount(p, priceAmount, capacityM3) {
  let amount = 0;
  if (p.amountType === "fixed") amount = Number.parseInt(p.amountValue || "0", 10) || 0;
  else if (p.amountType === "percent") amount = percentOf(priceAmount, p.amountValue || "0");
  else {
    const table = Array.isArray(p.capacityTable) ? p.capacityTable : [];
    const row = [...table].sort((a, b) => a.maxM3 - b.maxM3).find((r) => capacityM3 !== null && capacityM3 <= r.maxM3);
    amount = row ? Number(row.amount) : 0;
  }
  if (p.capAmount !== null && p.capAmount !== void 0) amount = Math.min(amount, p.capAmount);
  return Math.max(0, Math.min(amount, priceAmount));
}
var NEGATIVE;
var init_pricing = __esm({
  "features/keystone/services/pricing.ts"() {
    "use strict";
    init_money2();
    init_errors();
    NEGATIVE = /* @__PURE__ */ new Set(["discount", "incentive"]);
  }
});

// features/keystone/services/payments.ts
var payments_exports = {};
__export(payments_exports, {
  attachCardIntent: () => attachCardIntent,
  captureCard: () => captureCard,
  handleStripeWebhook: () => handleStripeWebhook,
  nextNumber: () => nextNumber,
  providerCode: () => providerCode,
  reconcileRefund: () => reconcileRefund,
  reconcileSession: () => reconcileSession,
  recordAndVerify: () => recordAndVerify,
  refund: () => refund,
  rejectOffline: () => rejectOffline,
  sessionByCode: () => sessionByCode,
  settleRefundFromProvider: () => settleRefundFromProvider,
  startSession: () => startSession,
  submitOffline: () => submitOffline,
  verifyOffline: () => verifyOffline
});
async function startSession(uow, input) {
  const session = await openSession(uow, { ...input, code: input.code ?? "bank_transfer" });
  if (!input.code) await uow.tx.paymentSession.update({ where: { id: session.id }, data: { providerId: null } });
  auditChange(uow, systemActor("payments"), "PaymentSession", session.id, "session.opened", { purpose: input.purpose, amount: input.amount }, { toStatus: "pending" });
  return { sessionId: session.id, code: session.publicCode, amount: session.amount, currencyCode: session.currencyCode, purpose: input.purpose, expiresAt: session.expiresAt };
}
async function attachCardIntent(db, sessionId, email) {
  if (!stripeConfigured()) throw new DomainError(Codes.PROVIDER_UNAVAILABLE, "Card payments are not set up. Pay by mobile money, bank transfer or cash.");
  const s = await db.paymentSession.findUnique({ where: { id: sessionId } });
  if (!s) throw new DomainError(Codes.NOT_FOUND, "Payment not found.");
  if (sessionEffectiveStatus(s, /* @__PURE__ */ new Date()) !== "pending") throw new DomainError(Codes.INVALID_TRANSITION, s.status === "pending" ? "This payment link has expired. Ask us for a new one." : "This is already paid.", { currentStatus: s.status });
  const provider = await providerRowDb(db, "stripe");
  if (s.providerRef) {
    const intent2 = await retrievePaymentIntent(s.providerRef);
    return { clientSecret: intent2.client_secret, publishableKey: stripePublishableKey(), intentId: intent2.id, status: intentOutcome(intent2) };
  }
  const intent = await createPaymentIntent({
    amount: s.amount,
    currency: s.currencyCode,
    description: s.description || "Payment",
    metadata: { sessionCode: s.publicCode ?? "", purpose: s.purpose },
    idempotencyKey: `biogas-session-${s.id}`,
    receiptEmail: email
  });
  await db.paymentSession.updateMany({ where: { id: s.id, providerRef: "" }, data: { providerRef: intent.id, providerStatus: intent.status, providerId: provider.id, clientSecret: "" } });
  await db.paymentSession.updateMany({ where: { id: s.id, status: "pending" }, data: { expiresAt: new Date(Math.max(s.expiresAt?.getTime() ?? 0, Date.now() + PROVIDERS.stripe.sessionMinutes * 6e4)) } });
  return { clientSecret: intent.client_secret, publishableKey: stripePublishableKey(), intentId: intent.id, status: intentOutcome(intent) };
}
async function providerRowDb(db, code) {
  const info = PROVIDERS[code];
  const row = await db.paymentProvider.upsert({ where: { code }, create: { code, name: info.label, isOnline: info.settlement === "processor" }, update: {} });
  if (!row.isEnabled) throw new DomainError(Codes.PROVIDER_UNAVAILABLE, `${row.name} is switched off for this company.`);
  return row;
}
async function captureCard(uow, sessionId, intent) {
  const tx2 = uow.tx;
  const s = await lockRow(tx2, "PaymentSession", sessionId);
  if (s.providerRef && s.providerRef !== intent.id) throw new DomainError(Codes.GUARD_FAILED, "Payment does not belong to this session.");
  if (intent.amount_received !== s.amount && intent.amount !== s.amount) throw new DomainError(Codes.GUARD_FAILED, "Amount does not match.");
  if (intent.currency.toUpperCase() !== s.currencyCode) throw new DomainError(Codes.GUARD_FAILED, "Currency does not match.");
  if (intent.metadata?.sessionCode && intent.metadata.sessionCode !== s.publicCode) throw new DomainError(Codes.GUARD_FAILED, "Session code does not match.");
  const outcome = intentOutcome(intent);
  await tx2.paymentSession.update({ where: { id: s.id }, data: { lastCheckedAt: uow.now, providerStatus: intent.status } });
  if (outcome === "captured") {
    if (["captured", "partially_refunded", "refunded"].includes(s.status)) return { status: s.status, replay: true };
    await transition(uow, { model: "PaymentSession", id: s.id, from: ["pending", "authorized", "expired", "unknown", "failed"], to: "captured", actor: systemActor("stripe"), action: "session.captured", data: { capturedAt: uow.now } });
    const provider = await tx2.paymentProvider.findUnique({ where: { code: "stripe" } });
    const payment = await tx2.payment.create({
      data: { status: "captured", method: "card", amount: s.amount, currencyCode: s.currencyCode, reference: intent.id, referenceKey: `stripe:${intent.id}`, receivedAt: uow.now, verifiedAt: uow.now, providerId: provider?.id ?? null, sessionId: s.id, orderId: s.orderId, customerId: s.customerId ?? (s.orderId ? (await tx2.order.findUnique({ where: { id: s.orderId }, select: { customerId: true } }))?.customerId : null) }
    });
    auditChange(uow, systemActor("stripe"), "Payment", payment.id, "payment.captured", { amount: s.amount, reference: intent.id }, { toStatus: "captured" });
    await applyMoney(uow, systemActor("stripe"), payment.id);
    uow.emit("payment.captured", "Payment", payment.id, { amount: s.amount, currencyCode: s.currencyCode, sessionCode: s.publicCode });
    return { status: "captured", replay: false };
  }
  if (outcome === "cancelled" && s.status === "pending") {
    await transition(uow, { model: "PaymentSession", id: s.id, from: ["pending"], to: "cancelled", actor: systemActor("stripe"), action: "session.cancelled" });
    return { status: "cancelled", replay: false };
  }
  if (outcome === "authorized" && s.status === "pending") {
    await transition(uow, { model: "PaymentSession", id: s.id, from: ["pending"], to: "authorized", actor: systemActor("stripe"), action: "session.authorized" });
    return { status: "authorized", replay: false };
  }
  return { status: s.status, replay: false };
}
async function reconcileSession(db, sessionId) {
  const s = await db.paymentSession.findUnique({ where: { id: sessionId }, include: { provider: true } });
  if (!s) throw new DomainError(Codes.NOT_FOUND, "Payment not found.");
  if (s.provider?.code !== "stripe" || !s.providerRef) return { status: s.status, checked: false };
  let intent;
  try {
    intent = await retrievePaymentIntent(s.providerRef);
  } catch (error) {
    await db.paymentSession.update({ where: { id: s.id }, data: { lastCheckedAt: /* @__PURE__ */ new Date(), providerStatus: "unreadable" } });
    throw new DomainError(Codes.PROVIDER_ERROR, error instanceof Error ? error.message : "Could not read the payment from Stripe.");
  }
  const result = await runInTransaction(db, (uow) => captureCard(uow, s.id, intent));
  const { deliverWebhookEvents: deliverWebhookEvents2 } = await Promise.resolve().then(() => (init_outbound(), outbound_exports));
  if (result.webhookEventIds.length) await deliverWebhookEvents2(db, result.webhookEventIds);
  return { status: result.value.status, checked: true };
}
async function handleStripeWebhook(db, rawBody, signature) {
  const secret2 = process.env.STRIPE_WEBHOOK_SECRET || "";
  if (!secret2 || !verifyStripeSignature(rawBody, signature, secret2)) return { status: 400, body: { error: "Invalid signature" } };
  let event;
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return { status: 400, body: { error: "Invalid payload" } };
  }
  if (!event.id || !event.type) return { status: 400, body: { error: "Invalid event" } };
  const { sha256: sha2562 } = await Promise.resolve().then(() => (init_canonical(), canonical_exports));
  const provider = await db.paymentProvider.upsert({ where: { code: "stripe" }, create: { code: "stripe", name: "Card", isOnline: true }, update: {} });
  try {
    await db.paymentWebhookEvent.create({ data: { providerEventId: `stripe:${event.id}`, type: event.type, payloadHash: sha2562(rawBody), status: "received", providerId: provider.id } });
  } catch (error) {
    if (error.code === "P2002") {
      const prior = await db.paymentWebhookEvent.findUnique({ where: { providerEventId: `stripe:${event.id}` } });
      if (prior && prior.status !== "failed") return { status: 200, body: { received: true, duplicate: true } };
    } else throw error;
  }
  const mark = (status2, error = "") => db.paymentWebhookEvent.update({ where: { providerEventId: `stripe:${event.id}` }, data: { status: status2, error: error.slice(0, 500), processedAt: /* @__PURE__ */ new Date() } });
  const object = event.data?.object;
  try {
    if (event.type.startsWith("payment_intent.") && object?.object === "payment_intent") {
      const session = await db.paymentSession.findFirst({ where: { providerRef: object.id } });
      if (!session) {
        await mark("ignored", "No session for this payment intent");
        return { status: 200, body: { received: true } };
      }
      const committed = await runInTransaction(db, (uow) => captureCard(uow, session.id, object));
      const { deliverWebhookEvents: deliverWebhookEvents2 } = await Promise.resolve().then(() => (init_outbound(), outbound_exports));
      if (committed.webhookEventIds.length) await deliverWebhookEvents2(db, committed.webhookEventIds);
      await mark("processed");
      return { status: 200, body: { received: true } };
    }
    if (event.type.startsWith("charge.refund") || event.type === "refund.updated") {
      const refundObject = object?.object === "refund" ? object : null;
      if (refundObject?.id) await settleRefundFromProvider(db, refundObject);
      await mark("processed");
      return { status: 200, body: { received: true } };
    }
    await mark("ignored");
    return { status: 200, body: { received: true } };
  } catch (error) {
    const message = error instanceof Error ? error.message : "failed";
    await mark(error instanceof DomainError && error.code === Codes.GUARD_FAILED ? "mismatch" : "failed", message);
    return { status: error instanceof DomainError ? 200 : 500, body: { received: true } };
  }
}
async function submitOffline(uow, actor, input) {
  const tx2 = uow.tx;
  const s = await lockRow(tx2, "PaymentSession", input.sessionId);
  const effective = sessionEffectiveStatus(s, uow.now);
  if (!["pending", "expired"].includes(effective)) throw new DomainError(Codes.INVALID_TRANSITION, "This payment is already settled.", { currentStatus: s.status });
  const info = PROVIDERS[input.code];
  if (info.settlement !== "offline") throw new DomainError(Codes.INVALID_INPUT, "Pick mobile money, bank transfer or cash.");
  if (!info.customerCanSubmit && !input.collectedByStaff) throw new DomainError(Codes.NOT_AUTHORIZED, "Cash is recorded by our staff when they collect it.");
  const reference = input.reference.trim();
  if (!/^[A-Za-z0-9 ._/-]{4,60}$/.test(reference)) throw new DomainError(Codes.INVALID_INPUT, "Enter the transaction reference exactly as on your receipt.");
  const key = referenceKey(input.code, reference);
  const clash = await tx2.payment.findUnique({ where: { referenceKey: key }, select: { id: true, status: true } });
  if (clash && clash.status !== "rejected") throw new DomainError(Codes.DUPLICATE_REFERENCE, "That reference has already been used for a payment.");
  if (clash) await tx2.payment.update({ where: { id: clash.id }, data: { referenceKey: null } });
  const provider = await providerRow(tx2, input.code);
  const amount = input.amount ?? s.amount;
  if (amount !== s.amount) throw new DomainError(Codes.INVALID_INPUT, "Pay the amount shown.");
  const customerId2 = s.customerId ?? (s.orderId ? (await tx2.order.findUnique({ where: { id: s.orderId }, select: { customerId: true } }))?.customerId : null);
  const payment = await tx2.payment.create({
    data: { status: "submitted", method: info.method, amount, currencyCode: s.currencyCode, reference, referenceKey: key, payerPhone: input.payerPhone ?? "", receivedAt: uow.now, providerId: provider.id, sessionId: s.id, orderId: s.orderId, customerId: customerId2, collectedById: input.collectedByStaff ? actorUserId(actor) : null }
  });
  if (s.providerId !== provider.id) await tx2.paymentSession.update({ where: { id: s.id }, data: { providerId: provider.id } });
  auditChange(uow, actor, "Payment", payment.id, "payment.submitted", { reference, method: info.method, amount }, { toStatus: "submitted" });
  return { paymentId: payment.id, status: "submitted", reference };
}
async function verifyOffline(uow, actor, paymentId, expectedVersion) {
  const payment = await transition(uow, {
    model: "Payment",
    id: paymentId,
    from: ["submitted"],
    to: "verified",
    expectedVersion,
    actor,
    action: "payment.verified",
    data: { verifiedAt: uow.now, verifiedById: actorUserId(actor) },
    guard: async (row) => {
      if (!row.referenceKey) throw new DomainError(Codes.DUPLICATE_REFERENCE, "This reference was used by another payment.");
    }
  });
  if (payment.sessionId) {
    const s = await lockRow(uow.tx, "PaymentSession", payment.sessionId);
    if (!["captured", "partially_refunded", "refunded"].includes(s.status)) await transition(uow, { model: "PaymentSession", id: s.id, from: [s.status], to: "captured", actor, action: "session.captured", data: { capturedAt: uow.now } });
  }
  await applyMoney(uow, actor, paymentId);
  uow.emit("payment.verified", "Payment", paymentId, { amount: payment.amount, currencyCode: payment.currencyCode, reference: payment.reference });
  return uow.tx.payment.findUnique({ where: { id: paymentId } });
}
async function rejectOffline(uow, actor, paymentId, reason, expectedVersion) {
  if (!reason.trim()) throw new DomainError(Codes.INVALID_INPUT, "Say why the reference is rejected.");
  return transition(uow, { model: "Payment", id: paymentId, from: ["submitted"], to: "rejected", expectedVersion, actor, action: "payment.rejected", reason, data: { rejectReason: reason, referenceKey: null } });
}
async function recordAndVerify(uow, actor, input) {
  const submitted = await submitOffline(uow, actor, { ...input, collectedByStaff: true });
  return verifyOffline(uow, actor, submitted.paymentId);
}
async function refund(uow, actor, input) {
  const tx2 = uow.tx;
  const payment = await lockRow(tx2, "Payment", input.paymentId);
  if (!["verified", "captured", "partially_refunded"].includes(payment.status)) throw new DomainError(Codes.INVALID_TRANSITION, "Only received money can be refunded.", { currentStatus: payment.status });
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) throw new DomainError(Codes.INVALID_INPUT, "Refund amount must be more than zero.");
  if (payment.refundedAmount + input.amount > payment.amount) throw new DomainError(Codes.OVER_REFUND, `At most ${payment.amount - payment.refundedAmount} can still be refunded on this payment.`);
  if (payment.orderId) {
    const order = await lockRow(tx2, "Order", payment.orderId);
    if (order.refundedAmount + input.amount > order.paidAmount) throw new DomainError(Codes.OVER_REFUND, "The order has not received that much.");
    await tx2.order.update({ where: { id: order.id }, data: { refundedAmount: { increment: input.amount } } });
  }
  const card = payment.method === "card";
  if (!card && !input.payoutReference?.trim()) throw new DomainError(Codes.INVALID_INPUT, "Enter the reference of the payout you sent the customer.");
  const refundedAmount = payment.refundedAmount + input.amount;
  const nextStatus = refundedAmount === payment.amount ? "refunded" : "partially_refunded";
  await tx2.payment.update({ where: { id: payment.id }, data: { refundedAmount, status: nextStatus, version: { increment: 1 } } });
  auditChange(uow, actor, "Payment", payment.id, "payment.refund", { amount: input.amount }, { fromStatus: payment.status, toStatus: nextStatus, reason: input.reason });
  if (payment.sessionId) {
    const s = await tx2.paymentSession.findUnique({ where: { id: payment.sessionId } });
    if (s && ["captured", "partially_refunded"].includes(s.status)) await tx2.paymentSession.update({ where: { id: s.id }, data: { status: nextStatus, version: { increment: 1 } } });
  }
  const row = await tx2.refund.create({
    data: { status: card ? "pending" : "succeeded", amount: input.amount, currencyCode: payment.currencyCode, reason: input.reason, payoutReference: input.payoutReference?.trim() ?? "", paymentId: payment.id, orderId: payment.orderId, issuedById: actorUserId(actor) }
  });
  auditChange(uow, actor, "Refund", row.id, "refund.issued", { amount: input.amount, paymentId: payment.id }, { toStatus: row.status, reason: input.reason });
  uow.emit("payment.refunded", "Payment", payment.id, { amount: input.amount, refundId: row.id });
  if (payment.orderId) await clawBack(uow, actor, payment.orderId);
  if (card) {
    const refundId = row.id;
    const intentId = payment.reference;
    const key = `biogas-refund-${keyHash(input.idempotencyKey)}`;
    uow.after(async (db) => {
      try {
        const r = await createRefund({ paymentIntentId: intentId, amount: input.amount, idempotencyKey: key, reason: input.reason });
        await db.refund.update({ where: { id: refundId }, data: { providerRef: r.id, status: r.status === "succeeded" ? "succeeded" : r.status === "failed" || r.status === "canceled" ? "failed" : "pending" } });
      } catch (error) {
        await db.refund.update({ where: { id: refundId }, data: { status: "unknown", reason: `${input.reason} (Stripe: ${error instanceof Error ? error.message.slice(0, 120) : "no answer"})` } });
      }
    });
  }
  return row;
}
async function settleRefundFromProvider(db, r) {
  const row = await db.refund.findFirst({ where: { providerRef: r.id } });
  if (!row) return;
  const status2 = r.status === "succeeded" ? "succeeded" : r.status === "failed" || r.status === "canceled" ? "failed" : "pending";
  if (row.status !== status2) await db.refund.update({ where: { id: row.id }, data: { status: status2, version: { increment: 1 } } });
}
async function reconcileRefund(db, refundId) {
  const row = await db.refund.findUnique({ where: { id: refundId } });
  if (!row?.providerRef) throw new DomainError(Codes.GUARD_FAILED, "This refund has no Stripe reference yet.");
  const r = await retrieveRefund(row.providerRef);
  await settleRefundFromProvider(db, r);
  return db.refund.findUnique({ where: { id: refundId } });
}
async function clawBack(uow, actor, orderId) {
  const { getSettings: getSettings2 } = await Promise.resolve().then(() => (init_settings(), settings_exports));
  const settings = await getSettings2(uow.tx);
  const commissions = await uow.tx.commission.findMany({ where: { orderId, status: { in: ["accrued", "approved", "paid"] } } });
  for (const c of commissions) {
    if (uow.now.getTime() - c.createdAt.getTime() > settings.commissionClawbackDays * 864e5) continue;
    await transition(uow, { model: "Commission", id: c.id, from: ["accrued", "approved", "paid"], to: "clawed_back", actor, action: "commission.clawed_back", reason: "Order refunded", data: { clawedBackAt: uow.now } });
  }
}
async function sessionByCode(tx2, code) {
  const s = await tx2.paymentSession.findUnique({ where: { publicCode: code }, include: { provider: true } });
  if (!s) throw new DomainError(Codes.NOT_FOUND, "Payment link not found.");
  return s;
}
var providerCode;
var init_payments = __esm({
  "features/keystone/services/payments.ts"() {
    "use strict";
    init_errors();
    init_cas();
    init_actor();
    init_unitOfWork();
    init_time();
    init_money();
    init_payment();
    init_stripe();
    init_idempotency();
    init_sequence();
    providerCode = (v) => {
      if (!isProviderCode(v)) throw new DomainError(Codes.INVALID_INPUT, "Pick a payment method.");
      return v;
    };
  }
});

// features/keystone/services/orders.ts
var orders_exports = {};
__export(orders_exports, {
  cancelOrder: () => cancelOrder,
  cancellationRefund: () => cancellationRefund,
  createOrderFromLines: () => createOrderFromLines,
  decideOrderChange: () => decideOrderChange,
  fulfilOrder: () => fulfilOrder,
  issueInvoice: () => issueInvoice,
  pickUnreserved: () => pickUnreserved,
  proposeOrderChange: () => proposeOrderChange,
  returnOrderLines: () => returnOrderLines,
  syncInvoices: () => syncInvoices,
  systemActor: () => systemActor,
  voidInvoice: () => voidInvoice
});
async function createOrderFromLines(uow, actor, input) {
  const tx2 = uow.tx;
  const settings = await getSettings(tx2);
  if (!input.lines.length) throw new DomainError(Codes.INVALID_INPUT, "An order needs at least one line.");
  const delivery = Math.max(0, input.deliveryAmount ?? 0);
  const allLines = delivery > 0 ? [...input.lines, { kind: "delivery", productId: null, name: "Delivery", sku: "", quantity: 1, unitAmount: delivery, taxable: true, warrantyMonths: 0, requiresInstallation: false, snapshot: {} }] : input.lines;
  const priced = input.fixedTotals ? { lines: allLines.map((l) => ({ ...l, taxAmount: l.taxAmount ?? 0, totalAmount: l.totalAmount ?? l.quantity * l.unitAmount })), ...input.fixedTotals } : priceLines(allLines, settings);
  const order = await tx2.order.create({
    data: {
      number: await nextNumber(tx2, "O"),
      status: "pending_payment",
      channel: input.channel,
      publicCode: publicCode("O"),
      currencyCode: settings.currencyCode,
      subtotalAmount: priced.subtotalAmount,
      discountAmount: priced.discountAmount,
      deliveryAmount: delivery,
      taxAmount: priced.taxAmount,
      totalAmount: priced.totalAmount,
      fulfilment: input.fulfilment,
      shippingAddress: input.shippingAddress ?? {},
      customerId: input.customerId,
      siteId: input.siteId ?? null,
      quoteId: input.quoteId ?? null,
      branchId: input.branchId ?? null,
      salesAgentId: input.salesAgentId ?? null,
      referralId: input.referralId ?? null,
      lines: { create: priced.lines.map((l) => ({ kind: l.kind, name: l.name.slice(0, 200), sku: l.sku, quantity: l.quantity, unitAmount: l.unitAmount, taxAmount: l.taxAmount, totalAmount: l.totalAmount, warrantyMonths: l.warrantyMonths, requiresInstallation: l.requiresInstallation, snapshot: l.snapshot, productId: l.productId })) }
    }
  });
  auditChange(uow, actor, "Order", order.id, "order.created", { number: order.number, channel: input.channel, totalAmount: order.totalAmount }, { toStatus: "pending_payment" });
  return order;
}
function cancellationRefund(order, settings, now, opts = {}) {
  const paid = Math.max(0, order.paidAmount - order.refundedAmount);
  const out = (allowed, rule, keep) => {
    const keepAmount = Math.min(paid, Math.max(0, keep));
    return { allowed, rule, refundAmount: allowed ? paid - keepAmount : 0, keepAmount: allowed ? keepAmount : paid, paidAmount: paid };
  };
  if (AFTER_INSTALL.includes(order.status)) return out(false, order.status === "cancelled" ? "Already cancelled" : "Installed: no cancellation; warranty and service apply", paid);
  if (opts.byCompany) return out(true, "Company cancels: full refund, including the survey fee", 0);
  const kitValue = order.lines.filter((l) => l.kind === "product" && l.snapshot?.type !== "service").reduce((s, l) => s + l.totalAmount, 0);
  const restocking = percentOf(kitValue, settings.restockingFeePercent);
  const coolingEnds = order.confirmedAt ? addWorkingDays(new Date(order.confirmedAt), settings.coolingOffDays) : null;
  if (PRE_DELIVERY.includes(order.status) && (!coolingEnds || now.getTime() <= coolingEnds.getTime())) return out(true, `Within the ${settings.coolingOffDays}-working-day cooling-off window: full refund`, 0);
  if (PRE_PICK.includes(order.status) && !order.pickedAt) return out(true, "Before picking: deposit less the survey fee", order.surveyFeeCreditAmount);
  if (PRE_DELIVERY.includes(order.status)) return out(true, `Picked, not delivered: less a ${settings.restockingFeePercent}% restocking fee`, restocking);
  if (!opts.kitReturned) return out(false, "Delivered: the kit must come back unopened before cancelling", paid);
  return out(true, `Delivered and returned unopened: less the restocking fee and delivery`, restocking + order.deliveryAmount);
}
async function cancelOrder(uow, actor, input) {
  requirePermission(actor, "canManageOrders");
  const tx2 = uow.tx;
  const reason = str(input.reason, 500);
  if (!reason) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
  const settings = await getSettings(tx2);
  const locked = await lockRow(tx2, "Order", input.orderId);
  const order = await tx2.order.findUnique({ where: { id: locked.id }, include: { lines: true } });
  const quote = cancellationRefund(order, settings, uow.now, { byCompany: input.byCompany, kitReturned: input.kitReturned });
  if (!quote.allowed) throw new DomainError(Codes.GUARD_FAILED, quote.rule);
  const ref = { refType: "Order", refId: locked.id, userId: actorUserId(actor), reason: `Cancelled: ${reason}` };
  if (!locked.pickedAt) await releaseReservations(tx2, Array.isArray(locked.reservations) ? locked.reservations : [], ref);
  else if (input.kitReturned || ["preparing", "ready"].includes(locked.status)) {
    const locationId = input.returnLocationId ?? (Array.isArray(locked.reservations) ? locked.reservations[0]?.locationId : null);
    if (!locationId) throw new DomainError(Codes.INVALID_INPUT, "Pick the location the kit goes back to.");
    for (const line of order.lines.filter((l) => l.productId && l.kind === "product" && l.fulfilledQuantity > 0)) for (const unit of await stockUnits(tx2, line.productId, line.fulfilledQuantity)) await returnToStock(tx2, unit.productId, locationId, unit.quantity, ref);
    await tx2.serializedUnit.updateMany({ where: { orderId: locked.id }, data: { status: "in_stock", orderId: null, locationId } });
  }
  if (!locked.pickedAt) await tx2.serializedUnit.updateMany({ where: { orderId: locked.id }, data: { status: "in_stock", orderId: null } });
  await transition(uow, { model: "Order", id: locked.id, from: [locked.status], to: "cancelled", expectedVersion: input.expectedVersion, actor, action: "order.cancelled", reason, data: { cancelReason: reason, cancelledAt: uow.now, reservations: [] } });
  if (locked.planId) {
    await tx2.installment.updateMany({ where: { planId: locked.planId, status: { notIn: ["paid", "waived"] } }, data: { status: "cancelled" } });
    await transition(uow, { model: "PaymentPlan", id: locked.planId, from: ["pending", "active", "in_arrears", "defaulted"], to: "cancelled", actor, action: "plan.cancelled", reason }).catch((e) => e?.code === Codes.INVALID_TRANSITION ? null : Promise.reject(e));
  }
  const inst2 = await tx2.installation.findUnique({ where: { orderId: locked.id } });
  if (inst2 && !["commissioned", "cancelled"].includes(inst2.status)) await transition(uow, { model: "Installation", id: inst2.id, from: [inst2.status], to: "cancelled", actor, action: "installation.cancelled", reason });
  await tx2.incentiveApplication.updateMany({ where: { orderId: locked.id, status: { in: ["draft", "submitted"] } }, data: { status: "withdrawn" } });
  await tx2.paymentSession.updateMany({ where: { orderId: locked.id, status: "pending" }, data: { status: "cancelled" } });
  let left = quote.refundAmount;
  const payments = await tx2.payment.findMany({ where: { orderId: locked.id, status: { in: ["verified", "captured", "partially_refunded"] } }, orderBy: { createdAt: "desc" } });
  for (const p of payments) {
    if (left <= 0) break;
    const take = Math.min(left, p.amount - p.refundedAmount, p.allocatedAmount);
    if (take <= 0) continue;
    await refund(uow, actor, { paymentId: p.id, amount: take, reason: `Order cancelled: ${reason}`, payoutReference: input.payoutReference, idempotencyKey: `${input.idempotencyKey}:${p.id}` });
    left -= take;
  }
  uow.emit("order.cancelled", "Order", locked.id, { number: locked.number, refundAmount: quote.refundAmount - left });
  return { orderId: locked.id, rule: quote.rule, refundAmount: quote.refundAmount - left, keptAmount: quote.keepAmount };
}
async function fulfilOrder(uow, actor, input) {
  requirePermission(actor, "canManageOrders", "canManageInventory");
  const step = STEPS[input.step];
  if (!step) throw new DomainError(Codes.INVALID_INPUT, "Unknown fulfilment step.");
  const tx2 = uow.tx;
  const order = await tx2.order.findUnique({ where: { id: input.orderId }, include: { lines: { include: { product: true } } } });
  if (!order) throw new DomainError(Codes.NOT_FOUND, "Order not found.");
  if (step.fulfilment && !step.fulfilment.includes(order.fulfilment)) throw new DomainError(Codes.GUARD_FAILED, `That step is not used for ${order.fulfilment} orders.`);
  const ref = { refType: "Order", refId: order.id, userId: actorUserId(actor) };
  let data = {};
  if (input.step === "pick") {
    let reservations = Array.isArray(order.reservations) ? order.reservations : [];
    if (order.stockShort) reservations = await reserveLines(tx2, order.lines.filter((l) => l.productId && l.kind === "product").map((l) => ({ productId: l.productId, quantity: l.quantity })), order.branchId, ref);
    for (const r of reservations) await pickReserved(tx2, r.productId, r.locationId, r.quantity, ref);
    const serials = (input.serialNumbers ?? []).map((s) => str(s, 80)).filter(Boolean);
    for (const line of order.lines.filter((l) => l.product?.isSerialized)) {
      const mine = await tx2.serializedUnit.findMany({ where: { orderId: order.id, productId: line.productId } });
      const needed = line.quantity - mine.length;
      const candidates = serials.length ? await tx2.serializedUnit.findMany({ where: { serialNumber: { in: serials }, productId: line.productId, status: "in_stock" } }) : [];
      if (candidates.length < needed) throw new DomainError(Codes.INVALID_INPUT, `Scan or type ${needed} serial number(s) in stock for ${line.name}.`);
      for (const u of candidates.slice(0, needed)) await tx2.serializedUnit.update({ where: { id: u.id }, data: { status: "reserved", orderId: order.id } });
    }
    for (const line of order.lines.filter((l) => l.kind === "product")) await tx2.orderLine.update({ where: { id: line.id }, data: { fulfilledQuantity: line.quantity } });
    data = { pickedAt: uow.now, stockShort: false, reservations: [] };
  }
  if (input.step === "ship") data = { trackingNumber: str(input.trackingNumber, 80), carrier: str(input.carrier, 80) };
  if (input.step === "handover" || input.step === "deliver") data = { deliveredAt: uow.now };
  if (input.step === "complete") data = { completedAt: uow.now };
  const updated = await transition(uow, { model: "Order", id: order.id, from: step.from, to: step.to, expectedVersion: input.expectedVersion, actor, action: `order.${step.to}`, data });
  if (step.to === "delivered") await triggerMilestones(uow, order.id, "on_delivery");
  if (step.to === "completed") await tx2.referral.updateMany({ where: { order: { id: order.id }, status: "pending" }, data: { status: "qualified", qualifiedAt: uow.now } });
  return updated;
}
async function proposeOrderChange(uow, actor, input) {
  requirePermission(actor, "canManageOrders");
  const tx2 = uow.tx;
  const order = await tx2.order.findUnique({ where: { id: input.orderId } });
  if (!order) throw new DomainError(Codes.NOT_FOUND, "Order not found.");
  if (["pending_payment", "cancelled", "completed", "closed"].includes(order.status)) throw new DomainError(Codes.GUARD_FAILED, "Changes are made to confirmed orders that are not finished.");
  const settings = await getSettings(tx2);
  const lines = [];
  for (const a of input.add ?? []) {
    const p = await tx2.product.findUnique({ where: { id: a.productId } });
    if (!p) throw new DomainError(Codes.INVALID_INPUT, "Product not found.");
    lines.push({ kind: "product", productId: p.id, name: p.name, sku: p.sku, quantity: int(a.quantity, "Quantity", { min: 1, max: 1e3 }), unitAmount: p.priceAmount, taxable: p.taxable, warrantyMonths: p.warrantyMonths ?? 0, requiresInstallation: false, snapshot: { name: p.name, sku: p.sku, priceAmount: p.priceAmount, type: p.type } });
  }
  for (const l of input.lines ?? []) {
    const amount = Math.trunc(Number(l.amount));
    lines.push({ kind: amount < 0 ? "discount" : "fee", productId: null, name: str(l.description, 200) || "Change", sku: "", quantity: 1, unitAmount: amount, taxable: amount > 0, warrantyMonths: 0, requiresInstallation: false, snapshot: {} });
  }
  if (!lines.length) throw new DomainError(Codes.INVALID_INPUT, "Add what changes.");
  const positive = lines.filter((l) => l.unitAmount >= 0);
  const negative = -lines.filter((l) => l.unitAmount < 0).reduce((s, l) => s + l.unitAmount * l.quantity, 0);
  const pricedPos = positive.length ? priceLines(positive, settings) : { lines: [], totalAmount: 0, taxAmount: 0 };
  const difference = pricedPos.totalAmount - negative;
  const row = await tx2.orderChange.create({ data: { status: "proposed", description: str(input.description, 1e3) || "Order change", differenceAmount: difference, linesJson: [...pricedPos.lines, ...lines.filter((l) => l.unitAmount < 0).map((l) => ({ ...l, totalAmount: l.unitAmount * l.quantity, taxAmount: 0 }))], orderId: order.id, createdById: actorUserId(actor) } });
  auditChange(uow, actor, "OrderChange", row.id, "orderChange.proposed", { difference }, { toStatus: "proposed" });
  return row;
}
async function decideOrderChange(uow, actor, input) {
  requirePermission(actor, "canManageOrders");
  const tx2 = uow.tx;
  const change = await tx2.orderChange.findUnique({ where: { id: input.changeId } });
  if (!change?.orderId) throw new DomainError(Codes.NOT_FOUND, "Change not found.");
  if (!input.approve) return transition(uow, { model: "OrderChange", id: change.id, from: ["proposed"], to: "rejected", expectedVersion: input.expectedVersion, actor, action: "orderChange.rejected", reason: str(input.reason, 500) });
  const order = await lockRow(tx2, "Order", change.orderId);
  const lines = change.linesJson ?? [];
  const diff = change.differenceAmount ?? 0;
  if (order.totalAmount + diff < order.paidAmount - order.refundedAmount) throw new DomainError(Codes.GUARD_FAILED, "This change takes the order below what is already paid; refund first.");
  for (const l of lines) await tx2.orderLine.create({ data: { kind: l.kind, name: l.name, sku: l.sku, quantity: l.quantity, unitAmount: l.unitAmount, taxAmount: l.taxAmount, totalAmount: l.totalAmount, warrantyMonths: l.warrantyMonths, snapshot: l.snapshot, productId: l.productId, orderId: order.id } });
  const added = lines.filter((l) => l.productId && l.kind === "product").map((l) => ({ productId: l.productId, quantity: l.quantity }));
  const newRes = added.length && !order.pickedAt ? await reserveLines(tx2, added, order.branchId, { refType: "OrderChange", refId: change.id, userId: actorUserId(actor) }) : [];
  const subtotalDelta = lines.filter((l) => l.totalAmount > 0).reduce((s, l) => s + l.totalAmount, 0);
  const discountDelta = -lines.filter((l) => l.totalAmount < 0).reduce((s, l) => s + l.totalAmount, 0);
  const taxDelta = lines.reduce((s, l) => s + (l.taxAmount ?? 0), 0);
  await tx2.order.update({ where: { id: order.id }, data: { totalAmount: { increment: diff }, subtotalAmount: { increment: subtotalDelta }, discountAmount: { increment: discountDelta }, taxAmount: { increment: taxDelta }, reservations: [...order.reservations ?? [], ...newRes] } });
  if (order.planId && diff !== 0) {
    const last = await tx2.installment.findFirst({ where: { planId: order.planId, status: { in: ["scheduled", "due", "partially_paid", "overdue"] } }, orderBy: { sequence: "desc" } });
    if (last && last.amount + diff >= last.paidAmount && last.amount + diff > 0) await tx2.installment.update({ where: { id: last.id }, data: { amount: last.amount + diff, version: { increment: 1 } } });
    else if (diff > 0) {
      const top = await tx2.installment.aggregate({ where: { planId: order.planId }, _max: { sequence: true } });
      await tx2.installment.create({ data: { planId: order.planId, sequence: (top._max.sequence ?? 0) + 1, label: "Order change", amount: diff, dueDate: uow.now, trigger: "date", status: "due" } });
    } else throw new DomainError(Codes.GUARD_FAILED, "The plan has no unpaid instalment large enough to take this reduction.");
    await tx2.paymentPlan.update({ where: { id: order.planId }, data: { totalAmount: { increment: diff }, version: { increment: 1 } } });
  }
  const approved = await transition(uow, { model: "OrderChange", id: change.id, from: ["proposed"], to: diff > 0 ? "approved" : "applied", expectedVersion: input.expectedVersion, actor, action: diff > 0 ? "orderChange.approved" : "orderChange.applied" });
  let sessionCode = null;
  if (diff > 0) {
    const s = await openSession(uow, { code: "bank_transfer", amount: diff, currencyCode: order.currencyCode, purpose: "order_change", description: `${order.number} change`, target: { orderId: order.id, orderChangeId: change.id, customerId: order.customerId } });
    await tx2.paymentSession.update({ where: { id: s.id }, data: { providerId: null } });
    sessionCode = s.publicCode;
  }
  return { ...approved, sessionCode };
}
async function returnOrderLines(uow, actor, input) {
  requirePermission(actor, "canIssueRefunds");
  const tx2 = uow.tx;
  const settings = await getSettings(tx2);
  const order = await lockRow(tx2, "Order", input.orderId);
  if (!["delivered", "completed", "closed"].includes(order.status)) throw new DomainError(Codes.GUARD_FAILED, "Only delivered items are returned.");
  if (order.deliveredAt && uow.now.getTime() > addDays(new Date(order.deliveredAt), settings.returnWindowDays).getTime()) throw new DomainError(Codes.EXPIRED, `The ${settings.returnWindowDays}-day return window has passed.`);
  const location = await tx2.stockLocation.findUnique({ where: { id: input.locationId } });
  if (!location) throw new DomainError(Codes.INVALID_INPUT, "Pick where the items go back.");
  let amount = 0;
  for (const r of input.lines) {
    const line = await tx2.orderLine.findFirst({ where: { id: r.orderLineId, orderId: order.id } });
    if (!line?.productId) throw new DomainError(Codes.INVALID_INPUT, "Pick product lines from this order.");
    const qty2 = int(r.quantity, "Quantity", { min: 1, max: line.quantity });
    if (line.returnedQuantity + qty2 > line.quantity) throw new DomainError(Codes.INVALID_INPUT, `Only ${line.quantity - line.returnedQuantity} of ${line.name} can come back.`);
    await tx2.orderLine.update({ where: { id: line.id }, data: { returnedQuantity: { increment: qty2 } } });
    for (const unit of await stockUnits(tx2, line.productId, qty2)) await returnToStock(tx2, unit.productId, location.id, unit.quantity, { refType: "Order", refId: order.id, userId: actorUserId(actor), reason: `Return: ${input.reason}` });
    const lineGross = line.totalAmount + (settings.taxInclusive ? 0 : line.taxAmount);
    amount += Math.floor(lineGross * qty2 / line.quantity);
  }
  if (order.discountAmount > 0 && order.subtotalAmount > 0) amount -= Math.floor(amount * order.discountAmount / order.subtotalAmount);
  amount = Math.min(amount, order.paidAmount - order.refundedAmount);
  let left = amount;
  const payments = await tx2.payment.findMany({ where: { orderId: order.id, status: { in: ["verified", "captured", "partially_refunded"] } }, orderBy: { createdAt: "desc" } });
  for (const p of payments) {
    if (left <= 0) break;
    const take = Math.min(left, p.amount - p.refundedAmount);
    if (take <= 0) continue;
    await refund(uow, actor, { paymentId: p.id, amount: take, reason: `Return: ${str(input.reason, 300)}`, payoutReference: input.payoutReference, idempotencyKey: `${input.idempotencyKey}:${p.id}` });
    left -= take;
  }
  auditChange(uow, actor, "Order", order.id, "order.returned", { lines: input.lines, refundAmount: amount - left });
  return { orderId: order.id, refundAmount: amount - left };
}
async function issueInvoice(uow, actor, input) {
  requirePermission(actor, "canManageOrders", "canManagePayments");
  const tx2 = uow.tx;
  const order = await tx2.order.findUnique({ where: { id: input.orderId }, include: { lines: true } });
  if (!order || order.status === "cancelled") throw new DomainError(Codes.NOT_FOUND, "Order not found.");
  let total = order.totalAmount;
  let linesJson = order.lines.map((l) => ({ name: l.name, quantity: l.quantity, unitAmount: l.unitAmount, taxAmount: l.taxAmount, totalAmount: l.totalAmount }));
  if (input.installmentId) {
    const inst2 = await tx2.installment.findUnique({ where: { id: input.installmentId }, include: { invoice: true } });
    if (!inst2 || inst2.planId !== order.planId) throw new DomainError(Codes.INVALID_INPUT, "That instalment is not on this order\u2019s plan.");
    if (inst2.invoice && inst2.invoice.status !== "void") throw new DomainError(Codes.GUARD_FAILED, `Invoice ${inst2.invoice.number} already covers this instalment.`);
    total = inst2.amount;
    linesJson = [{ name: `${inst2.label} for order ${order.number}`, quantity: 1, unitAmount: inst2.amount, taxAmount: 0, totalAmount: inst2.amount }];
  }
  const invoice = await tx2.invoice.create({ data: { number: await nextNumber(tx2, "INV"), status: "issued", issuedAt: uow.now, dueAt: addDays(uow.now, input.dueDays ?? 14), totalAmount: total, currencyCode: order.currencyCode, linesJson, orderId: order.id, customerId: order.customerId } });
  if (input.installmentId) await tx2.installment.update({ where: { id: input.installmentId }, data: { invoiceId: invoice.id } });
  auditChange(uow, actor, "Invoice", invoice.id, "invoice.issued", { orderId: order.id, total }, { toStatus: "issued" });
  return invoice;
}
async function voidInvoice(uow, actor, input) {
  requirePermission(actor, "canManagePayments");
  return transition(uow, { model: "Invoice", id: input.invoiceId, from: ["issued"], to: "void", expectedVersion: input.expectedVersion, actor, action: "invoice.void", reason: str(input.reason, 300) });
}
async function syncInvoices(tx2, orderId) {
  const order = await tx2.order.findUnique({ where: { id: orderId }, include: { invoices: { include: { installment: true } } } });
  if (!order) return;
  for (const inv of order.invoices.filter((i) => i.status === "issued")) {
    const paid = inv.installment ? inv.installment.status === "paid" : order.paidAmount - order.refundedAmount >= order.totalAmount;
    if (paid) await tx2.invoice.update({ where: { id: inv.id }, data: { status: "paid", version: { increment: 1 } } });
  }
}
var PRE_PICK, PRE_DELIVERY, AFTER_INSTALL, STEPS;
var init_orders = __esm({
  "features/keystone/services/orders.ts"() {
    "use strict";
    init_errors();
    init_cas();
    init_actor();
    init_sequence();
    init_time();
    init_money2();
    init_settings();
    init_pricing();
    init_stock();
    init_money();
    init_payments();
    init_util();
    PRE_PICK = ["pending_payment", "confirmed"];
    PRE_DELIVERY = ["pending_payment", "confirmed", "preparing", "ready", "shipped", "out_for_install"];
    AFTER_INSTALL = ["installed", "completed", "closed", "cancelled"];
    STEPS = {
      pick: { from: ["confirmed"], to: "preparing" },
      pack: { from: ["preparing"], to: "ready" },
      ship: { from: ["ready"], to: "shipped", fulfilment: ["delivery"] },
      out_for_install: { from: ["ready"], to: "out_for_install", fulfilment: ["install"] },
      handover: { from: ["ready"], to: "delivered", fulfilment: ["pickup"] },
      deliver: { from: ["shipped", "out_for_install"], to: "delivered" },
      complete: { from: ["delivered"], to: "completed", fulfilment: ["delivery", "pickup", "service"] },
      close: { from: ["completed"], to: "closed" }
    };
  }
});

// features/keystone/services/tickets.ts
var tickets_exports = {};
__export(tickets_exports, {
  CATEGORIES: () => CATEGORIES,
  addTicketNote: () => addTicketNote,
  onServiceQuoteAccepted: () => onServiceQuoteAccepted,
  openTicket: () => openTicket,
  transitionTicket: () => transitionTicket
});
async function openTicket(uow, actor, input) {
  const tx2 = uow.tx;
  const settings = await getSettings(tx2);
  const system = input.systemId ? await tx2.installedSystem.findUnique({ where: { id: input.systemId }, include: { warranties: true, subscriptions: { include: { plan: true } } } }) : null;
  const customerId2 = system?.customerId ?? input.customerId ?? null;
  if (!customerId2) throw new DomainError(Codes.INVALID_INPUT, "A ticket needs a customer or a system.");
  const category = oneOf(input.category, CATEGORIES, "Problem");
  const description = str(input.description, 4e3);
  if (description.length < 3) throw new DomainError(Codes.INVALID_INPUT, "Describe the problem.");
  const urgent = input.severity === "urgent" || ["smell", "leak"].includes(category);
  const priority = system?.subscriptions.some((s) => s.status === "active" && s.plan?.priorityResponse);
  const days = urgent || priority ? Math.max(1, Math.ceil(settings.serviceResponseTargetDays / 2)) : settings.serviceResponseTargetDays;
  const cover = system ? coverFor(system.warranties, category, uow.now) : null;
  const ticket = await tx2.serviceTicket.create({
    data: {
      number: await nextNumber(tx2, "T"),
      status: "open",
      channel: oneOf(input.channel, ["portal", "public_form", "phone", "follow_up"], "Channel"),
      category,
      severity: urgent ? "urgent" : "normal",
      description,
      callbackPhone: normPhone(input.callbackPhone),
      responseDueAt: addWorkingDays(uow.now, days),
      warrantyDecision: "pending",
      warrantyNote: cover ? cover.reason : "No installed system linked",
      systemId: system?.id ?? null,
      customerId: customerId2
    }
  });
  if (input.mediaIds?.length) await tx2.media.updateMany({ where: { id: { in: input.mediaIds.slice(0, 10) }, ticketId: null, visitId: null }, data: { ticketId: ticket.id } });
  await tx2.ticketEvent.create({ data: { type: "status", body: `Opened (${input.channel.replace("_", " ")})`, ticketId: ticket.id, userId: actorUserId(actor), isCustomerVisible: true } });
  auditChange(uow, actor, "ServiceTicket", ticket.id, "ticket.opened", { number: ticket.number, category }, { toStatus: "open" });
  uow.emit("ticket.opened", "ServiceTicket", ticket.id, { number: ticket.number, category, severity: ticket.severity });
  return ticket;
}
async function transitionTicket(uow, actor, input) {
  requirePermission(actor, "canManageTickets");
  const tx2 = uow.tx;
  const t = await lockRow(tx2, "ServiceTicket", input.ticketId);
  const reason = str(input.reason, 2e3);
  if (input.action === "warranty") return decideWarranty(uow, actor, { ...input, ticket: t });
  if (input.action === "assign") {
    const user = input.assignedToId ? await tx2.user.findUnique({ where: { id: input.assignedToId }, include: { role: true } }) : null;
    if (input.assignedToId && !user?.isActive) throw new DomainError(Codes.INVALID_INPUT, "Pick an active staff member.");
    await tx2.serviceTicket.update({ where: { id: t.id }, data: { assignedToId: user?.id ?? null, version: { increment: 1 } } });
    auditChange(uow, actor, "ServiceTicket", t.id, "ticket.assigned", { to: user?.id ?? null });
    return tx2.serviceTicket.findUnique({ where: { id: t.id } });
  }
  const move2 = MOVES[input.action];
  if (!move2) throw new DomainError(Codes.INVALID_INPUT, "Unknown ticket move.");
  if (move2.reason && !reason) throw new DomainError(Codes.INVALID_INPUT, input.action.includes("resolve") ? "Say what fixed it." : "Give a reason.");
  if (input.action === "start" && t.status === "awaiting_customer_approval") {
    const settings = await getSettings(tx2);
    const q = await tx2.quote.findFirst({ where: { ticketId: t.id, kind: "service", status: "accepted" }, orderBy: { createdAt: "desc" }, include: { order: true } });
    if (!q) throw new DomainError(Codes.GUARD_FAILED, "The customer has not accepted the repair quote yet.");
    if (settings.payBeforeServiceWork && q.order && q.order.paidAmount - q.order.refundedAmount < q.order.totalAmount) throw new DomainError(Codes.GUARD_FAILED, "The repair must be paid before work starts.");
  }
  if (input.action === "reopen" && t.resolvedAt && uow.now.getTime() > addDays(new Date(t.resolvedAt), 14).getTime()) throw new DomainError(Codes.EXPIRED, "Tickets can be reopened within 14 days of being resolved. Open a new one.");
  if (input.action === "resolve" && t.warrantyDecision === "pending" && t.systemId) throw new DomainError(Codes.GUARD_FAILED, "Record the warranty decision first.");
  const data = { firstResponseAt: t.firstResponseAt ?? uow.now };
  if (["resolve", "phone_resolved"].includes(input.action)) Object.assign(data, { resolvedAt: uow.now, resolution: reason, customerConfirmed: Boolean(input.customerConfirmed) });
  if (input.action === "close") data.closedAt = uow.now;
  if (input.action === "reopen") Object.assign(data, { resolvedAt: null, closedAt: null });
  const out = await transition(uow, { model: "ServiceTicket", id: t.id, from: move2.from, to: move2.to, expectedVersion: input.expectedVersion, actor, action: `ticket.${move2.to}`, reason, data });
  await tx2.ticketEvent.create({ data: { type: "status", body: `${move2.to.replaceAll("_", " ")}${reason ? `: ${reason}` : ""}`, ticketId: t.id, userId: actorUserId(actor), isCustomerVisible: true } });
  if (["resolved", "phone_resolved"].includes(move2.to)) {
    uow.emit("ticket.resolved", "ServiceTicket", t.id, { number: t.number, resolution: reason });
    if (t.systemId) {
      const s = await tx2.installedSystem.findUnique({ where: { id: t.systemId } });
      if (s && ["not_working", "underperforming"].includes(s.status)) await transition(uow, { model: "InstalledSystem", id: s.id, from: [s.status], to: "active", actor: systemActor("tickets"), action: "system.active", reason: `Ticket ${t.number} resolved`, data: { lastCheckResult: "working", lastCheckedAt: uow.now } });
    }
  }
  if (move2.to === "reopened") await transition(uow, { model: "ServiceTicket", id: t.id, from: ["reopened"], to: "triaged", actor, action: "ticket.triaged" });
  return move2.to === "reopened" ? tx2.serviceTicket.findUnique({ where: { id: t.id } }) : out;
}
async function decideWarranty(uow, actor, input) {
  const tx2 = uow.tx;
  const decision = oneOf(input.warrantyDecision, ["covered", "not_covered", "goodwill"], "Warranty decision");
  const t = input.ticket;
  if (["resolved", "closed", "cancelled"].includes(t.status)) throw new DomainError(Codes.INVALID_TRANSITION, "This ticket is closed.", { currentStatus: t.status });
  if (decision === "covered") {
    const system = t.systemId ? await tx2.installedSystem.findUnique({ where: { id: t.systemId }, include: { warranties: true } }) : null;
    const cover = system ? coverFor(system.warranties, t.category, uow.now) : null;
    if (!cover?.covered) throw new DomainError(Codes.GUARD_FAILED, `Not under warranty: ${cover?.reason ?? "no system linked"}. Use not covered or goodwill.`);
  }
  await tx2.serviceTicket.update({ where: { id: t.id }, data: { warrantyDecision: decision, warrantyNote: str(input.reason, 1e3), partReplaced: str(input.partReplaced, 200), supplierClaim: Boolean(input.supplierClaim), version: { increment: 1 }, firstResponseAt: t.firstResponseAt ?? uow.now } });
  await tx2.ticketEvent.create({ data: { type: "note", body: `Warranty: ${decision.replace("_", " ")}${input.reason ? `. ${input.reason}` : ""}`, ticketId: t.id, userId: actorUserId(actor), isCustomerVisible: true } });
  auditChange(uow, actor, "ServiceTicket", t.id, "ticket.warranty_decision", { decision, supplierClaim: Boolean(input.supplierClaim) }, { reason: input.reason });
  return tx2.serviceTicket.findUnique({ where: { id: t.id } });
}
async function addTicketNote(uow, actor, input) {
  const tx2 = uow.tx;
  const t = await tx2.serviceTicket.findUnique({ where: { id: input.ticketId } });
  if (!t) throw new DomainError(Codes.NOT_FOUND, "Ticket not found.");
  const isCustomer = actor.kind === "user" && actor.customerId === t.customerId && !actor.permissions.has("canManageTickets");
  if (!isCustomer) requirePermission(actor, "canManageTickets");
  const body = str(input.body, 4e3);
  if (!body) throw new DomainError(Codes.INVALID_INPUT, "Write something.");
  return tx2.ticketEvent.create({ data: { type: isCustomer ? "customer_message" : "note", body, ticketId: t.id, userId: actorUserId(actor), isCustomerVisible: isCustomer || Boolean(input.isCustomerVisible) } });
}
async function onServiceQuoteAccepted(uow, actor, quote, option2) {
  const tx2 = uow.tx;
  const settings = await getSettings(tx2);
  const { createOrderFromLines: createOrderFromLines2 } = await Promise.resolve().then(() => (init_orders(), orders_exports));
  const order = await createOrderFromLines2(uow, actor, {
    channel: "staff",
    customerId: quote.customerId,
    siteId: quote.siteId,
    quoteId: quote.id,
    fulfilment: "service",
    lines: option2.lines.filter((l) => l.totalAmount !== 0).map((l) => ({ kind: l.kind, productId: l.productId, name: l.description, sku: l.snapshot?.sku ?? "", quantity: l.quantity ?? 1, unitAmount: l.unitAmount, taxable: Boolean(l.snapshot?.taxable ?? true), warrantyMonths: Number(l.snapshot?.warrantyMonths ?? 0), requiresInstallation: false, snapshot: l.snapshot ?? {}, taxAmount: l.taxAmount, totalAmount: l.totalAmount })),
    fixedTotals: { subtotalAmount: option2.subtotalAmount, discountAmount: option2.discountAmount, taxAmount: option2.taxAmount, totalAmount: option2.totalAmount }
  });
  const session = order.totalAmount > 0 ? await openSession(uow, { code: "bank_transfer", amount: order.totalAmount, currencyCode: order.currencyCode, purpose: "service", description: `Repair ${order.number}`, target: { orderId: order.id, ticketId: quote.ticketId, quoteId: quote.id, customerId: order.customerId } }) : null;
  if (session) await tx2.paymentSession.update({ where: { id: session.id }, data: { providerId: null } });
  if (!settings.payBeforeServiceWork || order.totalAmount === 0) await transition(uow, { model: "Order", id: order.id, from: ["pending_payment"], to: "confirmed", actor: systemActor("tickets"), action: "order.confirmed", data: { confirmedAt: uow.now } });
  if (quote.ticketId) {
    const t = await tx2.serviceTicket.findUnique({ where: { id: quote.ticketId } });
    if (t?.status === "awaiting_customer_approval" && !settings.payBeforeServiceWork) await transition(uow, { model: "ServiceTicket", id: t.id, from: ["awaiting_customer_approval"], to: "in_progress", actor: systemActor("tickets"), action: "ticket.in_progress", reason: "Repair quote accepted" });
    await tx2.ticketEvent.create({ data: { type: "status", body: "Repair quote accepted", ticketId: quote.ticketId, isCustomerVisible: true } });
  }
  return { quoteId: quote.id, orderId: order.id, orderNumber: order.number, orderCode: order.publicCode, sessionCode: session?.publicCode ?? null, amount: order.totalAmount, currencyCode: order.currencyCode };
}
var CATEGORIES, MOVES;
var init_tickets = __esm({
  "features/keystone/services/tickets.ts"() {
    "use strict";
    init_errors();
    init_cas();
    init_actor();
    init_sequence();
    init_time();
    init_settings();
    init_systems();
    init_money();
    init_util();
    CATEGORIES = ["no_gas", "low_pressure", "smell", "leak", "stove_fault", "slurry_overflow", "other"];
    MOVES = {
      triage: { from: ["open", "reopened"], to: "triaged" },
      phone_resolved: { from: ["open", "triaged", "reopened"], to: "phone_resolved", reason: true },
      start: { from: ["triaged", "visit_scheduled", "awaiting_customer_approval", "reopened"], to: "in_progress" },
      resolve: { from: ["in_progress", "visit_scheduled", "triaged"], to: "resolved", reason: true },
      reopen: { from: ["resolved", "phone_resolved"], to: "reopened", reason: true },
      close: { from: ["resolved", "phone_resolved"], to: "closed" },
      cancel: { from: ["open", "triaged", "visit_scheduled", "awaiting_customer_approval", "reopened"], to: "cancelled", reason: true }
    };
  }
});

// features/keystone/services/systems.ts
var systems_exports = {};
__export(systems_exports, {
  CATEGORY_COMPONENT: () => CATEGORY_COMPONENT,
  commissionSystem: () => commissionSystem,
  coverFor: () => coverFor,
  recordReading: () => recordReading,
  scheduleNextYearly: () => scheduleNextYearly,
  setPrepTask: () => setPrepTask,
  setSystemStatus: () => setSystemStatus,
  transitionInstallation: () => transitionInstallation,
  voidWarranty: () => voidWarranty
});
async function transitionInstallation(uow, actor, input) {
  requirePermission(actor, "canManageVisits", "canManageOrders");
  const tx2 = uow.tx;
  const move2 = MOVES2[input.action];
  if (!move2) throw new DomainError(Codes.INVALID_INPUT, "Unknown installation move.");
  const reason = str(input.reason, 500);
  if (move2.reason && !reason) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
  const inst2 = await tx2.installation.findUnique({ where: { id: input.installationId }, include: { prepTasks: true } });
  if (!inst2) throw new DomainError(Codes.NOT_FOUND, "Installation not found.");
  if (input.action === "ready") {
    const open = inst2.prepTasks.filter((t) => t.isRequired && t.status === "pending");
    if (open.length && !reason) throw new DomainError(Codes.GUARD_FAILED, `${open.length} required get-ready item(s) are not done. Override with a reason.`, { problems: open.map((t) => t.prompt) });
    return transition(uow, { model: "Installation", id: inst2.id, from: move2.from, to: move2.to, expectedVersion: input.expectedVersion, actor, action: open.length ? "installation.ready_override" : "installation.ready", reason, data: open.length ? { overrideReason: reason } : {} });
  }
  if (input.action === "resume") {
    const back = inst2.heldFrom || "ready_to_schedule";
    return transition(uow, { model: "Installation", id: inst2.id, from: move2.from, to: back, expectedVersion: input.expectedVersion, actor, action: "installation.resumed", data: { holdReason: "", heldFrom: "" } });
  }
  const out = await transition(uow, { model: "Installation", id: inst2.id, from: move2.from, to: move2.to, expectedVersion: input.expectedVersion, actor, action: `installation.${move2.to}`, reason, data: move2.to === "on_hold" ? { holdReason: reason, heldFrom: inst2.status } : {} });
  if (move2.to === "cancelled" || move2.to === "on_hold") {
    const visits = await tx2.visit.findMany({ where: { installationId: inst2.id, status: { in: ["scheduled", "rescheduled", "requested"] } } });
    for (const v of visits) {
      await transition(uow, { model: "Visit", id: v.id, from: [v.status], to: "cancelled", actor, action: "visit.cancelled", reason: `Installation ${move2.to === "on_hold" ? "on hold" : "cancelled"}: ${reason}`, data: { cancelReason: reason, cancelledBy: "company" } });
      await freeSlots(tx2, v.id);
    }
  }
  return out;
}
async function setPrepTask(uow, actor, input) {
  const tx2 = uow.tx;
  const task = await tx2.sitePrepTask.findUnique({ where: { id: input.taskId }, include: { installation: true } });
  if (!task?.installation) throw new DomainError(Codes.NOT_FOUND, "Item not found.");
  if (input.by === "customer") {
    if (actor.kind !== "user" || !actor.customerId || actor.customerId !== task.installation.customerId) throw new DomainError(Codes.NOT_FOUND, "Item not found.");
    if (input.status === "waived") throw new DomainError(Codes.NOT_AUTHORIZED, "Only staff can waive an item.");
  } else requirePermission(actor, "canManageVisits", "canManageOrders");
  if (["commissioned", "cancelled", "installed"].includes(task.installation.status)) throw new DomainError(Codes.GUARD_FAILED, "This installation is past the get-ready stage.");
  const status2 = oneOf(input.status, ["done", "pending", "waived"], "Status");
  await transition(uow, { model: "SitePrepTask", id: task.id, from: ["pending", "done", "waived"].filter((s) => s !== status2), to: status2, actor, action: `prep.${status2}`, reason: str(input.note, 500), data: { doneAt: status2 === "pending" ? null : uow.now, doneBy: status2 === "pending" ? "" : input.by, note: str(input.note, 500) } });
  const open = await tx2.sitePrepTask.count({ where: { installationId: task.installation.id, isRequired: true, status: "pending" } });
  const inst2 = task.installation;
  if (!open && inst2.status === "awaiting_site_prep") await transition(uow, { model: "Installation", id: inst2.id, from: ["awaiting_site_prep"], to: "ready_to_schedule", actor: systemActor("site-prep"), action: "installation.ready" });
  if (open && inst2.status === "ready_to_schedule" && !inst2.overrideReason) await transition(uow, { model: "Installation", id: inst2.id, from: ["ready_to_schedule"], to: "awaiting_site_prep", actor: systemActor("site-prep"), action: "installation.awaiting_site_prep" });
  return tx2.sitePrepTask.findUnique({ where: { id: task.id } });
}
async function commissionSystem(uow, actor, input) {
  requirePermission(actor, "canDoFieldWork", "canManageVisits");
  const tx2 = uow.tx;
  const settings = await getSettings(tx2);
  const visit = await lockRow(tx2, "Visit", input.visitId);
  if (actor.kind === "user" && !actor.permissions.has("canManageVisits")) {
    const onCrew2 = await tx2.visit.count({ where: { id: visit.id, technicians: { some: { id: actor.userId } } } });
    if (!onCrew2) throw new DomainError(Codes.NOT_AUTHORIZED, "You are not on this visit.");
  }
  if (!["commissioning", "install"].includes(visit.type) || !visit.installationId) throw new DomainError(Codes.GUARD_FAILED, "Commissioning is done on an install or commissioning visit.");
  const training = (input.training ?? []).filter((t) => str(t.traineeName, 120));
  if (!training.length || training.some((t) => !Array.isArray(t.topics) || !t.topics.length)) throw new DomainError(Codes.GUARD_FAILED, "Record who was trained and on which topics.");
  const signedName = str(input.signedName, 120);
  const signature = str(input.signature, 2e5);
  if (!signedName || signature.length < 20) throw new DomainError(Codes.GUARD_FAILED, "The customer must sign.");
  const inst2 = await lockRow(tx2, "Installation", visit.installationId);
  if (inst2.status === "commissioned" || inst2.systemId) throw new DomainError(Codes.INVALID_TRANSITION, "This system is already commissioned.", { currentStatus: "commissioned" });
  const { checklistFor: checklistFor2 } = await Promise.resolve().then(() => (init_visits(), visits_exports));
  const template = await checklistFor2(tx2, { type: "commissioning", siteId: visit.siteId, installationId: null });
  const byId = new Map((input.answers ?? []).map((a) => [a.itemId, a.value]));
  const items = (template?.items ?? []).map((i) => ({ itemId: i.id, prompt: i.prompt, isRequired: i.isRequired, value: byId.get(i.id) ?? null }));
  const missing = items.filter((i) => i.isRequired && (i.value === null || i.value === ""));
  if (missing.length) throw new DomainError(Codes.GUARD_FAILED, `Answer the required items: ${missing.slice(0, 5).map((m) => m.prompt).join("; ")}.`, { problems: missing.map((m) => m.prompt) });
  await transition(uow, { model: "Visit", id: visit.id, from: ["on_site"], to: "completed", expectedVersion: input.expectedVersion, actor, action: "visit.completed", data: { outcome: "commissioned", checkOutAt: uow.now, signedName, customerSignature: signature, notes: str(input.notes, 4e3), checklistAnswers: { templateId: template?.id ?? null, items } } });
  if (["scheduled", "in_progress"].includes(inst2.status)) await transition(uow, { model: "Installation", id: inst2.id, from: [inst2.status], to: "installed", actor, action: "installation.installed" });
  const order = inst2.orderId ? await tx2.order.findUnique({ where: { id: inst2.orderId }, include: { lines: true } }) : null;
  const product = inst2.productId ? await tx2.product.findUnique({ where: { id: inst2.productId }, include: { digesterSpec: true } }) : null;
  let unit = order ? await tx2.serializedUnit.findFirst({ where: { orderId: order.id, productId: inst2.productId ?? void 0, installedSystem: null } }) : null;
  if (input.serialNumber) {
    unit = await tx2.serializedUnit.findUnique({ where: { serialNumber: str(input.serialNumber, 80) }, include: { installedSystem: true } });
    if (!unit || unit.installedSystem) throw new DomainError(Codes.INVALID_INPUT, "That serial number is unknown or already installed.");
  }
  const system = await tx2.installedSystem.create({
    data: { number: await nextNumber(tx2, "SYS"), publicCode: publicCode("S"), status: "commissioned", installedAt: uow.now, commissionedAt: uow.now, lastCheckedAt: uow.now, lastCheckResult: "working", customerId: inst2.customerId, siteId: inst2.siteId, productId: inst2.productId, serializedUnitId: unit?.id ?? null, orderId: order?.id ?? null }
  });
  if (unit) await tx2.serializedUnit.update({ where: { id: unit.id }, data: { status: "installed" } });
  await transition(uow, { model: "Installation", id: inst2.id, from: ["installed"], to: "commissioned", actor, action: "installation.commissioned", data: { systemId: system.id } });
  await tx2.visit.update({ where: { id: visit.id }, data: { systemId: system.id } });
  for (const t of training) await tx2.trainingRecord.create({ data: { traineeName: str(t.traineeName, 120), relationToOwner: str(t.relationToOwner, 80), topics: t.topics.map((x) => str(x, 80)).filter(Boolean), language: str(t.language, 10) || "en", at: uow.now, visitId: visit.id, systemId: system.id } });
  const spec = product?.digesterSpec;
  const reactor = spec?.reactorWarrantyMonths ?? product?.warrantyMonths ?? 12;
  const parts = spec?.partsWarrantyMonths ?? 12;
  const appliances = Math.max(parts, ...(order?.lines ?? []).filter((l) => l.kind === "product" && l.productId !== inst2.productId).map((l) => l.warrantyMonths || 0));
  const rows = [["reactor", reactor], ["gas_line", parts], ["appliances", appliances], ["workmanship", 12]];
  for (const [component, months] of rows) await tx2.warrantyCoverage.create({ data: { component, startsAt: uow.now, endsAt: addMonths(uow.now, months), terms: `${months} months from commissioning`, systemId: system.id } });
  const days = settings.followUpScheduleDays;
  for (const d of days) await tx2.visit.create({ data: { number: await nextNumber(tx2, "V"), type: "follow_up", status: "requested", dueAt: addDays(uow.now, d), publicCode: publicCode("V"), customerId: inst2.customerId, siteId: inst2.siteId, systemId: system.id, notes: d <= 7 ? "Check-up call" : d >= 365 ? "Yearly functionality check" : `Day ${d} check` } });
  await tx2.installedSystem.update({ where: { id: system.id }, data: { nextCheckDueAt: addDays(uow.now, days[0] ?? 7) } });
  if (input.reading) await recordReading(uow, actor, { ...input.reading, systemId: system.id, visitId: visit.id, source: "technician", working: input.reading.working ?? true });
  if (order) {
    await triggerMilestones(uow, order.id, "on_commissioning");
    if (["installed", "delivered", "out_for_install", "confirmed", "preparing", "ready"].includes(order.status)) await transition(uow, { model: "Order", id: order.id, from: [order.status], to: "completed", actor: systemActor("commissioning"), action: "order.completed", data: { completedAt: uow.now } });
    await accrueCommission(uow, order);
    if (order.referralId) {
      const r = await tx2.referral.findUnique({ where: { id: order.referralId } });
      if (r?.status === "pending") await transition(uow, { model: "Referral", id: r.id, from: ["pending"], to: "qualified", actor: systemActor("commissioning"), action: "referral.qualified", data: { qualifiedAt: uow.now } });
    } else {
      const lead = order.quoteId ? await tx2.lead.findFirst({ where: { quotes: { some: { id: order.quoteId } } }, select: { referralId: true } }) : null;
      if (lead?.referralId) {
        const r = await tx2.referral.findUnique({ where: { id: lead.referralId } });
        if (r?.status === "pending") {
          await tx2.order.update({ where: { id: order.id }, data: { referralId: r.id } });
          await transition(uow, { model: "Referral", id: r.id, from: ["pending"], to: "qualified", actor: systemActor("commissioning"), action: "referral.qualified", data: { qualifiedAt: uow.now } });
        }
      }
    }
    await tx2.incentiveApplication.updateMany({ where: { orderId: order.id, status: "draft", treatment: "paid_to_customer_later" }, data: { notes: "Ready to file: system commissioned" } });
  }
  auditChange(uow, actor, "InstalledSystem", system.id, "system.commissioned", { number: system.number, installationId: inst2.id }, { toStatus: "commissioned" });
  uow.emit("system.commissioned", "InstalledSystem", system.id, { number: system.number, publicCode: system.publicCode, orderId: order?.id ?? null });
  return system;
}
async function accrueCommission(uow, order) {
  if (!order.salesAgentId) return;
  const tx2 = uow.tx;
  const exists = await tx2.commission.count({ where: { orderId: order.id } });
  if (exists) return;
  const rule = await tx2.commissionRule.findFirst({ where: { isActive: true }, orderBy: { createdAt: "asc" } });
  if (!rule) return;
  const amount = rule.type === "percent_of_order" ? percentOf(order.totalAmount, rule.value) : Math.max(0, Number.parseInt(rule.value, 10) || 0);
  if (amount <= 0) return;
  const row = await tx2.commission.create({ data: { status: "accrued", basisAmount: order.totalAmount, amount, currencyCode: order.currencyCode, rule: { id: rule.id, name: rule.name, type: rule.type, value: rule.value }, agentId: order.salesAgentId, orderId: order.id } });
  auditChange(uow, systemActor("commissioning"), "Commission", row.id, "commission.accrued", { amount }, { toStatus: "accrued" });
}
async function recordReading(uow, actor, input) {
  const tx2 = uow.tx;
  const system = await lockRow(tx2, "InstalledSystem", input.systemId);
  const source = oneOf(input.source ?? "call", ["customer", "technician", "call", "meter"], "Source");
  const working = !(input.working === false || ["no", "false", "0"].includes(String(input.working ?? "").toLowerCase()));
  const at = input.at ? new Date(input.at) : uow.now;
  const reading = await tx2.systemReading.create({
    data: { systemId: system.id, visitId: input.visitId ?? null, source, working, at, cookingHours: input.cookingHours ? dec(input.cookingHours, "Cooking hours") : null, pressureKpa: input.pressureKpa ? dec(input.pressureKpa, "Pressure") : null, feedKg: input.feedKg ? dec(input.feedKg, "Feed") : null, waterL: input.waterL ? dec(input.waterL, "Water") : null, slurryUsed: Boolean(input.slurryUsed), problem: str(input.problem, 1e3), recordedById: actorUserId(actor) }
  });
  const low = working && input.cookingHours !== void 0 && Number(input.cookingHours) < 1;
  const next = !working ? "not_working" : low ? "underperforming" : "active";
  await tx2.installedSystem.update({ where: { id: system.id }, data: { lastCheckedAt: at, lastCheckResult: next } });
  if (!["inactive", "decommissioned"].includes(system.status) && system.status !== next) {
    await transition(uow, { model: "InstalledSystem", id: system.id, from: [system.status], to: next, actor, action: `system.${next}`, reason: str(input.problem, 300) });
  }
  if (!working) {
    const open = await tx2.serviceTicket.count({ where: { systemId: system.id, status: { notIn: ["resolved", "closed", "cancelled", "phone_resolved"] } } });
    if (!open) {
      const { openTicket: openTicket2 } = await Promise.resolve().then(() => (init_tickets(), tickets_exports));
      await openTicket2(uow, systemActor("follow-up"), { systemId: system.id, customerId: system.customerId, channel: "follow_up", category: "no_gas", description: str(input.problem, 2e3) || "Follow-up found the system not working." });
    }
  }
  const nextVisit = await tx2.visit.findFirst({ where: { systemId: system.id, type: "follow_up", status: { in: ["requested", "scheduled"] } }, orderBy: { dueAt: "asc" } });
  await tx2.installedSystem.update({ where: { id: system.id }, data: { nextCheckDueAt: nextVisit?.dueAt ?? nextVisit?.windowStart ?? null } });
  return reading;
}
async function scheduleNextYearly(uow, visit) {
  if (!visit.systemId) return;
  const tx2 = uow.tx;
  const system = await tx2.installedSystem.findUnique({ where: { id: visit.systemId } });
  if (!system?.commissionedAt) return;
  const due = visit.dueAt ?? uow.now;
  const ageDays = (due.getTime() - system.commissionedAt.getTime()) / 864e5;
  if (ageDays < 300) return;
  const open = await tx2.visit.count({ where: { systemId: system.id, type: "follow_up", status: { in: ["requested", "scheduled"] }, dueAt: { gt: due } } });
  if (open) return;
  await tx2.visit.create({ data: { number: await nextNumber(tx2, "V"), type: "follow_up", status: "requested", dueAt: addMonths(due, 12), publicCode: publicCode("V"), customerId: visit.customerId, siteId: visit.siteId, systemId: system.id, notes: "Yearly functionality check" } });
}
async function setSystemStatus(uow, actor, input) {
  requirePermission(actor, "canManageSystems");
  const to = oneOf(input.to, ["inactive", "decommissioned", "active"], "Status");
  const reason = str(input.reason, 500);
  if (!reason) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
  const from = to === "active" ? ["inactive", "underperforming", "not_working", "commissioned"] : to === "inactive" ? ["commissioned", "active", "underperforming", "not_working"] : ["commissioned", "active", "underperforming", "not_working", "inactive"];
  return transition(uow, { model: "InstalledSystem", id: input.systemId, from, to, expectedVersion: input.expectedVersion, actor, action: `system.${to}`, reason, data: { statusReason: reason } });
}
async function voidWarranty(uow, actor, input) {
  requirePermission(actor, "canManageSystems");
  const reason = str(input.reason, 500);
  if (!reason) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
  const w = await lockRow(uow.tx, "WarrantyCoverage", input.warrantyId);
  if (w.isVoid) throw new DomainError(Codes.INVALID_TRANSITION, "Already void.");
  await uow.tx.warrantyCoverage.update({ where: { id: w.id }, data: { isVoid: true, voidReason: reason, version: { increment: 1 } } });
  auditChange(uow, actor, "WarrantyCoverage", w.id, "warranty.voided", { component: w.component }, { reason });
  return uow.tx.warrantyCoverage.findUnique({ where: { id: w.id } });
}
function coverFor(warranties, category, now) {
  const component = CATEGORY_COMPONENT[category] ?? "workmanship";
  const row = warranties.find((w) => w.component === component);
  if (!row) return { component, covered: false, reason: "No warranty on record for this part" };
  if (row.isVoid) return { component, covered: false, reason: "Warranty voided" };
  if (row.endsAt && row.endsAt.getTime() < now.getTime()) return { component, covered: false, reason: `Warranty ended ${row.endsAt.toISOString().slice(0, 10)}` };
  return { component, covered: true, reason: `Covered until ${row.endsAt?.toISOString().slice(0, 10) ?? "no end date"}` };
}
var MOVES2, CATEGORY_COMPONENT;
var init_systems = __esm({
  "features/keystone/services/systems.ts"() {
    "use strict";
    init_errors();
    init_cas();
    init_actor();
    init_sequence();
    init_time();
    init_money2();
    init_settings();
    init_money();
    init_scheduling();
    init_util();
    MOVES2 = {
      ready: { from: ["awaiting_site_prep"], to: "ready_to_schedule" },
      hold: { from: ["awaiting_site_prep", "ready_to_schedule", "scheduled", "in_progress", "installed"], to: "on_hold", reason: true },
      resume: { from: ["on_hold"], to: "" },
      cancel: { from: ["awaiting_site_prep", "ready_to_schedule", "scheduled", "on_hold"], to: "cancelled", reason: true }
    };
    CATEGORY_COMPONENT = { no_gas: "reactor", low_pressure: "gas_line", smell: "gas_line", leak: "gas_line", stove_fault: "appliances", slurry_overflow: "reactor", other: "workmanship" };
  }
});

// features/keystone/services/visits.ts
var visits_exports = {};
__export(visits_exports, {
  VISIT_TYPES: () => VISIT_TYPES2,
  addTimeOff: () => addTimeOff,
  assignVisit: () => assignVisit,
  bookSurveyForLead: () => bookSurveyForLead,
  cancelByCode: () => cancelByCode,
  cancelVisit: () => cancelVisit,
  checkInVisit: () => checkInVisit,
  checklistFor: () => checklistFor,
  completeVisit: () => completeVisit,
  logPartUsage: () => logPartUsage,
  removeTimeOff: () => removeTimeOff,
  rescheduleByCode: () => rescheduleByCode,
  saveChecklist: () => saveChecklist,
  scheduleVisit: () => scheduleVisit,
  staffCancelVisit: () => staffCancelVisit,
  startTravel: () => startTravel,
  visitByCode: () => visitByCode
});
async function checkCrew(tx2, ids) {
  const crew = [...new Set(ids)];
  if (!crew.length) throw new DomainError(Codes.INVALID_INPUT, "Assign at least one technician.");
  const users = await tx2.user.findMany({ where: { id: { in: crew }, isActive: true, role: { canDoFieldWork: true } }, select: { id: true } });
  if (users.length !== crew.length) throw new DomainError(Codes.INVALID_INPUT, "Only active field staff can be assigned to a visit.");
  return crew;
}
async function scheduleVisit(uow, actor, input) {
  requirePermission(actor, "canManageVisits");
  const tx2 = uow.tx;
  const crew = await checkCrew(tx2, input.technicianIds);
  const day = str(input.date, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new DomainError(Codes.INVALID_INPUT, "Pick a date.");
  const slotIndex = int(input.slotIndex, "Slot", { min: 0, max: 23 });
  let visit;
  if (input.visitId) {
    visit = await lockRow(tx2, "Visit", input.visitId);
    if (!["requested", "scheduled", "rescheduled", "no_access"].includes(visit.status)) throw new DomainError(Codes.INVALID_TRANSITION, "This visit can no longer be moved.", { currentStatus: visit.status });
    await freeSlots(tx2, visit.id);
  } else {
    const type = oneOf(input.type, VISIT_TYPES2, "Visit type");
    const ctx = await visitContext(tx2, input);
    visit = await tx2.visit.create({ data: { number: await nextNumber(tx2, "V"), type, status: "requested", publicCode: publicCode("V"), feeAmount: type === "survey" ? Math.max(0, input.feeAmount ?? (await getSettings(tx2)).surveyFeeAmount) : 0, notes: str(input.notes, 2e3), ...ctx } });
    auditChange(uow, actor, "Visit", visit.id, "visit.created", { type }, { toStatus: "requested" });
  }
  const window = await takeSlots(tx2, visit.id, day, slotIndex, crew);
  const moving = ["scheduled", "no_access"].includes(visit.status);
  const updated = await transition(uow, {
    model: "Visit",
    id: visit.id,
    from: ["requested", "scheduled", "rescheduled", "no_access"],
    to: "scheduled",
    expectedVersion: input.expectedVersion,
    actor,
    action: moving ? "visit.rescheduled" : "visit.scheduled",
    data: { scheduledDate: /* @__PURE__ */ new Date(`${day}T00:00:00.000Z`), slotIndex, windowStart: window.windowStart, windowEnd: window.windowEnd, publicCode: visit.publicCode ?? publicCode("V"), technicians: { set: crew.map((id) => ({ id })) } }
  });
  await onScheduled(uow, actor, updated);
  uow.emit("visit.scheduled", "Visit", visit.id, { number: updated.number, type: updated.type, windowStart: window.windowStart.toISOString(), publicCode: updated.publicCode });
  return updated;
}
async function visitContext(tx2, input) {
  if (input.leadId) {
    const l = await tx2.lead.findUnique({ where: { id: input.leadId } });
    if (!l) throw new DomainError(Codes.NOT_FOUND, "Lead not found.");
    return { leadId: l.id, customerId: l.customerId, siteId: l.siteId, branchId: l.branchId };
  }
  if (input.installationId) {
    const i = await tx2.installation.findUnique({ where: { id: input.installationId }, include: { order: true } });
    if (!i) throw new DomainError(Codes.NOT_FOUND, "Installation not found.");
    return { installationId: i.id, customerId: i.customerId, siteId: i.siteId, branchId: i.order?.branchId ?? null };
  }
  if (input.ticketId) {
    const t = await tx2.serviceTicket.findUnique({ where: { id: input.ticketId }, include: { system: true } });
    if (!t) throw new DomainError(Codes.NOT_FOUND, "Ticket not found.");
    return { ticketId: t.id, customerId: t.customerId, systemId: t.systemId, siteId: t.system?.siteId ?? null };
  }
  if (input.systemId) {
    const s = await tx2.installedSystem.findUnique({ where: { id: input.systemId } });
    if (!s) throw new DomainError(Codes.NOT_FOUND, "System not found.");
    return { systemId: s.id, customerId: s.customerId, siteId: s.siteId };
  }
  if (!input.customerId) throw new DomainError(Codes.INVALID_INPUT, "A visit belongs to a lead, an installation, a ticket, a system or a customer.");
  return { customerId: input.customerId, siteId: input.siteId ?? null };
}
async function onScheduled(uow, actor, visit) {
  const tx2 = uow.tx;
  const sys2 = systemActor("visits");
  if (visit.type === "survey" && visit.leadId) {
    const lead = await tx2.lead.findUnique({ where: { id: visit.leadId } });
    if (lead && ["new", "contacted"].includes(lead.status)) await transition(uow, { model: "Lead", id: lead.id, from: [lead.status], to: "survey_scheduled", actor: sys2, action: "lead.survey_scheduled", data: { firstContactAt: lead.firstContactAt ?? uow.now } });
  }
  if (visit.type === "install" && visit.installationId) {
    const inst2 = await tx2.installation.findUnique({ where: { id: visit.installationId } });
    if (inst2?.status === "awaiting_site_prep" && !inst2.overrideReason) throw new DomainError(Codes.GUARD_FAILED, "The get-ready checklist is not done. Tick the items or override with a reason first.");
    if (inst2 && ["ready_to_schedule", "awaiting_site_prep"].includes(inst2.status)) await transition(uow, { model: "Installation", id: inst2.id, from: [inst2.status], to: "scheduled", actor, action: "installation.scheduled", data: { targetDate: visit.scheduledDate } });
  }
  if ((visit.type === "service" || visit.type === "maintenance") && visit.ticketId) {
    const t = await tx2.serviceTicket.findUnique({ where: { id: visit.ticketId } });
    if (t && ["open", "triaged", "reopened"].includes(t.status)) await transition(uow, { model: "ServiceTicket", id: t.id, from: [t.status], to: "visit_scheduled", actor, action: "ticket.visit_scheduled", data: { firstResponseAt: t.firstResponseAt ?? uow.now } });
  }
}
async function assignVisit(uow, actor, input) {
  requirePermission(actor, "canManageVisits");
  const tx2 = uow.tx;
  const crew = await checkCrew(tx2, input.technicianIds);
  const visit = await lockRow(tx2, "Visit", input.visitId);
  if (!OPEN2.includes(visit.status)) throw new DomainError(Codes.INVALID_TRANSITION, "This visit is closed.", { currentStatus: visit.status });
  if (input.expectedVersion !== void 0 && input.expectedVersion !== null && input.expectedVersion !== visit.version) throw new DomainError(Codes.STALE_STATE, "This was changed by someone else. Reload and try again.", { currentVersion: visit.version });
  if (visit.scheduledDate && visit.slotIndex !== null) {
    await freeSlots(tx2, visit.id);
    await takeSlots(tx2, visit.id, visit.scheduledDate.toISOString().slice(0, 10), visit.slotIndex, crew);
  }
  await tx2.visit.update({ where: { id: visit.id }, data: { technicians: { set: crew.map((id) => ({ id })) }, version: { increment: 1 } } });
  auditChange(uow, actor, "Visit", visit.id, "visit.assigned", { technicianIds: crew });
  return tx2.visit.findUnique({ where: { id: visit.id } });
}
async function startTravel(uow, actor, input) {
  requirePermission(actor, "canDoFieldWork", "canManageVisits");
  await onCrew(uow.tx, actor, input.visitId);
  return transition(uow, { model: "Visit", id: input.visitId, from: ["scheduled"], to: "en_route", expectedVersion: input.expectedVersion, actor, action: "visit.en_route" });
}
async function checkInVisit(uow, actor, input) {
  requirePermission(actor, "canDoFieldWork", "canManageVisits");
  await onCrew(uow.tx, actor, input.visitId);
  const lat = input.lat ? dec(input.lat, "Latitude") : null;
  const lng = input.lng ? dec(input.lng, "Longitude") : null;
  if (lat !== null && Math.abs(Number(lat)) > 90) throw new DomainError(Codes.INVALID_INPUT, "Latitude is out of range.");
  if (lng !== null && Math.abs(Number(lng)) > 180) throw new DomainError(Codes.INVALID_INPUT, "Longitude is out of range.");
  const visit = await transition(uow, { model: "Visit", id: input.visitId, from: ["scheduled", "en_route"], to: "on_site", expectedVersion: input.expectedVersion, actor, action: "visit.on_site", data: { checkInAt: uow.now, checkInLat: lat, checkInLng: lng } });
  if (visit.installationId && visit.type === "install") {
    const inst2 = await uow.tx.installation.findUnique({ where: { id: visit.installationId } });
    if (inst2?.status === "scheduled") await transition(uow, { model: "Installation", id: inst2.id, from: ["scheduled"], to: "in_progress", actor, action: "installation.in_progress" });
  }
  if (visit.ticketId) {
    const t = await uow.tx.serviceTicket.findUnique({ where: { id: visit.ticketId } });
    if (t && ["visit_scheduled", "triaged", "open", "reopened"].includes(t.status)) await transition(uow, { model: "ServiceTicket", id: t.id, from: [t.status], to: "in_progress", actor, action: "ticket.in_progress", data: { firstResponseAt: t.firstResponseAt ?? uow.now } });
  }
  return visit;
}
async function checklistFor(tx2, visit) {
  let kind = CHECKLIST_FOR[visit.type] ?? "service";
  if (visit.type === "survey" && visit.siteId) {
    const site = await tx2.site.findUnique({ where: { id: visit.siteId } });
    if (site && ["school", "hotel", "hospital", "restaurant"].includes(site.siteType)) kind = "survey_kitchen";
  }
  if (visit.type === "install" && visit.installationId) {
    const inst2 = await tx2.installation.findUnique({ where: { id: visit.installationId }, select: { productId: true } });
    const spec = inst2?.productId ? await tx2.digesterSpec.findUnique({ where: { productId: inst2.productId }, include: { installTemplate: { include: { items: { orderBy: { sortOrder: "asc" } } } } } }) : null;
    if (spec?.installTemplate?.isActive) return spec.installTemplate;
  }
  return tx2.checklistTemplate.findFirst({ where: { kind, isActive: true }, include: { items: { orderBy: { sortOrder: "asc" } } }, orderBy: { createdAt: "asc" } });
}
async function snapshotAnswers(tx2, visit, answers) {
  const template = await checklistFor(tx2, visit);
  const byId = new Map((answers ?? []).map((a) => [a.itemId, a.value]));
  const items = template?.items ?? [];
  const snapshot = items.map((i) => ({ itemId: i.id, prompt: i.prompt, inputType: i.inputType, unit: i.unit, isRequired: i.isRequired, value: byId.has(i.id) ? byId.get(i.id) : null }));
  const missing = snapshot.filter((s) => s.isRequired && (s.value === null || s.value === void 0 || s.value === "")).map((s) => s.prompt);
  return { snapshot: { templateId: template?.id ?? null, templateName: template?.name ?? "", items: snapshot }, missing };
}
async function saveChecklist(uow, actor, input) {
  requirePermission(actor, "canDoFieldWork", "canManageVisits");
  await onCrew(uow.tx, actor, input.visitId);
  const visit = await lockRow(uow.tx, "Visit", input.visitId);
  if (!["on_site", "en_route", "scheduled"].includes(visit.status)) throw new DomainError(Codes.INVALID_TRANSITION, "This visit is closed.", { currentStatus: visit.status });
  const { snapshot } = await snapshotAnswers(uow.tx, visit, input.answers);
  await uow.tx.visit.update({ where: { id: visit.id }, data: { checklistAnswers: snapshot } });
  return { saved: snapshot.items.length };
}
async function logPartUsage(uow, actor, input) {
  requirePermission(actor, "canDoFieldWork", "canManageVisits");
  const tx2 = uow.tx;
  await onCrew(tx2, actor, input.visitId);
  const visit = await tx2.visit.findUnique({ where: { id: input.visitId } });
  if (!visit || !["on_site", "en_route", "scheduled"].includes(visit.status)) throw new DomainError(Codes.INVALID_TRANSITION, "Parts are logged on an open visit.");
  const product = await tx2.product.findUnique({ where: { id: input.productId } });
  if (!product) throw new DomainError(Codes.NOT_FOUND, "Part not found.");
  const quantity = int(input.quantity, "Quantity", { min: 1, max: 1e3 });
  const van = input.locationId ? await tx2.stockLocation.findUnique({ where: { id: input.locationId } }) : actor.kind === "user" ? await tx2.stockLocation.findFirst({ where: { technicianId: actor.userId, isActive: true } }) : null;
  if (!van) throw new DomainError(Codes.INVALID_INPUT, "Pick the stock location the part came from.");
  await consume(tx2, product.id, van.id, quantity, { refType: "Visit", refId: visit.id, userId: actorUserId(actor), reason: `Used on ${visit.number}` });
  const row = await tx2.partUsage.create({ data: { visitId: visit.id, productId: product.id, fromLocationId: van.id, quantity, unitAmount: product.priceAmount, chargeable: input.chargeable ?? false } });
  auditChange(uow, actor, "PartUsage", row.id, "visit.part_used", { productId: product.id, quantity, locationId: van.id });
  return row;
}
async function completeVisit(uow, actor, input) {
  requirePermission(actor, "canDoFieldWork", "canManageVisits");
  const tx2 = uow.tx;
  await onCrew(tx2, actor, input.visitId);
  const visit = await lockRow(tx2, "Visit", input.visitId);
  const outcome = input.outcome ?? "completed";
  if (outcome === "no_access") {
    const v = await transition(uow, { model: "Visit", id: visit.id, from: ["scheduled", "en_route", "on_site"], to: "no_access", expectedVersion: input.expectedVersion, actor, action: "visit.no_access", reason: str(input.notes || input.reason, 500) || "Nobody home", data: { outcome: "no_access", notes: str(input.notes || input.reason, 2e3), checkOutAt: uow.now } });
    await freeSlots(tx2, visit.id);
    return v;
  }
  if (visit.type === "commissioning") throw new DomainError(Codes.GUARD_FAILED, "Commissioning visits are completed with Commission system (training and signature).");
  const { snapshot, missing } = await snapshotAnswers(tx2, visit, input.answers ?? (visit.checklistAnswers?.items ?? []).map((i) => ({ itemId: i.itemId, value: i.value })));
  if (missing.length) throw new DomainError(Codes.GUARD_FAILED, `Answer the required items: ${missing.slice(0, 5).join("; ")}.`, { problems: missing });
  if (visit.type === "survey") {
    if (!input.survey) throw new DomainError(Codes.INVALID_INPUT, "Record the survey result.");
    const s = input.survey;
    const feasibility = oneOf(s.feasibility, ["feasible", "feasible_with_work", "not_feasible"], "Feasibility");
    await tx2.siteSurvey.create({ data: { visitId: visit.id, siteId: visit.siteId, feasibility, measuredFeedKgPerDay: s.measuredFeedKgPerDay ? dec(s.measuredFeedKgPerDay, "Feed") : null, waterOk: Boolean(s.waterOk), spaceOk: Boolean(s.spaceOk), soilType: str(s.soilType, 60), floodRisk: str(s.floodRisk, 60), pipeRunM: s.pipeRunM ? dec(s.pipeRunM, "Pipe run") : null, pumpNeeded: Boolean(s.pumpNeeded), extraWork: (s.extraWork ?? []).map((w) => str(w, 120)).filter(Boolean), notes: str(s.notes, 2e3), recommendedProductId: s.recommendedProductId ?? null } });
  }
  const done = await transition(uow, { model: "Visit", id: visit.id, from: ["on_site"], to: "completed", expectedVersion: input.expectedVersion, actor, action: "visit.completed", data: { outcome: "completed", notes: str(input.notes, 4e3), checklistAnswers: snapshot, checkOutAt: uow.now, signedName: str(input.signedName, 120), customerSignature: str(input.signature, 2e5) } });
  await onCompleted(uow, actor, done, input);
  uow.emit("visit.completed", "Visit", visit.id, { number: visit.number, type: visit.type });
  return done;
}
async function onCompleted(uow, actor, visit, input) {
  const tx2 = uow.tx;
  const sys2 = systemActor("visits");
  if (visit.type === "survey" && visit.leadId) {
    const lead = await tx2.lead.findUnique({ where: { id: visit.leadId } });
    if (lead && ["new", "contacted", "survey_scheduled"].includes(lead.status)) await transition(uow, { model: "Lead", id: lead.id, from: [lead.status], to: "surveyed", actor: sys2, action: "lead.surveyed" });
  }
  if (visit.type === "install" && visit.installationId) {
    const inst2 = await tx2.installation.findUnique({ where: { id: visit.installationId } });
    if (inst2 && ["in_progress", "scheduled"].includes(inst2.status)) await transition(uow, { model: "Installation", id: inst2.id, from: [inst2.status], to: "installed", actor, action: "installation.installed" });
    if (inst2?.orderId) {
      const order = await tx2.order.findUnique({ where: { id: inst2.orderId } });
      if (order && ["confirmed", "preparing", "ready", "out_for_install", "delivered"].includes(order.status)) await transition(uow, { model: "Order", id: order.id, from: [order.status], to: "installed", actor: sys2, action: "order.installed", data: { deliveredAt: order.deliveredAt ?? uow.now } });
    }
  }
  if (visit.type === "delivery" && visit.installationId) {
    const inst2 = await tx2.installation.findUnique({ where: { id: visit.installationId } });
    if (inst2?.orderId) {
      const { triggerMilestones: triggerMilestones2 } = await Promise.resolve().then(() => (init_money(), money_exports));
      await triggerMilestones2(uow, inst2.orderId, "on_delivery");
    }
  }
  if (["follow_up", "maintenance", "service"].includes(visit.type) && visit.systemId && input.reading) {
    const { recordReading: recordReading2 } = await Promise.resolve().then(() => (init_systems(), systems_exports));
    await recordReading2(uow, actor, { ...input.reading, systemId: visit.systemId, visitId: visit.id, source: "technician" });
  }
  if (visit.type === "maintenance" && visit.subscriptionId) await tx2.servicePlanSubscription.update({ where: { id: visit.subscriptionId }, data: { visitsUsed: { increment: 1 } } });
  if (visit.type === "follow_up" && visit.systemId) {
    const { scheduleNextYearly: scheduleNextYearly2 } = await Promise.resolve().then(() => (init_systems(), systems_exports));
    await scheduleNextYearly2(uow, visit);
  }
}
async function cancelVisit(uow, actor, input) {
  const reason = str(input.reason, 500);
  if (!reason) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
  const v = await transition(uow, { model: "Visit", id: input.visitId, from: ["requested", "scheduled", "rescheduled", "no_access", "en_route"], to: "cancelled", expectedVersion: input.expectedVersion, actor, action: "visit.cancelled", reason, data: { cancelReason: reason, cancelledBy: input.by ?? "company" } });
  await freeSlots(uow.tx, v.id);
  if (v.installationId && v.type === "install") {
    const inst2 = await uow.tx.installation.findUnique({ where: { id: v.installationId } });
    if (inst2?.status === "scheduled") await transition(uow, { model: "Installation", id: inst2.id, from: ["scheduled"], to: "ready_to_schedule", actor, action: "installation.unscheduled", reason });
  }
  return v;
}
async function staffCancelVisit(uow, actor, input) {
  requirePermission(actor, "canManageVisits");
  return cancelVisit(uow, actor, { ...input, by: "company" });
}
async function addTimeOff(uow, actor, input) {
  requirePermission(actor, "canManageVisits");
  const tx2 = uow.tx;
  const date = /* @__PURE__ */ new Date(`${str(input.date, 10)}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) throw new DomainError(Codes.INVALID_INPUT, "Pick a date.");
  const booked = await tx2.visitSlotUsage.count({ where: { technicianId: input.technicianId, date } });
  if (booked) throw new DomainError(Codes.CAPACITY_FULL, `This technician has ${booked} visit slot(s) that day. Move them first.`);
  const row = await tx2.technicianTimeOff.create({ data: { technicianId: input.technicianId, date, reason: str(input.reason, 200) } });
  auditChange(uow, actor, "TechnicianTimeOff", row.id, "timeoff.added", { date: input.date });
  return row;
}
async function removeTimeOff(uow, actor, input) {
  requirePermission(actor, "canManageVisits");
  await uow.tx.technicianTimeOff.delete({ where: { id: input.id } });
  auditChange(uow, actor, "TechnicianTimeOff", input.id, "timeoff.removed");
  return { id: input.id };
}
async function visitByCode(tx2, code) {
  const v = await tx2.visit.findUnique({ where: { publicCode: code }, include: { technicians: { select: { name: true } }, site: { select: { label: true, city: true, addressLine: true } } } });
  if (!v) return null;
  const settings = await getSettings(tx2);
  const cutoff = v.windowStart ? v.windowStart.getTime() - settings.visitCancelCutoffHours * 36e5 : null;
  return { ...v, canChange: ["scheduled", "rescheduled", "requested"].includes(v.status) && (cutoff === null || Date.now() < cutoff), cutoffHours: settings.visitCancelCutoffHours, freeChangeUntil: cutoff ? new Date(cutoff) : null };
}
async function rescheduleByCode(uow, actor, input) {
  const tx2 = uow.tx;
  const v = await tx2.visit.findUnique({ where: { publicCode: input.code }, include: { technicians: { select: { id: true } } } });
  if (!v) throw new DomainError(Codes.NOT_FOUND, "Visit not found.");
  const settings = await getSettings(tx2);
  if (v.windowStart && uow.now.getTime() > v.windowStart.getTime() - settings.visitCancelCutoffHours * 36e5) throw new DomainError(Codes.GUARD_FAILED, `Changes are free up to ${settings.visitCancelCutoffHours} hours before. Call us to move it now.`);
  const { openSlots: openSlots2 } = await Promise.resolve().then(() => (init_scheduling(), scheduling_exports));
  const slot = (await openSlots2(tx2, { from: input.date, days: 1, branchId: v.branchId })).find((s) => s.slotIndex === input.slotIndex);
  if (!slot) throw new DomainError(Codes.CAPACITY_FULL, "That time is no longer free.");
  const keep = v.technicians.map((t) => t.id).filter((id) => slot.technicianIds.includes(id));
  const crew = keep.length === v.technicians.length && keep.length ? keep : [slot.technicianIds[0]];
  await lockRow(tx2, "Visit", v.id);
  await freeSlots(tx2, v.id);
  const window = await takeSlots(tx2, v.id, input.date, input.slotIndex, crew);
  const out = await transition(uow, { model: "Visit", id: v.id, from: ["scheduled", "rescheduled", "requested"], to: "scheduled", actor, action: "visit.rescheduled", reason: "Customer moved the visit", data: { scheduledDate: /* @__PURE__ */ new Date(`${input.date}T00:00:00.000Z`), slotIndex: input.slotIndex, windowStart: window.windowStart, windowEnd: window.windowEnd, technicians: { set: crew.map((id) => ({ id })) } } });
  uow.emit("visit.scheduled", "Visit", v.id, { number: v.number, type: v.type, windowStart: window.windowStart.toISOString(), publicCode: v.publicCode });
  return out;
}
async function cancelByCode(uow, actor, input) {
  const tx2 = uow.tx;
  const v = await tx2.visit.findUnique({ where: { publicCode: input.code } });
  if (!v) throw new DomainError(Codes.NOT_FOUND, "Visit not found.");
  const settings = await getSettings(tx2);
  const late = Boolean(v.windowStart && uow.now.getTime() > v.windowStart.getTime() - settings.visitCancelCutoffHours * 36e5);
  if (late && !settings.keepFeeOnLateCancel) throw new DomainError(Codes.GUARD_FAILED, "It is too close to the visit to cancel online. Call us.");
  const out = await cancelVisit(uow, actor, { visitId: v.id, reason: str(input.reason, 500) || "Cancelled by the customer", by: "customer" });
  return { ...out, feeKept: late && v.feePaid && v.feeAmount > 0 };
}
async function bookSurveyForLead(uow, actor, input) {
  const tx2 = uow.tx;
  const lead = await tx2.lead.findUnique({ where: { id: input.leadId } });
  if (!lead) throw new DomainError(Codes.NOT_FOUND, "Lead not found.");
  const { openSlots: openSlots2 } = await Promise.resolve().then(() => (init_scheduling(), scheduling_exports));
  const slot = (await openSlots2(tx2, { from: input.date, days: 1, branchId: lead.branchId })).find((s) => s.slotIndex === input.slotIndex);
  if (!slot) throw new DomainError(Codes.CAPACITY_FULL, "That time is no longer free. Pick another.");
  const settings = await getSettings(tx2);
  const visit = await tx2.visit.create({ data: { number: await nextNumber(tx2, "V"), type: "survey", status: "requested", publicCode: publicCode("V"), feeAmount: settings.surveyFeeAmount, leadId: lead.id, customerId: lead.customerId, siteId: lead.siteId, branchId: lead.branchId } });
  auditChange(uow, actor, "Visit", visit.id, "visit.created", { type: "survey", by: "customer" }, { toStatus: "requested" });
  const window = await takeSlots(tx2, visit.id, input.date, input.slotIndex, [slot.technicianIds[0]]);
  const booked = await transition(uow, { model: "Visit", id: visit.id, from: ["requested"], to: "scheduled", actor, action: "visit.scheduled", data: { scheduledDate: /* @__PURE__ */ new Date(`${input.date}T00:00:00.000Z`), slotIndex: input.slotIndex, windowStart: window.windowStart, windowEnd: window.windowEnd, technicians: { set: [{ id: slot.technicianIds[0] }] } } });
  await onScheduled(uow, systemActor("booking"), booked);
  let sessionCode = null;
  if (settings.surveyFeeAmount > 0) {
    const s = await openSession(uow, { code: "bank_transfer", amount: settings.surveyFeeAmount, currencyCode: settings.currencyCode, purpose: "survey_fee", description: `Survey ${visit.number}`, target: { visitId: visit.id, customerId: lead.customerId } });
    await tx2.paymentSession.update({ where: { id: s.id }, data: { providerId: null } });
    sessionCode = s.publicCode;
  }
  uow.emit("visit.scheduled", "Visit", visit.id, { number: visit.number, type: "survey", windowStart: window.windowStart.toISOString(), publicCode: visit.publicCode });
  return { visitCode: booked.publicCode, windowStart: window.windowStart, windowEnd: window.windowEnd, sessionCode, feeAmount: settings.surveyFeeAmount };
}
var VISIT_TYPES2, OPEN2, CHECKLIST_FOR, onCrew;
var init_visits = __esm({
  "features/keystone/services/visits.ts"() {
    "use strict";
    init_errors();
    init_cas();
    init_actor();
    init_sequence();
    init_settings();
    init_scheduling();
    init_money();
    init_stock();
    init_util();
    VISIT_TYPES2 = ["survey", "delivery", "install", "commissioning", "follow_up", "service", "maintenance"];
    OPEN2 = ["requested", "scheduled", "rescheduled", "en_route", "on_site", "no_access"];
    CHECKLIST_FOR = { survey: "survey_farm", delivery: "delivery", install: "install", commissioning: "commissioning", follow_up: "follow_up", service: "service", maintenance: "maintenance" };
    onCrew = async (tx2, actor, visitId) => {
      if (actor.kind !== "user") return;
      if (actor.permissions.has("canManageVisits")) return;
      const n2 = await tx2.visit.count({ where: { id: visitId, technicians: { some: { id: actor.userId } } } });
      if (!n2) throw new DomainError(Codes.NOT_AUTHORIZED, "You are not on this visit.");
    };
  }
});

// keystone.ts
var keystone_exports = {};
__export(keystone_exports, {
  default: () => keystone_default2
});
module.exports = __toCommonJS(keystone_exports);

// features/keystone/index.ts
var import_auth = require("@keystone-6/auth");
var import_core13 = require("@keystone-6/core");
var import_config = require("dotenv/config");

// features/keystone/models/platform.ts
var import_core = require("@keystone-6/core");
var import_access2 = require("@keystone-6/core/access");
var import_fields3 = require("@keystone-6/core/fields");
init_access();

// features/keystone/models/fields.ts
var import_fields = require("@keystone-6/core/fields");
init_access();
var option = (value) => ({ label: value.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase()), value });
var options = (values) => values.map(option);
var ro = {
  access: { create: sys, update: sys },
  ui: { createView: { fieldMode: "hidden" }, itemView: { fieldMode: "read" } }
};
var money = (opts = {}) => (0, import_fields.integer)({
  ...opts.nullable ? {} : { defaultValue: 0 },
  validation: { isRequired: !opts.nullable },
  ...opts.readOnly ? ro : {}
});
var currency = () => (0, import_fields.text)({ defaultValue: "USD", validation: { isRequired: true, match: { regex: /^[A-Z]{3}$/, explanation: "ISO 4217 currency code, e.g. USD" } } });
var status = (values, initial = values[0]) => (0, import_fields.select)({ type: "string", options: options(values), defaultValue: initial, validation: { isRequired: true }, isIndexed: true, ...ro });
var choice = (values, initial = values[0]) => (0, import_fields.select)({ type: "string", options: options(values), ...initial !== null ? { defaultValue: initial, validation: { isRequired: true } } : { db: { isNullable: true } } });
var version = () => (0, import_fields.integer)({ defaultValue: 0, validation: { isRequired: true }, ...ro });
var serverKey = () => (0, import_fields.text)({ isIndexed: "unique", db: { isNullable: true }, ...ro });
var serverText = () => (0, import_fields.text)({ ...ro });
var serverTime = () => (0, import_fields.timestamp)({ ...ro });
var serverDay = () => (0, import_fields.calendarDay)({ ...ro });
var serverInt = (defaultValue = 0) => (0, import_fields.integer)({ defaultValue, validation: { isRequired: true }, ...ro });
var serverJson = () => (0, import_fields.json)({ ...ro });
var serverBool = (defaultValue = false) => (0, import_fields.checkbox)({ defaultValue, ...ro });
var qty = () => (0, import_fields.decimal)({ precision: 12, scale: 3, db: { isNullable: true } });
var percent = (defaultValue = "0") => (0, import_fields.decimal)({ precision: 6, scale: 2, defaultValue, validation: { isRequired: true } });
var geo = () => (0, import_fields.decimal)({ precision: 9, scale: 6, db: { isNullable: true } });
var readRule = (read) => read === "public" ? () => true : read === "signedIn" ? isSignedIn : Array.isArray(read) ? anyOf(...read) : permissions[read];
var writeRule = (write) => Array.isArray(write) ? anyOf(...write) : permissions[write];
var governed = (read) => ({ operation: { query: readRule(read), create: sys, update: sys, delete: sys } });
var managed = (read, write, opts = {}) => ({
  operation: { query: readRule(read), create: writeRule(write), update: writeRule(write), delete: opts.delete === false ? sys : writeRule(write) }
});
var published = (write, flag = "isPublished") => ({
  operation: { query: () => true, create: writeRule(write), update: writeRule(write), delete: writeRule(write) },
  filter: {
    query: ({ session }) => (Array.isArray(write) ? write : [write]).some((p) => has(session, p)) || has(session, "canAccessDashboard") ? true : { [flag]: { equals: true } }
  }
});
var serverOnly = { operation: { query: sys, create: sys, update: sys, delete: sys } };

// features/keystone/models/trackingFields.ts
var import_fields2 = require("@keystone-6/core/fields");
var trackingFields = {
  createdAt: (0, import_fields2.timestamp)({
    access: { read: () => true, create: () => false, update: () => false },
    validation: { isRequired: true },
    defaultValue: { kind: "now" },
    ui: {
      createView: { fieldMode: "hidden" },
      itemView: { fieldMode: "read" }
    }
  }),
  updatedAt: (0, import_fields2.timestamp)({
    access: { read: () => true, create: () => false, update: () => false },
    db: { updatedAt: true },
    validation: { isRequired: true },
    defaultValue: { kind: "now" },
    ui: {
      createView: { fieldMode: "hidden" },
      itemView: { fieldMode: "read" }
    }
  })
};

// features/keystone/models/platform.ts
var self = ({ session, item }) => session?.itemId === item?.id;
var User = (0, import_core.list)({
  access: {
    operation: {
      ...(0, import_access2.allOperations)(isSignedIn),
      // Customer accounts are made by the registration operation; staff accounts by people managers.
      create: (args) => permissions.canManageUsers(args),
      delete: permissions.canManageUsers
    },
    filter: { query: rules.canReadPeople, update: rules.canUpdatePeople }
  },
  ui: { listView: { initialColumns: ["name", "email", "role", "branch", "isActive"] } },
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    email: (0, import_fields3.text)({ isFilterable: false, isOrderable: false, isIndexed: "unique", validation: { isRequired: true } }),
    password: (0, import_fields3.password)({
      access: { read: import_access2.denyAll, update: ({ session, item }) => permissions.canManageUsers({ session }) || session?.itemId === item.id },
      validation: { isRequired: true }
    }),
    phone: (0, import_fields3.text)(),
    preferredLanguage: (0, import_fields3.text)({ defaultValue: "en" }),
    isActive: (0, import_fields3.checkbox)({ defaultValue: true, access: { create: permissions.canManageUsers, update: permissions.canManageUsers } }),
    onboardingStatus: (0, import_fields3.select)({
      options: options(["not_started", "in_progress", "completed", "dismissed"]),
      defaultValue: "not_started",
      access: { update: ({ session, item }) => permissions.canManageUsers({ session }) || self({ session, item }) }
    }),
    role: (0, import_fields3.relationship)({ ref: "Role.users", access: { create: permissions.canManageUsers, update: permissions.canManageUsers } }),
    branch: (0, import_fields3.relationship)({ ref: "Branch.users", access: { create: permissions.canManageUsers, update: permissions.canManageUsers } }),
    customer: (0, import_fields3.relationship)({ ref: "Customer.user", access: { create: permissions.canManageUsers, update: permissions.canManageUsers } }),
    lastLeadAssignedAt: (0, import_fields3.timestamp)({ ...ro }),
    assignedLeads: (0, import_fields3.relationship)({ ref: "Lead.assignedTo", many: true, ...ro }),
    visits: (0, import_fields3.relationship)({ ref: "Visit.technicians", many: true, ...ro }),
    timeOff: (0, import_fields3.relationship)({ ref: "TechnicianTimeOff.technician", many: true, ...ro }),
    commissions: (0, import_fields3.relationship)({ ref: "Commission.agent", many: true, ...ro }),
    van: (0, import_fields3.relationship)({ ref: "StockLocation.technician", ...ro }),
    ...trackingFields
  }
});
var roleFlags = Object.fromEntries(permissionNames.map((name) => [name, (0, import_fields3.checkbox)({ defaultValue: false })]));
var Role = (0, import_core.list)({
  access: { operation: { ...(0, import_access2.allOperations)(permissions.canManageUsers), query: isSignedIn } },
  ui: { listView: { initialColumns: ["name", "users"] } },
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: "unique" }),
    ...roleFlags,
    /** Largest discount (percent of the option subtotal) this role may give without approval. */
    discountLimitPercent: percent("0"),
    users: (0, import_fields3.relationship)({ ref: "User.role", many: true, ui: { itemView: { fieldMode: "read" } } }),
    ...trackingFields
  }
});
var CompanySettings = (0, import_core.list)({
  isSingleton: true,
  access: managed("public", "canManageSettings", { delete: false }),
  graphql: { plural: "CompanySettingsList" },
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true }, defaultValue: "Biogas company" }),
    legalName: (0, import_fields3.text)(),
    logo: (0, import_fields3.image)({ storage: "biogas_images" }),
    country: choice(["US", "KE", "IN", "PK", "other"], "US"),
    currencyCode: currency(),
    timezone: (0, import_fields3.text)({ defaultValue: "America/Chicago" }),
    units: choice(["metric", "imperial"], "metric"),
    phone: (0, import_fields3.text)(),
    whatsappNumber: (0, import_fields3.text)(),
    email: (0, import_fields3.text)(),
    address: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    taxRatePercent: percent("0"),
    taxLabel: (0, import_fields3.text)({ defaultValue: "Sales tax" }),
    taxInclusive: (0, import_fields3.checkbox)({ defaultValue: false }),
    quoteValidDays: (0, import_fields3.integer)({ defaultValue: 30, validation: { isRequired: true, min: 1 } }),
    coolingOffDays: (0, import_fields3.integer)({ defaultValue: 3, validation: { isRequired: true, min: 0 } }),
    restockingFeePercent: percent("10"),
    surveyFeeAmount: money(),
    surveyRequiredByDefault: (0, import_fields3.checkbox)({ defaultValue: true }),
    visitCancelCutoffHours: (0, import_fields3.integer)({ defaultValue: 24, validation: { isRequired: true, min: 0 } }),
    slotsPerTechnicianPerDay: (0, import_fields3.integer)({ defaultValue: 4, validation: { isRequired: true, min: 1, max: 8 } }),
    leadResponseWorkingDays: (0, import_fields3.integer)({ defaultValue: 1, validation: { isRequired: true, min: 0 } }),
    serviceResponseTargetDays: (0, import_fields3.integer)({ defaultValue: 5, validation: { isRequired: true, min: 1 } }),
    instalmentGraceDays: (0, import_fields3.integer)({ defaultValue: 5, validation: { isRequired: true, min: 0 } }),
    defaultAfterDays: (0, import_fields3.integer)({ defaultValue: 60, validation: { isRequired: true, min: 1 } }),
    payBeforeServiceWork: (0, import_fields3.checkbox)({ defaultValue: false }),
    keepFeeOnLateCancel: (0, import_fields3.checkbox)({ defaultValue: true }),
    returnWindowDays: (0, import_fields3.integer)({ defaultValue: 30, validation: { isRequired: true, min: 0 } }),
    referralRewardAmount: money(),
    waivePlanFeeOnPayoff: (0, import_fields3.checkbox)({ defaultValue: true }),
    commissionClawbackDays: (0, import_fields3.integer)({ defaultValue: 90, validation: { isRequired: true, min: 0 } }),
    incentiveRejectionPolicy: choice(["absorb", "add_final_instalment"], "absorb"),
    followUpScheduleDays: (0, import_fields3.json)({ defaultValue: [7, 30, 90, 365] }),
    offlinePaymentInstructions: (0, import_fields3.json)({ defaultValue: {} }),
    heroText: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    about: (0, import_fields3.text)({ ui: { displayMode: "textarea" } }),
    impactNumbers: (0, import_fields3.json)({ defaultValue: [] }),
    onboardingAnswers: (0, import_fields3.json)({ ...ro }),
    onboardedAt: (0, import_fields3.timestamp)({ ...ro }),
    ...trackingFields
  }
});
var Branch = (0, import_core.list)({
  access: managed("public", "canManageSettings", { delete: false }),
  ui: { listView: { initialColumns: ["name", "code", "phone", "isActive"] } },
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    code: (0, import_fields3.text)({ isIndexed: "unique", validation: { isRequired: true } }),
    address: (0, import_fields3.text)(),
    lat: geo(),
    lng: geo(),
    phone: (0, import_fields3.text)(),
    isActive: (0, import_fields3.checkbox)({ defaultValue: true }),
    users: (0, import_fields3.relationship)({ ref: "User.branch", many: true, ui: { itemView: { fieldMode: "read" } } }),
    serviceAreas: (0, import_fields3.relationship)({ ref: "ServiceArea.branch", many: true }),
    stockLocations: (0, import_fields3.relationship)({ ref: "StockLocation.branch", many: true }),
    ...trackingFields
  }
});
var ServiceArea = (0, import_core.list)({
  access: managed("public", "canManageSettings"),
  fields: {
    name: (0, import_fields3.text)({ validation: { isRequired: true } }),
    country: (0, import_fields3.text)(),
    region: (0, import_fields3.text)(),
    /** Postcodes or districts this area covers; a postcode matches by prefix. */
    postcodes: (0, import_fields3.json)({ defaultValue: [] }),
    deliveryFeeAmount: money(),
    installSurchargeAmount: money(),
    isActive: (0, import_fields3.checkbox)({ defaultValue: true }),
    branch: (0, import_fields3.relationship)({ ref: "Branch.serviceAreas" }),
    sites: (0, import_fields3.relationship)({ ref: "Site.serviceArea", many: true, ...ro }),
    ...trackingFields
  }
});
var Sequence = (0, import_core.list)({
  access: serverOnly,
  graphql: { omit: true },
  ui: { isHidden: true },
  fields: {
    key: (0, import_fields3.text)({ isIndexed: "unique", validation: { isRequired: true } }),
    nextValue: (0, import_fields3.integer)({ defaultValue: 1, validation: { isRequired: true } }),
    ...trackingFields
  }
});
var CommandReceipt = (0, import_core.list)({
  access: serverOnly,
  graphql: { omit: true },
  ui: { isHidden: true },
  fields: {
    keyHash: (0, import_fields3.text)({ isIndexed: "unique", validation: { isRequired: true } }),
    actorId: (0, import_fields3.text)({ validation: { isRequired: true } }),
    operation: (0, import_fields3.text)({ validation: { isRequired: true } }),
    requestFingerprint: (0, import_fields3.text)({ validation: { isRequired: true } }),
    resultJson: (0, import_fields3.json)(),
    ...trackingFields
  }
});
var AuditEvent = (0, import_core.list)({
  access: governed(["canManageSettings", "canReadReports"]),
  ui: { labelField: "action", listView: { initialColumns: ["createdAt", "action", "entityType", "entityId", "fromStatus", "toStatus", "actor"], initialSort: { field: "createdAt", direction: "DESC" } } },
  fields: {
    action: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: true, ...ro }),
    entityType: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: true, ...ro }),
    entityId: (0, import_fields3.text)({ validation: { isRequired: true }, isIndexed: true, ...ro }),
    actor: (0, import_fields3.relationship)({ ref: "User", ...ro }),
    actorLabel: (0, import_fields3.text)({ ...ro }),
    fromStatus: (0, import_fields3.text)({ ...ro }),
    toStatus: (0, import_fields3.text)({ ...ro }),
    reason: (0, import_fields3.text)({ ...ro }),
    dataJson: (0, import_fields3.json)({ ...ro }),
    ...trackingFields
  }
});
var ContactLog = (0, import_core.list)({
  access: governed("canAccessDashboard"),
  ui: { listView: { initialColumns: ["at", "channel", "purpose", "customer", "user"] } },
  fields: {
    channel: (0, import_fields3.select)({ type: "string", options: options(["call", "sms", "whatsapp", "email", "in_person"]), validation: { isRequired: true }, ...ro }),
    purpose: (0, import_fields3.select)({ type: "string", options: options(["quote_link", "visit_date", "payment_reminder", "follow_up", "pay_link", "other"]), validation: { isRequired: true }, ...ro }),
    note: (0, import_fields3.text)({ ...ro }),
    at: (0, import_fields3.timestamp)({ defaultValue: { kind: "now" }, ...ro }),
    customer: (0, import_fields3.relationship)({ ref: "Customer.contactLogs", ...ro }),
    user: (0, import_fields3.relationship)({ ref: "User", ...ro }),
    relatedType: (0, import_fields3.text)({ ...ro }),
    relatedId: (0, import_fields3.text)({ isIndexed: true, ...ro }),
    ...trackingFields
  }
});
var Media = (0, import_core.list)({
  graphql: { plural: "MediaItems" },
  access: {
    operation: { query: permissions.canAccessDashboard, create: permissions.canAccessDashboard, update: anyOf("canManageSettings", "canManageCatalog", "canDoFieldWork", "canManageTickets"), delete: anyOf("canManageSettings", "canManageCatalog") }
  },
  ui: { listView: { initialColumns: ["kind", "caption", "takenAt"] } },
  fields: {
    image: (0, import_fields3.image)({ storage: "biogas_private_images" }),
    file: (0, import_fields3.file)({ storage: "biogas_private_files" }),
    url: (0, import_fields3.text)({ ui: { description: "Link to a file stored elsewhere (manuals, videos)" } }),
    kind: choice(["photo", "document", "signature", "manual"]),
    caption: (0, import_fields3.text)(),
    takenAt: (0, import_fields3.timestamp)({ defaultValue: { kind: "now" } }),
    lat: geo(),
    lng: geo(),
    visit: (0, import_fields3.relationship)({ ref: "Visit.media" }),
    site: (0, import_fields3.relationship)({ ref: "Site.media" }),
    ticket: (0, import_fields3.relationship)({ ref: "ServiceTicket.media" }),
    installation: (0, import_fields3.relationship)({ ref: "Installation.media" }),
    product: (0, import_fields3.relationship)({ ref: "Product.media" }),
    incentiveApplication: (0, import_fields3.relationship)({ ref: "IncentiveApplication.media" }),
    sitePrepTask: (0, import_fields3.relationship)({ ref: "SitePrepTask.media" }),
    uploadedBy: (0, import_fields3.relationship)({ ref: "User", ...ro }),
    ...trackingFields
  },
  hooks: {
    resolveInput: {
      create: ({ resolvedData, context }) => ({ ...resolvedData, uploadedBy: context.session?.itemId ? { connect: { id: context.session.itemId } } : void 0 })
    }
  }
});
var WebhookEndpoint = (0, import_core.list)({
  access: managed("canManageSettings", "canManageSettings"),
  ui: { listView: { initialColumns: ["url", "isActive", "events", "lastTriggered", "failureCount"] } },
  hooks: {
    resolveInput: async ({ resolvedData, operation }) => {
      const { normalizeWebhookUrl: normalizeWebhookUrl2, normalizeWebhookEvents: normalizeWebhookEvents2 } = await Promise.resolve().then(() => (init_subscriptions(), subscriptions_exports));
      const { randomBytes: randomBytes2 } = await import("node:crypto");
      return {
        ...resolvedData,
        ...resolvedData.url !== void 0 ? { url: normalizeWebhookUrl2(resolvedData.url) } : {},
        ...resolvedData.events !== void 0 ? { events: normalizeWebhookEvents2(resolvedData.events) } : {},
        ...operation === "create" && !resolvedData.secret ? { secret: randomBytes2(32).toString("hex") } : {}
      };
    }
  },
  fields: {
    url: (0, import_fields3.text)({ validation: { isRequired: true } }),
    events: (0, import_fields3.json)({ defaultValue: ["*"] }),
    isActive: (0, import_fields3.checkbox)({ defaultValue: true }),
    /** Shown once on the settings page so the receiver can check signatures. */
    secret: (0, import_fields3.text)({ access: { read: permissions.canManageSettings, update: sys } }),
    lastTriggered: (0, import_fields3.timestamp)({ ...ro }),
    failureCount: (0, import_fields3.integer)({ defaultValue: 0, ...ro }),
    webhookEvents: (0, import_fields3.relationship)({ ref: "WebhookEvent.endpoint", many: true, ...ro }),
    ...trackingFields
  }
});
var WebhookEvent = (0, import_core.list)({
  access: governed("canManageSettings"),
  ui: { listView: { initialColumns: ["eventType", "resourceType", "delivered", "deliveryAttempts", "createdAt"] } },
  fields: {
    eventType: (0, import_fields3.text)({ validation: { isRequired: true }, ...ro }),
    resourceType: (0, import_fields3.text)({ validation: { isRequired: true }, ...ro }),
    resourceId: (0, import_fields3.text)({ validation: { isRequired: true }, ...ro }),
    payload: (0, import_fields3.json)({ ...ro }),
    deliveryAttempts: (0, import_fields3.integer)({ defaultValue: 0, ...ro }),
    delivered: (0, import_fields3.checkbox)({ defaultValue: false, ...ro }),
    responseStatus: (0, import_fields3.integer)({ ...ro }),
    responseBody: (0, import_fields3.text)({ ...ro }),
    lastAttempt: (0, import_fields3.timestamp)({ ...ro }),
    endpoint: (0, import_fields3.relationship)({ ref: "WebhookEndpoint.webhookEvents", ...ro }),
    ...trackingFields
  }
});

// features/keystone/models/catalogue.ts
var import_core2 = require("@keystone-6/core");
var import_fields5 = require("@keystone-6/core/fields");
var import_fields_document = require("@keystone-6/fields-document");
init_access();
var ProductCategory = (0, import_core2.list)({
  access: published("canManageCatalog", "isPublished"),
  fields: {
    name: (0, import_fields5.text)({ validation: { isRequired: true } }),
    slug: (0, import_fields5.text)({ isIndexed: "unique", validation: { isRequired: true } }),
    description: (0, import_fields5.text)({ ui: { displayMode: "textarea" } }),
    sortOrder: (0, import_fields5.integer)({ defaultValue: 0 }),
    image: (0, import_fields5.image)({ storage: "biogas_images" }),
    isPublished: (0, import_fields5.checkbox)({ defaultValue: true }),
    products: (0, import_fields5.relationship)({ ref: "Product.category", many: true }),
    ...trackingFields
  }
});
var PRODUCT_TYPES = ["digester_kit", "appliance", "part", "consumable", "service"];
var Product = (0, import_core2.list)({
  access: published("canManageCatalog"),
  ui: { listView: { initialColumns: ["name", "sku", "type", "priceAmount", "isPublished"] } },
  fields: {
    name: (0, import_fields5.text)({ validation: { isRequired: true } }),
    slug: (0, import_fields5.text)({ isIndexed: "unique", validation: { isRequired: true } }),
    sku: (0, import_fields5.text)({ isIndexed: "unique", validation: { isRequired: true } }),
    type: choice(PRODUCT_TYPES, "part"),
    description: (0, import_fields5.text)({ ui: { displayMode: "textarea" } }),
    image: (0, import_fields5.image)({ storage: "biogas_images" }),
    imageUrl: (0, import_fields5.text)(),
    priceAmount: money(),
    compareAtAmount: money({ nullable: true }),
    currencyCode: currency(),
    taxable: (0, import_fields5.checkbox)({ defaultValue: true }),
    isPublished: (0, import_fields5.checkbox)({ defaultValue: false }),
    isSerialized: (0, import_fields5.checkbox)({ defaultValue: false }),
    sellOnline: (0, import_fields5.checkbox)({ defaultValue: true }),
    requiresInstallation: (0, import_fields5.checkbox)({ defaultValue: false }),
    requiresSurvey: (0, import_fields5.checkbox)({ defaultValue: false }),
    installFeeAmount: money(),
    weightKg: qty(),
    warrantyMonths: (0, import_fields5.integer)({ defaultValue: 12 }),
    unitCostAmount: money({ nullable: true }),
    category: (0, import_fields5.relationship)({ ref: "ProductCategory.products" }),
    digesterSpec: (0, import_fields5.relationship)({ ref: "DigesterSpec.product" }),
    kitComponents: (0, import_fields5.relationship)({ ref: "KitComponent.kit", many: true }),
    usedInKits: (0, import_fields5.relationship)({ ref: "KitComponent.component", many: true }),
    compatibleWith: (0, import_fields5.relationship)({ ref: "Product.fitsParts", many: true, ui: { description: "Kits this part fits" } }),
    fitsParts: (0, import_fields5.relationship)({ ref: "Product.compatibleWith", many: true, ui: { description: "Parts that fit this kit" } }),
    stockLevels: (0, import_fields5.relationship)({ ref: "StockLevel.product", many: true, ...ro }),
    /** Units that can be sold now (on hand less reserved, warehouses and branches; a kit counts its bill of materials). */
    availableQuantity: (0, import_fields5.virtual)({
      field: import_core2.graphql.field({
        type: import_core2.graphql.Int,
        resolve: async (item, _a, context) => {
          const { stockUnits: stockUnits2, availableQuantity: availableQuantity2 } = await Promise.resolve().then(() => (init_stock(), stock_exports));
          const tx2 = context.prisma;
          const units = await stockUnits2(tx2, String(item.id), 1);
          if (!units.length) return null;
          const each = await Promise.all(units.map(async (u) => Math.floor(await availableQuantity2(tx2, u.productId) / u.quantity)));
          return Math.min(...each);
        }
      })
    }),
    media: (0, import_fields5.relationship)({ ref: "Media.product", many: true }),
    resources: (0, import_fields5.relationship)({ ref: "Resource.products", many: true }),
    guides: (0, import_fields5.relationship)({ ref: "TroubleshootingGuide.appliesTo", many: true }),
    ...trackingFields
  }
});
var DigesterSpec = (0, import_core2.list)({
  access: published("canManageCatalog", "isPublished"),
  fields: {
    isPublished: (0, import_fields5.checkbox)({ defaultValue: true }),
    capacityM3: qty(),
    technology: choice(["prefab_bag", "prefab_tube", "prefab_tank", "fixed_dome", "floating_drum", "container"], "prefab_bag"),
    feedstockTypes: (0, import_fields5.json)({ defaultValue: ["cattle"] }),
    minDailyFeedKg: qty(),
    maxDailyFeedKg: qty(),
    dailyGasM3: qty(),
    cookingHoursPerDay: qty(),
    servesPeople: (0, import_fields5.integer)(),
    minAnimals: (0, import_fields5.json)({ defaultValue: {} }),
    footprintLengthM: qty(),
    footprintWidthM: qty(),
    waterPerDayL: qty(),
    reactorWarrantyMonths: (0, import_fields5.integer)({ defaultValue: 60 }),
    partsWarrantyMonths: (0, import_fields5.integer)({ defaultValue: 12 }),
    installHours: qty(),
    surveyKind: choice(["survey_farm", "survey_kitchen"], "survey_farm"),
    preInstallTemplate: (0, import_fields5.relationship)({ ref: "ChecklistTemplate" }),
    installTemplate: (0, import_fields5.relationship)({ ref: "ChecklistTemplate" }),
    product: (0, import_fields5.relationship)({ ref: "Product.digesterSpec" }),
    ...trackingFields
  }
});
var KitComponent = (0, import_core2.list)({
  access: published("canManageCatalog", "isPublished"),
  fields: {
    isPublished: (0, import_fields5.checkbox)({ defaultValue: true }),
    quantity: (0, import_fields5.integer)({ defaultValue: 1, validation: { isRequired: true, min: 1 } }),
    kit: (0, import_fields5.relationship)({ ref: "Product.kitComponents" }),
    component: (0, import_fields5.relationship)({ ref: "Product.usedInKits" }),
    ...trackingFields
  }
});
var Supplier = (0, import_core2.list)({
  access: managed(["canManageInventory", "canReadReports"], "canManageInventory"),
  fields: {
    name: (0, import_fields5.text)({ validation: { isRequired: true } }),
    contact: (0, import_fields5.text)(),
    phone: (0, import_fields5.text)(),
    email: (0, import_fields5.text)(),
    country: (0, import_fields5.text)(),
    leadTimeDays: (0, import_fields5.integer)({ defaultValue: 14 }),
    purchaseOrders: (0, import_fields5.relationship)({ ref: "PurchaseOrder.supplier", many: true, ...ro }),
    ...trackingFields
  }
});
var StockLocation = (0, import_core2.list)({
  access: managed("canAccessDashboard", "canManageInventory"),
  fields: {
    name: (0, import_fields5.text)({ validation: { isRequired: true } }),
    type: choice(["warehouse", "branch", "van"], "warehouse"),
    isActive: (0, import_fields5.checkbox)({ defaultValue: true }),
    branch: (0, import_fields5.relationship)({ ref: "Branch.stockLocations" }),
    technician: (0, import_fields5.relationship)({ ref: "User.van" }),
    levels: (0, import_fields5.relationship)({ ref: "StockLevel.location", many: true, ...ro }),
    ...trackingFields
  }
});
var StockLevel = (0, import_core2.list)({
  db: { extendPrismaSchema: (schema) => schema.replace(/\}\s*$/, "  @@unique([productId, locationId])\n}") },
  access: {
    // Guests see availability through the product; the row itself is staff-only except for its counts.
    operation: { query: () => true, create: () => false, update: anyOf("canManageInventory"), delete: () => false }
  },
  ui: { listView: { initialColumns: ["product", "location", "onHand", "reserved", "reorderPoint"] } },
  fields: {
    onHand: (0, import_fields5.integer)({ defaultValue: 0, validation: { isRequired: true }, ...ro }),
    reserved: (0, import_fields5.integer)({ defaultValue: 0, validation: { isRequired: true }, ...ro }),
    reorderPoint: (0, import_fields5.integer)({ defaultValue: 0, validation: { isRequired: true } }),
    product: (0, import_fields5.relationship)({ ref: "Product.stockLevels", ...ro }),
    location: (0, import_fields5.relationship)({ ref: "StockLocation.levels", ...ro }),
    ...trackingFields
  }
});
var StockMovement = (0, import_core2.list)({
  access: governed("canManageInventory"),
  ui: { listView: { initialColumns: ["createdAt", "type", "product", "location", "quantity", "refType"] } },
  fields: {
    type: status(["receipt", "reserve", "release", "pick", "consume", "transfer_out", "transfer_in", "return", "adjust"]),
    quantity: (0, import_fields5.integer)({ validation: { isRequired: true }, ...ro }),
    unitCostAmount: money({ readOnly: true }),
    reason: serverText(),
    refType: serverText(),
    refId: serverText(),
    product: (0, import_fields5.relationship)({ ref: "Product", ...ro }),
    location: (0, import_fields5.relationship)({ ref: "StockLocation", ...ro }),
    user: (0, import_fields5.relationship)({ ref: "User", ...ro }),
    ...trackingFields
  }
});
var SerializedUnit = (0, import_core2.list)({
  access: { operation: { query: ({ session }) => has(session, "canAccessDashboard"), create: anyOf("canManageInventory"), update: () => false, delete: () => false } },
  ui: { labelField: "serialNumber" },
  fields: {
    serialNumber: (0, import_fields5.text)({ isIndexed: "unique", validation: { isRequired: true } }),
    status: status(["in_stock", "reserved", "installed", "returned", "scrapped"]),
    product: (0, import_fields5.relationship)({ ref: "Product" }),
    location: (0, import_fields5.relationship)({ ref: "StockLocation" }),
    order: (0, import_fields5.relationship)({ ref: "Order.serializedUnits", ...ro }),
    installedSystem: (0, import_fields5.relationship)({ ref: "InstalledSystem.serializedUnit", ...ro }),
    ...trackingFields
  }
});
var PurchaseOrder = (0, import_core2.list)({
  access: { operation: { query: anyOf("canManageInventory", "canReadReports"), create: anyOf("canManageInventory"), update: anyOf("canManageInventory"), delete: () => false } },
  ui: { labelField: "number" },
  fields: {
    number: serverKey(),
    status: status(["draft", "sent", "partially_received", "received", "closed", "cancelled"]),
    version: version(),
    expectedAt: (0, import_fields5.timestamp)(),
    notes: (0, import_fields5.text)({ ui: { displayMode: "textarea" } }),
    totalAmount: money({ readOnly: true }),
    currencyCode: currency(),
    supplier: (0, import_fields5.relationship)({ ref: "Supplier.purchaseOrders" }),
    location: (0, import_fields5.relationship)({ ref: "StockLocation", ui: { description: "Where the goods arrive" } }),
    lines: (0, import_fields5.relationship)({ ref: "PurchaseOrderLine.purchaseOrder", many: true }),
    ...trackingFields
  }
});
var PurchaseOrderLine = (0, import_core2.list)({
  access: { operation: { query: anyOf("canManageInventory", "canReadReports"), create: anyOf("canManageInventory"), update: anyOf("canManageInventory"), delete: anyOf("canManageInventory") } },
  fields: {
    quantity: (0, import_fields5.integer)({ defaultValue: 1, validation: { isRequired: true, min: 1 } }),
    receivedQuantity: (0, import_fields5.integer)({ defaultValue: 0, ...ro }),
    unitCostAmount: money(),
    purchaseOrder: (0, import_fields5.relationship)({ ref: "PurchaseOrder.lines" }),
    product: (0, import_fields5.relationship)({ ref: "Product" }),
    ...trackingFields
  }
});

// features/keystone/models/sales.ts
var import_core3 = require("@keystone-6/core");
var import_fields7 = require("@keystone-6/core/fields");
init_access();
var own = (path2) => path2;
var CUSTOMER_STAFF = ["canManageLeads", "canManageQuotes", "canManageOrders", "canManageTickets", "canManageVisits", "canReadPayments", "canManageSystems", "canDoFieldWork"];
var Customer = (0, import_core3.list)({
  access: {
    operation: {
      query: ({ session }) => CUSTOMER_STAFF.some((p) => has(session, p)) || Boolean(session?.data?.customer?.id),
      create: anyOf("canManageLeads", "canManageOrders", "canManageTickets"),
      // Customers edit their profile through updateMyProfile (S25); staff edit here.
      update: anyOf("canManageLeads", "canManageOrders", "canManageTickets"),
      delete: sys
    },
    filter: {
      query: ({ session }) => CUSTOMER_STAFF.some((p) => has(session, p)) ? true : session?.data?.customer?.id ? { id: { equals: session.data.customer.id } } : false
    }
  },
  ui: { listView: { initialColumns: ["number", "name", "type", "phone", "email"] } },
  fields: {
    number: serverKey(),
    type: choice(["household", "farm", "institution"], "household"),
    name: (0, import_fields7.text)({ validation: { isRequired: true } }),
    organisationName: (0, import_fields7.text)(),
    phone: (0, import_fields7.text)(),
    altPhone: (0, import_fields7.text)(),
    email: (0, import_fields7.text)(),
    preferredLanguage: (0, import_fields7.text)({ defaultValue: "en" }),
    preferredContact: choice(["call", "sms", "whatsapp", "email"], "whatsapp"),
    contactConsent: (0, import_fields7.checkbox)({ defaultValue: false }),
    consentAt: (0, import_fields7.timestamp)(),
    storeCreditAmount: money({ readOnly: true }),
    currencyCode: currency(),
    notes: (0, import_fields7.text)({ ui: { displayMode: "textarea" } }),
    referralCode: serverKey(),
    user: (0, import_fields7.relationship)({ ref: "User.customer", ...ro }),
    contacts: (0, import_fields7.relationship)({ ref: "CustomerContact.customer", many: true }),
    sites: (0, import_fields7.relationship)({ ref: "Site.customer", many: true }),
    leads: (0, import_fields7.relationship)({ ref: "Lead.customer", many: true, ...ro }),
    quotes: (0, import_fields7.relationship)({ ref: "Quote.customer", many: true, ...ro }),
    orders: (0, import_fields7.relationship)({ ref: "Order.customer", many: true, ...ro }),
    systems: (0, import_fields7.relationship)({ ref: "InstalledSystem.customer", many: true, ...ro }),
    tickets: (0, import_fields7.relationship)({ ref: "ServiceTicket.customer", many: true, ...ro }),
    payments: (0, import_fields7.relationship)({ ref: "Payment.customer", many: true, ...ro }),
    plans: (0, import_fields7.relationship)({ ref: "PaymentPlan.customer", many: true, ...ro }),
    subscriptions: (0, import_fields7.relationship)({ ref: "ServicePlanSubscription.customer", many: true, ...ro }),
    referralsMade: (0, import_fields7.relationship)({ ref: "Referral.referrer", many: true, ...ro }),
    contactLogs: (0, import_fields7.relationship)({ ref: "ContactLog.customer", many: true, ...ro }),
    ...trackingFields
  }
});
var CustomerContact = (0, import_core3.list)({
  access: {
    ...staffOrCustomer([...CUSTOMER_STAFF], own((id) => ({ customer: { id: { equals: id } } }))),
    operation: { ...staffOrCustomer([...CUSTOMER_STAFF], own((id) => ({ customer: { id: { equals: id } } }))).operation, create: anyOf("canManageLeads", "canManageOrders"), update: anyOf("canManageLeads", "canManageOrders"), delete: anyOf("canManageLeads", "canManageOrders") }
  },
  fields: {
    name: (0, import_fields7.text)({ validation: { isRequired: true } }),
    role: (0, import_fields7.text)(),
    phone: (0, import_fields7.text)(),
    email: (0, import_fields7.text)(),
    isPrimary: (0, import_fields7.checkbox)({ defaultValue: false }),
    customer: (0, import_fields7.relationship)({ ref: "Customer.contacts" }),
    ...trackingFields
  }
});
var Site = (0, import_core3.list)({
  access: {
    operation: { ...staffOrCustomer([...CUSTOMER_STAFF], (id) => ({ customer: { id: { equals: id } } })).operation, create: anyOf("canManageLeads", "canManageOrders", "canManageVisits"), update: anyOf("canManageLeads", "canManageOrders", "canManageVisits", "canDoFieldWork") },
    filter: staffOrCustomer([...CUSTOMER_STAFF], (id) => ({ customer: { id: { equals: id } } })).filter
  },
  fields: {
    label: (0, import_fields7.text)({ defaultValue: "Home" }),
    addressLine: (0, import_fields7.text)(),
    city: (0, import_fields7.text)(),
    region: (0, import_fields7.text)(),
    country: (0, import_fields7.text)(),
    postcode: (0, import_fields7.text)(),
    lat: geo(),
    lng: geo(),
    directions: (0, import_fields7.text)({ ui: { displayMode: "textarea" } }),
    siteType: choice(["home", "farm", "school", "hotel", "hospital", "restaurant", "other"], "home"),
    animals: (0, import_fields7.json)({ defaultValue: {} }),
    kitchenWasteKgPerDay: qty(),
    peopleServed: (0, import_fields7.integer)(),
    waterSource: (0, import_fields7.text)(),
    waterDistanceM: qty(),
    currentFuels: (0, import_fields7.json)({ defaultValue: [] }),
    monthlyFuelSpendAmount: money(),
    kitchenDistanceM: qty(),
    customer: (0, import_fields7.relationship)({ ref: "Customer.sites" }),
    serviceArea: (0, import_fields7.relationship)({ ref: "ServiceArea.sites" }),
    media: (0, import_fields7.relationship)({ ref: "Media.site", many: true }),
    ...trackingFields
  }
});
var SizingAssessment = (0, import_core3.list)({
  access: {
    ...staffOrCustomer(["canManageLeads", "canManageQuotes"], (id) => ({ lead: { customer: { id: { equals: id } } } }))
  },
  fields: {
    inputs: serverJson(),
    dailyFeedKg: qty(),
    estimatedGasM3: qty(),
    cookingHours: qty(),
    fuelSavedAmountPerMonth: money({ readOnly: true }),
    paybackMonths: (0, import_fields7.integer)({ ...ro }),
    source: status(["public", "staff"]),
    resultJson: serverJson(),
    recommendedProduct: (0, import_fields7.relationship)({ ref: "Product", ...ro }),
    lead: (0, import_fields7.relationship)({ ref: "Lead.assessments", ...ro }),
    site: (0, import_fields7.relationship)({ ref: "Site", ...ro }),
    ...trackingFields
  }
});
var LEAD_STATUSES = ["new", "contacted", "survey_scheduled", "surveyed", "quoted", "won", "lost", "unqualified"];
var Lead = (0, import_core3.list)({
  access: {
    operation: { query: anyOf("canManageLeads", "canSeeAllLeads", "canManageQuotes", "canManageVisits"), create: sys, update: anyOf("canManageLeads"), delete: sys },
    // An agent without canSeeAllLeads sees the leads assigned to them (section 2).
    filter: {
      query: ({ session }) => has(session, "canSeeAllLeads") || has(session, "canManageVisits") || has(session, "canManageQuotes") ? true : { assignedTo: { id: { equals: session?.itemId ?? "" } } },
      update: ({ session }) => has(session, "canSeeAllLeads") ? true : { assignedTo: { id: { equals: session?.itemId ?? "" } } }
    }
  },
  ui: { labelField: "number", listView: { initialColumns: ["number", "status", "customer", "source", "interest", "assignedTo"] } },
  fields: {
    number: serverKey(),
    status: status(LEAD_STATUSES),
    version: version(),
    source: choice(["website", "phone", "walk_in", "field_agent", "referral", "dealer", "import", "event"], "website"),
    interest: choice(["home", "farm", "institution", "parts", "service"], "home"),
    message: (0, import_fields7.text)({ ui: { displayMode: "textarea" } }),
    firstResponseDueAt: serverTime(),
    firstContactAt: serverTime(),
    lostReason: serverText(),
    utm: (0, import_fields7.json)({ defaultValue: {} }),
    customer: (0, import_fields7.relationship)({ ref: "Customer.leads", ...ro }),
    site: (0, import_fields7.relationship)({ ref: "Site", ...ro }),
    assignedTo: (0, import_fields7.relationship)({ ref: "User.assignedLeads", ...ro }),
    branch: (0, import_fields7.relationship)({ ref: "Branch", ...ro }),
    referral: (0, import_fields7.relationship)({ ref: "Referral.lead", ...ro }),
    assessments: (0, import_fields7.relationship)({ ref: "SizingAssessment.lead", many: true, ...ro }),
    activities: (0, import_fields7.relationship)({ ref: "LeadActivity.lead", many: true, ...ro }),
    quotes: (0, import_fields7.relationship)({ ref: "Quote.lead", many: true, ...ro }),
    visits: (0, import_fields7.relationship)({ ref: "Visit.lead", many: true, ...ro }),
    ...trackingFields
  }
});
var LeadActivity = (0, import_core3.list)({
  access: governed(["canManageLeads", "canSeeAllLeads"]),
  fields: {
    type: status(["call", "sms", "whatsapp", "email", "visit", "note", "status"]),
    summary: serverText(),
    outcome: serverText(),
    at: (0, import_fields7.timestamp)({ defaultValue: { kind: "now" }, ...ro }),
    lead: (0, import_fields7.relationship)({ ref: "Lead.activities", ...ro }),
    user: (0, import_fields7.relationship)({ ref: "User", ...ro }),
    ...trackingFields
  }
});
var QUOTE_STATUSES = ["draft", "pending_approval", "approved", "sent", "viewed", "accepted", "declined", "expired", "superseded", "cancelled"];
var quoteOwn = (id) => ({ customer: { id: { equals: id } } });
var Quote = (0, import_core3.list)({
  access: {
    operation: {
      query: ({ session }) => has(session, "canManageQuotes") || has(session, "canManageTickets") || has(session, "canManageLeads") || Boolean(session?.data?.customer?.id),
      create: sys,
      update: sys,
      delete: sys
    },
    filter: {
      query: ({ session }) => has(session, "canManageQuotes") || has(session, "canManageTickets") || has(session, "canManageLeads") ? true : session?.data?.customer?.id ? { ...quoteOwn(session.data.customer.id), status: { notIn: ["draft", "pending_approval", "approved", "cancelled"] } } : false
    }
  },
  ui: { labelField: "number", listView: { initialColumns: ["number", "version", "status", "customer", "totalAmount", "validUntil"] } },
  fields: {
    number: (0, import_fields7.text)({ isIndexed: true, ...ro }),
    version: (0, import_fields7.integer)({ defaultValue: 1, validation: { isRequired: true }, ...ro }),
    casVersion: (0, import_fields7.integer)({ defaultValue: 0, validation: { isRequired: true }, ...ro }),
    kind: status(["sale", "service"]),
    status: status(QUOTE_STATUSES),
    publicCode: serverKey(),
    validUntil: serverTime(),
    notes: serverText(),
    terms: serverText(),
    currencyCode: currency(),
    subtotalAmount: money({ readOnly: true }),
    discountAmount: money({ readOnly: true }),
    taxAmount: money({ readOnly: true }),
    totalAmount: money({ readOnly: true }),
    signedName: serverText(),
    signedAt: serverTime(),
    signedIp: (0, import_fields7.text)({ access: { read: anyOf("canManageQuotes"), create: sys, update: sys }, ui: { itemView: { fieldMode: "read" } } }),
    sentAt: serverTime(),
    viewedAt: serverTime(),
    declinedReason: serverText(),
    isLatest: serverBool(true),
    /** `${lead}:${kind}` while this is the latest version, else null: one latest quote per lead and kind (5.8). */
    latestKey: serverKey(),
    lead: (0, import_fields7.relationship)({ ref: "Lead.quotes", ...ro }),
    customer: (0, import_fields7.relationship)({ ref: "Customer.quotes", ...ro }),
    site: (0, import_fields7.relationship)({ ref: "Site", ...ro }),
    preparedBy: (0, import_fields7.relationship)({ ref: "User", ...ro }),
    approvedBy: (0, import_fields7.relationship)({ ref: "User", ...ro }),
    options: (0, import_fields7.relationship)({ ref: "QuoteOption.quote", many: true, ...ro }),
    acceptedOption: (0, import_fields7.relationship)({ ref: "QuoteOption", ...ro }),
    acceptedPlanOffer: (0, import_fields7.relationship)({ ref: "QuotePlanOffer", ...ro }),
    order: (0, import_fields7.relationship)({ ref: "Order.quote", ...ro }),
    ticket: (0, import_fields7.relationship)({ ref: "ServiceTicket.quotes", ...ro }),
    previous: (0, import_fields7.relationship)({ ref: "Quote", ...ro }),
    ...trackingFields
  }
});
var viaQuote = (id) => ({ quote: quoteOwn(id) });
var QuoteOption = (0, import_core3.list)({
  access: staffOrCustomer(["canManageQuotes", "canManageTickets"], viaQuote),
  fields: {
    label: serverText(),
    description: serverText(),
    sortOrder: (0, import_fields7.integer)({ defaultValue: 0, ...ro }),
    isRecommended: serverBool(),
    subtotalAmount: money({ readOnly: true }),
    discountAmount: money({ readOnly: true }),
    taxAmount: money({ readOnly: true }),
    totalAmount: money({ readOnly: true }),
    quote: (0, import_fields7.relationship)({ ref: "Quote.options", ...ro }),
    lines: (0, import_fields7.relationship)({ ref: "QuoteLine.option", many: true, ...ro }),
    planOffers: (0, import_fields7.relationship)({ ref: "QuotePlanOffer.option", many: true, ...ro }),
    ...trackingFields
  }
});
var QuoteLine = (0, import_core3.list)({
  access: staffOrCustomer(["canManageQuotes", "canManageTickets"], (id) => ({ option: viaQuote(id) })),
  fields: {
    kind: status(["product", "labour", "delivery", "discount", "incentive", "fee"]),
    description: serverText(),
    quantity: (0, import_fields7.integer)({ defaultValue: 1, ...ro }),
    unitAmount: money({ readOnly: true }),
    taxAmount: money({ readOnly: true }),
    totalAmount: money({ readOnly: true }),
    snapshot: serverJson(),
    option: (0, import_fields7.relationship)({ ref: "QuoteOption.lines", ...ro }),
    product: (0, import_fields7.relationship)({ ref: "Product", ...ro }),
    incentiveProgram: (0, import_fields7.relationship)({ ref: "IncentiveProgram", ...ro }),
    ...trackingFields
  }
});
var PaymentPlanTemplate = (0, import_core3.list)({
  access: managed("public", "canManagePlans", { delete: false }),
  fields: {
    name: (0, import_fields7.text)({ validation: { isRequired: true } }),
    kind: choice(["full", "instalments", "milestones"], "instalments"),
    depositPercent: percent("20"),
    instalmentCount: (0, import_fields7.integer)({ defaultValue: 0, validation: { isRequired: true, min: 0, max: 60 } }),
    frequency: choice(["weekly", "monthly"], "monthly"),
    planFeePercent: percent("0"),
    minOrderAmount: money(),
    /** For milestones: [{ label, percent, trigger: on_order | on_delivery | on_commissioning }]. */
    milestones: (0, import_fields7.json)({ defaultValue: [] }),
    isActive: (0, import_fields7.checkbox)({ defaultValue: true }),
    sortOrder: (0, import_fields7.integer)({ defaultValue: 0 }),
    ...trackingFields
  }
});
var QuotePlanOffer = (0, import_core3.list)({
  access: staffOrCustomer(["canManageQuotes", "canManageTickets"], (id) => ({ option: viaQuote(id) })),
  fields: {
    label: serverText(),
    depositAmount: money({ readOnly: true }),
    instalmentAmount: money({ readOnly: true }),
    instalmentCount: (0, import_fields7.integer)({ defaultValue: 0, ...ro }),
    frequency: serverText(),
    planFeeAmount: money({ readOnly: true }),
    totalAmount: money({ readOnly: true }),
    schedule: serverJson(),
    option: (0, import_fields7.relationship)({ ref: "QuoteOption.planOffers", ...ro }),
    template: (0, import_fields7.relationship)({ ref: "PaymentPlanTemplate", ...ro }),
    ...trackingFields
  }
});
var IncentiveProgram = (0, import_core3.list)({
  access: managed("public", "canManageIncentives", { delete: false }),
  fields: {
    name: (0, import_fields7.text)({ validation: { isRequired: true } }),
    country: (0, import_fields7.text)(),
    kind: choice(["subsidy", "grant", "carbon_discount", "promo"], "subsidy"),
    amountType: choice(["fixed", "percent", "by_capacity"], "fixed"),
    /** fixed: minor units; percent: e.g. "25"; by_capacity: [{ maxM3, amount }]. */
    amountValue: (0, import_fields7.text)({ defaultValue: "0" }),
    capacityTable: (0, import_fields7.json)({ defaultValue: [] }),
    capAmount: money({ nullable: true }),
    treatment: choice(["off_price_now", "paid_to_customer_later"], "off_price_now"),
    requiredDocuments: (0, import_fields7.json)({ defaultValue: [] }),
    isActive: (0, import_fields7.checkbox)({ defaultValue: true }),
    infoUrl: (0, import_fields7.text)(),
    applications: (0, import_fields7.relationship)({ ref: "IncentiveApplication.program", many: true, ...ro }),
    ...trackingFields
  }
});
var IncentiveApplication = (0, import_core3.list)({
  access: staffOrCustomer(["canManageIncentives", "canManageOrders"], (id) => ({ customer: { id: { equals: id } } })),
  ui: { listView: { initialColumns: ["program", "status", "customer", "amount", "reference"] } },
  fields: {
    status: status(["draft", "submitted", "approved", "paid", "rejected", "withdrawn"]),
    version: version(),
    amount: money({ readOnly: true }),
    currencyCode: currency(),
    treatment: serverText(),
    reference: serverText(),
    submittedAt: serverTime(),
    decidedAt: serverTime(),
    paidAt: serverTime(),
    notes: serverText(),
    rejectionHandling: serverText(),
    program: (0, import_fields7.relationship)({ ref: "IncentiveProgram.applications", ...ro }),
    order: (0, import_fields7.relationship)({ ref: "Order.incentiveApplications", ...ro }),
    customer: (0, import_fields7.relationship)({ ref: "Customer", ...ro }),
    media: (0, import_fields7.relationship)({ ref: "Media.incentiveApplication", many: true }),
    ...trackingFields
  }
});

// features/keystone/models/orders.ts
var import_core4 = require("@keystone-6/core");
var import_fields9 = require("@keystone-6/core/fields");
var import_core5 = require("@keystone-6/core");
init_access();
var byCustomer = (id) => ({ customer: { id: { equals: id } } });
var ORDER_STAFF = ["canManageOrders", "canReadPayments", "canManageVisits", "canManageInventory"];
var Cart = (0, import_core4.list)({
  access: governed("canManageOrders"),
  fields: {
    tokenHash: (0, import_fields9.text)({ isIndexed: "unique", db: { isNullable: true }, access: { read: sys, create: sys, update: sys } }),
    status: status(["active", "converted", "abandoned"]),
    fulfilment: status(["delivery", "pickup"]),
    address: serverJson(),
    deliveryFeeAmount: money({ readOnly: true }),
    currencyCode: currency(),
    name: serverText(),
    email: serverText(),
    phone: serverText(),
    expiresAt: serverTime(),
    customer: (0, import_fields9.relationship)({ ref: "Customer", ...ro }),
    pickupBranch: (0, import_fields9.relationship)({ ref: "Branch", ...ro }),
    serviceArea: (0, import_fields9.relationship)({ ref: "ServiceArea", ...ro }),
    createdBy: (0, import_fields9.relationship)({ ref: "User", ...ro }),
    lines: (0, import_fields9.relationship)({ ref: "CartLine.cart", many: true, ...ro }),
    order: (0, import_fields9.relationship)({ ref: "Order.cart", ...ro }),
    ...trackingFields
  }
});
var CartLine = (0, import_core4.list)({
  access: governed("canManageOrders"),
  fields: {
    quantity: (0, import_fields9.integer)({ defaultValue: 1, ...ro }),
    unitAmount: money({ readOnly: true }),
    cart: (0, import_fields9.relationship)({ ref: "Cart.lines", ...ro }),
    product: (0, import_fields9.relationship)({ ref: "Product", ...ro }),
    ...trackingFields
  }
});
var ORDER_STATUSES = ["pending_payment", "confirmed", "preparing", "ready", "shipped", "out_for_install", "delivered", "installed", "completed", "closed", "cancelled"];
var Order = (0, import_core4.list)({
  access: staffOrCustomer([...ORDER_STAFF], byCustomer),
  ui: { labelField: "number", listView: { initialColumns: ["number", "status", "customer", "channel", "totalAmount", "paidAmount"] } },
  hooks: {
    // Totals are always recomputed on the server from lines (5.8); a client-sent total is never stored.
    resolveInput: ({ resolvedData }) => {
      const { subtotalAmount, totalAmount, paidAmount, refundedAmount, taxAmount, discountAmount, ...rest } = resolvedData;
      return rest;
    }
  },
  fields: {
    number: serverKey(),
    status: status(ORDER_STATUSES),
    version: version(),
    channel: status(["quote", "shop", "staff"]),
    publicCode: serverKey(),
    currencyCode: currency(),
    subtotalAmount: money({ readOnly: true }),
    discountAmount: money({ readOnly: true }),
    deliveryAmount: money({ readOnly: true }),
    taxAmount: money({ readOnly: true }),
    totalAmount: money({ readOnly: true }),
    paidAmount: money({ readOnly: true }),
    refundedAmount: money({ readOnly: true }),
    surveyFeeCreditAmount: money({ readOnly: true }),
    balanceAmount: (0, import_fields9.virtual)({
      field: import_core5.graphql.field({ type: import_core5.graphql.Int, resolve: (item) => Number(item.totalAmount ?? 0) - (Number(item.paidAmount ?? 0) - Number(item.refundedAmount ?? 0)) })
    }),
    fulfilment: status(["install", "delivery", "pickup", "service"]),
    /** Paid but stock could not be reserved at confirmation (two checkouts for the last unit); picking retries. */
    stockShort: serverBool(),
    /** Stock held for this order: [{ productId, locationId, quantity }]. */
    reservations: serverJson(),
    shippingAddress: serverJson(),
    trackingNumber: serverText(),
    carrier: serverText(),
    cancelReason: serverText(),
    cancelledAt: serverTime(),
    confirmedAt: serverTime(),
    pickedAt: serverTime(),
    deliveredAt: serverTime(),
    completedAt: serverTime(),
    customer: (0, import_fields9.relationship)({ ref: "Customer.orders", ...ro }),
    site: (0, import_fields9.relationship)({ ref: "Site", ...ro }),
    quote: (0, import_fields9.relationship)({ ref: "Quote.order", ...ro }),
    cart: (0, import_fields9.relationship)({ ref: "Cart.order", ...ro }),
    branch: (0, import_fields9.relationship)({ ref: "Branch", ...ro }),
    salesAgent: (0, import_fields9.relationship)({ ref: "User", ...ro }),
    lines: (0, import_fields9.relationship)({ ref: "OrderLine.order", many: true, ...ro }),
    payments: (0, import_fields9.relationship)({ ref: "Payment.order", many: true, ...ro }),
    sessions: (0, import_fields9.relationship)({ ref: "PaymentSession.order", many: true, ...ro }),
    refunds: (0, import_fields9.relationship)({ ref: "Refund.order", many: true, ...ro }),
    plan: (0, import_fields9.relationship)({ ref: "PaymentPlan.order", ...ro }),
    installation: (0, import_fields9.relationship)({ ref: "Installation.order", ...ro }),
    incentiveApplications: (0, import_fields9.relationship)({ ref: "IncentiveApplication.order", many: true, ...ro }),
    changes: (0, import_fields9.relationship)({ ref: "OrderChange.order", many: true, ...ro }),
    invoices: (0, import_fields9.relationship)({ ref: "Invoice.order", many: true, ...ro }),
    serializedUnits: (0, import_fields9.relationship)({ ref: "SerializedUnit.order", many: true, ...ro }),
    commissions: (0, import_fields9.relationship)({ ref: "Commission.order", many: true, ...ro }),
    referral: (0, import_fields9.relationship)({ ref: "Referral.order", ...ro }),
    systems: (0, import_fields9.relationship)({ ref: "InstalledSystem.order", many: true, ...ro }),
    ...trackingFields
  }
});
var OrderLine = (0, import_core4.list)({
  access: staffOrCustomer([...ORDER_STAFF], (id) => ({ order: byCustomer(id) })),
  fields: {
    kind: status(["product", "labour", "delivery", "discount", "incentive", "fee"]),
    name: serverText(),
    sku: serverText(),
    quantity: serverInt(1),
    unitAmount: money({ readOnly: true }),
    taxAmount: money({ readOnly: true }),
    totalAmount: money({ readOnly: true }),
    warrantyMonths: serverInt(0),
    snapshot: serverJson(),
    fulfilledQuantity: serverInt(0),
    returnedQuantity: serverInt(0),
    requiresInstallation: (0, import_fields9.checkbox)({ defaultValue: false, ...ro }),
    order: (0, import_fields9.relationship)({ ref: "Order.lines", ...ro }),
    product: (0, import_fields9.relationship)({ ref: "Product", ...ro }),
    ...trackingFields
  }
});
var OrderChange = (0, import_core4.list)({
  access: staffOrCustomer(["canManageOrders"], (id) => ({ order: byCustomer(id) })),
  fields: {
    status: status(["proposed", "approved", "rejected", "applied"]),
    version: version(),
    description: serverText(),
    differenceAmount: (0, import_fields9.integer)({ defaultValue: 0, ...ro }),
    linesJson: serverJson(),
    order: (0, import_fields9.relationship)({ ref: "Order.changes", ...ro }),
    createdBy: (0, import_fields9.relationship)({ ref: "User", ...ro }),
    ...trackingFields
  }
});
var PaymentProvider = (0, import_core4.list)({
  access: {
    operation: { query: () => true, create: anyOf("canManageSettings"), update: anyOf("canManageSettings"), delete: sys }
  },
  fields: {
    name: (0, import_fields9.text)({ validation: { isRequired: true } }),
    code: (0, import_fields9.text)({ isIndexed: "unique", validation: { isRequired: true, match: { regex: /^(stripe|mobile_money|bank_transfer|cash)$/, explanation: "One of stripe, mobile_money, bank_transfer, cash" } } }),
    isEnabled: (0, import_fields9.checkbox)({ defaultValue: true }),
    isOnline: (0, import_fields9.checkbox)({ defaultValue: false, ...ro }),
    /** Shown to the customer: till number, paybill, UPI id or bank details. */
    instructions: (0, import_fields9.text)({ ui: { displayMode: "textarea" } }),
    /** Names of env vars holding credentials (never the values). */
    credentialEnv: (0, import_fields9.json)({ defaultValue: {}, access: { read: anyOf("canManageSettings") } }),
    sortOrder: (0, import_fields9.integer)({ defaultValue: 0 }),
    ...trackingFields
  }
});
var sessionStaffOrOwn = staffOrCustomer(["canReadPayments", "canManagePayments"], byCustomer);
var PaymentSession = (0, import_core4.list)({
  access: sessionStaffOrOwn,
  ui: { listView: { initialColumns: ["purpose", "status", "amount", "provider", "customer", "expiresAt"] } },
  fields: {
    status: status(["pending", "authorized", "captured", "failed", "expired", "cancelled", "partially_refunded", "refunded", "unknown"]),
    version: version(),
    publicCode: serverKey(),
    amount: money({ readOnly: true }),
    currencyCode: currency(),
    purpose: status(["deposit", "full", "instalment", "balance", "payoff", "survey_fee", "service", "plan", "order_change"]),
    description: serverText(),
    providerRef: serverText(),
    clientSecret: (0, import_fields9.text)({ access: { read: sys, create: sys, update: sys }, ui: { itemView: { fieldMode: "hidden" } } }),
    idempotencyKeyHash: (0, import_fields9.text)({ isIndexed: "unique", db: { isNullable: true }, access: { read: sys, create: sys, update: sys }, ui: { itemView: { fieldMode: "hidden" } } }),
    expiresAt: serverTime(),
    capturedAt: serverTime(),
    lastCheckedAt: serverTime(),
    providerStatus: serverText(),
    provider: (0, import_fields9.relationship)({ ref: "PaymentProvider", ...ro }),
    order: (0, import_fields9.relationship)({ ref: "Order.sessions", ...ro }),
    installments: (0, import_fields9.relationship)({ ref: "Installment.sessions", many: true, ...ro }),
    subscription: (0, import_fields9.relationship)({ ref: "ServicePlanSubscription.sessions", ...ro }),
    ticket: (0, import_fields9.relationship)({ ref: "ServiceTicket", ...ro }),
    quote: (0, import_fields9.relationship)({ ref: "Quote", ...ro }),
    visit: (0, import_fields9.relationship)({ ref: "Visit", ...ro }),
    orderChange: (0, import_fields9.relationship)({ ref: "OrderChange", ...ro }),
    customer: (0, import_fields9.relationship)({ ref: "Customer", ...ro }),
    payments: (0, import_fields9.relationship)({ ref: "Payment.session", many: true, ...ro }),
    ...trackingFields
  }
});
var Payment = (0, import_core4.list)({
  access: staffOrCustomer(["canReadPayments", "canManagePayments"], byCustomer),
  ui: { listView: { initialColumns: ["receiptNumber", "status", "method", "amount", "reference", "customer", "receivedAt"] } },
  fields: {
    status: status(["submitted", "verified", "rejected", "captured", "partially_refunded", "refunded", "unknown"]),
    version: version(),
    method: status(["card", "mobile_money", "bank_transfer", "cash", "store_credit"]),
    amount: money({ readOnly: true }),
    currencyCode: currency(),
    reference: serverText(),
    /** provider code + normalised reference; unique so one M-Pesa code can't pay twice (5.8). */
    referenceKey: serverKey(),
    payerPhone: serverText(),
    receivedAt: serverTime(),
    verifiedAt: serverTime(),
    receiptNumber: serverKey(),
    rejectReason: serverText(),
    refundedAmount: money({ readOnly: true }),
    allocatedAmount: money({ readOnly: true }),
    provider: (0, import_fields9.relationship)({ ref: "PaymentProvider", ...ro }),
    session: (0, import_fields9.relationship)({ ref: "PaymentSession.payments", ...ro }),
    order: (0, import_fields9.relationship)({ ref: "Order.payments", ...ro }),
    customer: (0, import_fields9.relationship)({ ref: "Customer.payments", ...ro }),
    verifiedBy: (0, import_fields9.relationship)({ ref: "User", ...ro }),
    collectedBy: (0, import_fields9.relationship)({ ref: "User", ...ro }),
    allocations: (0, import_fields9.relationship)({ ref: "PaymentAllocation.payment", many: true, ...ro }),
    refunds: (0, import_fields9.relationship)({ ref: "Refund.payment", many: true, ...ro }),
    ...trackingFields
  }
});
var PaymentAllocation = (0, import_core4.list)({
  access: staffOrCustomer(["canReadPayments"], (id) => ({ payment: byCustomer(id) })),
  fields: {
    amount: money({ readOnly: true }),
    kind: status(["order", "installment", "subscription", "ticket", "visit", "credit", "order_change"]),
    payment: (0, import_fields9.relationship)({ ref: "Payment.allocations", ...ro }),
    order: (0, import_fields9.relationship)({ ref: "Order", ...ro }),
    installment: (0, import_fields9.relationship)({ ref: "Installment.allocations", ...ro }),
    subscription: (0, import_fields9.relationship)({ ref: "ServicePlanSubscription", ...ro }),
    ...trackingFields
  }
});
var Refund = (0, import_core4.list)({
  access: staffOrCustomer(["canReadPayments", "canIssueRefunds"], (id) => ({ order: byCustomer(id) })),
  fields: {
    status: status(["pending", "succeeded", "failed", "unknown"]),
    version: version(),
    amount: money({ readOnly: true }),
    currencyCode: currency(),
    reason: serverText(),
    providerRef: serverText(),
    payoutReference: serverText(),
    payment: (0, import_fields9.relationship)({ ref: "Payment.refunds", ...ro }),
    order: (0, import_fields9.relationship)({ ref: "Order.refunds", ...ro }),
    issuedBy: (0, import_fields9.relationship)({ ref: "User", ...ro }),
    ...trackingFields
  }
});
var PaymentWebhookEvent = (0, import_core4.list)({
  access: governed("canManagePayments"),
  fields: {
    providerEventId: serverKey(),
    type: serverText(),
    payloadHash: serverText(),
    status: status(["received", "processed", "ignored", "mismatch", "failed"]),
    processedAt: serverTime(),
    error: serverText(),
    provider: (0, import_fields9.relationship)({ ref: "PaymentProvider", ...ro }),
    ...trackingFields
  }
});
var PaymentPlan = (0, import_core4.list)({
  access: staffOrCustomer(["canReadPayments", "canManagePayments", "canManageOrders"], byCustomer),
  ui: { listView: { initialColumns: ["order", "status", "kind", "totalAmount", "paidAmount", "nextDueAt"] } },
  fields: {
    status: status(["pending", "active", "in_arrears", "defaulted", "completed", "settled_early", "cancelled"]),
    version: version(),
    kind: status(["instalments", "milestones"]),
    currencyCode: currency(),
    principalAmount: money({ readOnly: true }),
    planFeeAmount: money({ readOnly: true }),
    depositAmount: money({ readOnly: true }),
    totalAmount: money({ readOnly: true }),
    paidAmount: money({ readOnly: true }),
    startDate: serverTime(),
    frequency: serverText(),
    nextDueAt: serverTime(),
    order: (0, import_fields9.relationship)({ ref: "Order.plan", ...ro }),
    customer: (0, import_fields9.relationship)({ ref: "Customer.plans", ...ro }),
    template: (0, import_fields9.relationship)({ ref: "PaymentPlanTemplate", ...ro }),
    installments: (0, import_fields9.relationship)({ ref: "Installment.plan", many: true, ...ro }),
    ...trackingFields
  }
});
var Installment = (0, import_core4.list)({
  access: staffOrCustomer(["canReadPayments", "canManagePayments", "canManageOrders"], (id) => ({ plan: byCustomer(id) })),
  fields: {
    sequence: serverInt(1),
    label: serverText(),
    dueDate: serverTime(),
    amount: money({ readOnly: true }),
    paidAmount: money({ readOnly: true }),
    status: status(["scheduled", "due", "partially_paid", "overdue", "paid", "waived", "cancelled"]),
    version: version(),
    paidAt: serverTime(),
    waivedReason: serverText(),
    trigger: status(["date", "on_order", "on_delivery", "on_commissioning"]),
    remindedAt: serverTime(),
    plan: (0, import_fields9.relationship)({ ref: "PaymentPlan.installments", ...ro }),
    allocations: (0, import_fields9.relationship)({ ref: "PaymentAllocation.installment", many: true, ...ro }),
    sessions: (0, import_fields9.relationship)({ ref: "PaymentSession.installments", many: true, ...ro }),
    invoice: (0, import_fields9.relationship)({ ref: "Invoice.installment", ...ro }),
    ...trackingFields
  }
});
var Invoice = (0, import_core4.list)({
  access: staffOrCustomer(["canReadPayments", "canManageOrders"], byCustomer),
  fields: {
    number: serverKey(),
    status: status(["issued", "paid", "void"]),
    version: version(),
    issuedAt: serverTime(),
    dueAt: serverTime(),
    totalAmount: money({ readOnly: true }),
    currencyCode: currency(),
    linesJson: serverJson(),
    order: (0, import_fields9.relationship)({ ref: "Order.invoices", ...ro }),
    customer: (0, import_fields9.relationship)({ ref: "Customer", ...ro }),
    installment: (0, import_fields9.relationship)({ ref: "Installment.invoice", ...ro }),
    ...trackingFields
  }
});

// features/keystone/models/field.ts
var import_core6 = require("@keystone-6/core");
var import_fields11 = require("@keystone-6/core/fields");
init_access();
var byCustomer2 = (id) => ({ customer: { id: { equals: id } } });
var CHECKLIST_KINDS = ["survey_farm", "survey_kitchen", "pre_install", "install", "commissioning", "follow_up", "service", "delivery", "maintenance"];
var ChecklistTemplate = (0, import_core6.list)({
  access: managed("canAccessDashboard", "canManageSettings"),
  fields: {
    name: (0, import_fields11.text)({ validation: { isRequired: true } }),
    kind: choice(CHECKLIST_KINDS, "survey_farm"),
    isActive: (0, import_fields11.checkbox)({ defaultValue: true }),
    items: (0, import_fields11.relationship)({ ref: "ChecklistItem.template", many: true }),
    ...trackingFields
  }
});
var ChecklistItem = (0, import_core6.list)({
  access: managed("canAccessDashboard", "canManageSettings"),
  fields: {
    prompt: (0, import_fields11.text)({ validation: { isRequired: true } }),
    helpText: (0, import_fields11.text)(),
    inputType: choice(["yes_no", "number", "text", "choice", "photo"], "yes_no"),
    choices: (0, import_fields11.json)({ defaultValue: [] }),
    unit: (0, import_fields11.text)(),
    isRequired: (0, import_fields11.checkbox)({ defaultValue: true }),
    sortOrder: (0, import_fields11.integer)({ defaultValue: 0 }),
    template: (0, import_fields11.relationship)({ ref: "ChecklistTemplate.items" }),
    ...trackingFields
  }
});
var VISIT_TYPES = ["survey", "delivery", "install", "commissioning", "follow_up", "service", "maintenance"];
var VISIT_STATUSES = ["requested", "scheduled", "rescheduled", "en_route", "on_site", "completed", "cancelled", "no_access"];
var Visit = (0, import_core6.list)({
  access: {
    operation: {
      query: ({ session }) => has(session, "canManageVisits") || has(session, "canDoFieldWork") || has(session, "canManageTickets") || has(session, "canManageSystems") || has(session, "canManageOrders") || Boolean(session?.data?.customer?.id),
      create: sys,
      update: sys,
      delete: sys
    },
    filter: {
      query: ({ session }) => {
        if (has(session, "canManageVisits") || has(session, "canManageTickets") || has(session, "canManageSystems") || has(session, "canManageOrders")) return true;
        if (has(session, "canDoFieldWork")) return { technicians: { some: { id: { equals: session.itemId } } } };
        const c = session?.data?.customer?.id;
        return c ? byCustomer2(c) : false;
      }
    }
  },
  ui: { labelField: "number", listView: { initialColumns: ["number", "type", "status", "scheduledDate", "slotIndex", "customer"] } },
  fields: {
    number: serverKey(),
    type: status(VISIT_TYPES),
    status: status(VISIT_STATUSES),
    version: version(),
    scheduledDate: serverDay(),
    slotIndex: (0, import_fields11.integer)({ ...ro }),
    windowStart: serverTime(),
    windowEnd: serverTime(),
    checkInAt: serverTime(),
    checkInLat: geo(),
    checkInLng: geo(),
    checkOutAt: serverTime(),
    checklistAnswers: serverJson(),
    outcome: serverText(),
    notes: serverText(),
    customerSignature: (0, import_fields11.text)({ access: { read: anyOf("canManageVisits", "canDoFieldWork", "canManageSystems"), create: sys, update: sys }, ui: { itemView: { fieldMode: "read" } } }),
    signedName: serverText(),
    publicCode: serverKey(),
    cancelReason: serverText(),
    cancelledBy: serverText(),
    feeAmount: money({ readOnly: true }),
    feePaid: serverBool(),
    dueAt: serverTime(),
    customer: (0, import_fields11.relationship)({ ref: "Customer", ...ro }),
    site: (0, import_fields11.relationship)({ ref: "Site", ...ro }),
    lead: (0, import_fields11.relationship)({ ref: "Lead.visits", ...ro }),
    installation: (0, import_fields11.relationship)({ ref: "Installation.visits", ...ro }),
    ticket: (0, import_fields11.relationship)({ ref: "ServiceTicket.visits", ...ro }),
    system: (0, import_fields11.relationship)({ ref: "InstalledSystem.visits", ...ro }),
    subscription: (0, import_fields11.relationship)({ ref: "ServicePlanSubscription.visits", ...ro }),
    branch: (0, import_fields11.relationship)({ ref: "Branch", ...ro }),
    technicians: (0, import_fields11.relationship)({ ref: "User.visits", many: true, ...ro }),
    slotUsages: (0, import_fields11.relationship)({ ref: "VisitSlotUsage.visit", many: true, ...ro }),
    media: (0, import_fields11.relationship)({ ref: "Media.visit", many: true }),
    partsUsed: (0, import_fields11.relationship)({ ref: "PartUsage.visit", many: true, ...ro }),
    survey: (0, import_fields11.relationship)({ ref: "SiteSurvey.visit", ...ro }),
    training: (0, import_fields11.relationship)({ ref: "TrainingRecord.visit", many: true, ...ro }),
    readings: (0, import_fields11.relationship)({ ref: "SystemReading.visit", many: true, ...ro }),
    ...trackingFields
  }
});
var VisitSlotUsage = (0, import_core6.list)({
  db: { extendPrismaSchema: (schema) => schema.replace(/\}\s*$/, "  @@unique([technicianId, date, slotIndex])\n}") },
  access: governed2(),
  fields: {
    date: (0, import_fields11.calendarDay)({ validation: { isRequired: true }, ...ro }),
    slotIndex: (0, import_fields11.integer)({ validation: { isRequired: true }, ...ro }),
    technician: (0, import_fields11.relationship)({ ref: "User", ...ro }),
    visit: (0, import_fields11.relationship)({ ref: "Visit.slotUsages", ...ro }),
    ...trackingFields
  }
});
function governed2() {
  return { operation: { query: anyOf("canManageVisits", "canDoFieldWork"), create: sys, update: sys, delete: sys } };
}
var TechnicianTimeOff = (0, import_core6.list)({
  access: managed(["canManageVisits", "canDoFieldWork"], "canManageVisits"),
  fields: {
    date: (0, import_fields11.calendarDay)({ validation: { isRequired: true } }),
    reason: (0, import_fields11.text)(),
    technician: (0, import_fields11.relationship)({ ref: "User.timeOff" }),
    ...trackingFields
  }
});
var SiteSurvey = (0, import_core6.list)({
  access: staffOrCustomer(["canManageVisits", "canDoFieldWork", "canManageQuotes", "canManageLeads"], (id) => ({ site: byCustomer2(id) })),
  fields: {
    feasibility: status(["feasible", "feasible_with_work", "not_feasible"]),
    measuredFeedKgPerDay: qty(),
    waterOk: serverBool(),
    spaceOk: serverBool(),
    soilType: serverText(),
    floodRisk: serverText(),
    pipeRunM: qty(),
    pumpNeeded: serverBool(),
    extraWork: serverJson(),
    notes: serverText(),
    visit: (0, import_fields11.relationship)({ ref: "Visit.survey", ...ro }),
    site: (0, import_fields11.relationship)({ ref: "Site", ...ro }),
    recommendedProduct: (0, import_fields11.relationship)({ ref: "Product", ...ro }),
    ...trackingFields
  }
});
var INSTALLATION_STATUSES = ["awaiting_site_prep", "ready_to_schedule", "scheduled", "in_progress", "installed", "commissioned", "on_hold", "cancelled"];
var Installation = (0, import_core6.list)({
  access: staffOrCustomer(["canManageVisits", "canManageOrders", "canDoFieldWork", "canManageSystems"], byCustomer2),
  ui: { labelField: "number", listView: { initialColumns: ["number", "status", "customer", "targetDate"] } },
  fields: {
    number: serverKey(),
    status: status(INSTALLATION_STATUSES),
    version: version(),
    targetDate: serverDay(),
    holdReason: serverText(),
    heldFrom: serverText(),
    overrideReason: serverText(),
    order: (0, import_fields11.relationship)({ ref: "Order.installation", ...ro }),
    site: (0, import_fields11.relationship)({ ref: "Site", ...ro }),
    customer: (0, import_fields11.relationship)({ ref: "Customer", ...ro }),
    product: (0, import_fields11.relationship)({ ref: "Product", ...ro }),
    prepTasks: (0, import_fields11.relationship)({ ref: "SitePrepTask.installation", many: true, ...ro }),
    visits: (0, import_fields11.relationship)({ ref: "Visit.installation", many: true, ...ro }),
    system: (0, import_fields11.relationship)({ ref: "InstalledSystem.installation", ...ro }),
    media: (0, import_fields11.relationship)({ ref: "Media.installation", many: true }),
    ...trackingFields
  }
});
var SitePrepTask = (0, import_core6.list)({
  access: staffOrCustomer(["canManageVisits", "canManageOrders", "canDoFieldWork"], (id) => ({ installation: byCustomer2(id) })),
  fields: {
    prompt: serverText(),
    helpText: serverText(),
    sortOrder: serverInt(0),
    isRequired: serverBool(true),
    status: status(["pending", "done", "waived"]),
    version: version(),
    doneAt: serverTime(),
    doneBy: serverText(),
    note: serverText(),
    installation: (0, import_fields11.relationship)({ ref: "Installation.prepTasks", ...ro }),
    media: (0, import_fields11.relationship)({ ref: "Media.sitePrepTask", many: true }),
    ...trackingFields
  }
});
var TrainingRecord = (0, import_core6.list)({
  access: staffOrCustomer(["canManageVisits", "canDoFieldWork", "canManageSystems"], (id) => ({ system: byCustomer2(id) })),
  fields: {
    traineeName: serverText(),
    relationToOwner: serverText(),
    topics: serverJson(),
    language: serverText(),
    at: serverTime(),
    visit: (0, import_fields11.relationship)({ ref: "Visit.training", ...ro }),
    system: (0, import_fields11.relationship)({ ref: "InstalledSystem.training", ...ro }),
    ...trackingFields
  }
});
var PartUsage = (0, import_core6.list)({
  access: { operation: { query: anyOf("canManageVisits", "canDoFieldWork", "canManageInventory", "canManageTickets"), create: sys, update: sys, delete: sys } },
  fields: {
    quantity: serverInt(1),
    unitAmount: money({ readOnly: true }),
    chargeable: serverBool(),
    visit: (0, import_fields11.relationship)({ ref: "Visit.partsUsed", ...ro }),
    product: (0, import_fields11.relationship)({ ref: "Product", ...ro }),
    fromLocation: (0, import_fields11.relationship)({ ref: "StockLocation", ...ro }),
    ...trackingFields
  }
});

// features/keystone/models/service.ts
var import_core7 = require("@keystone-6/core");
var import_fields13 = require("@keystone-6/core/fields");
var import_fields_document2 = require("@keystone-6/fields-document");
init_access();
init_time();
var byCustomer3 = (id) => ({ customer: { id: { equals: id } } });
var SYSTEM_STAFF = ["canManageSystems", "canManageTickets", "canManageVisits", "canDoFieldWork", "canManagePlans"];
var SYSTEM_STATUSES = ["commissioned", "active", "underperforming", "not_working", "inactive", "decommissioned"];
var InstalledSystem = (0, import_core7.list)({
  access: staffOrCustomer([...SYSTEM_STAFF], byCustomer3),
  ui: { labelField: "number", listView: { initialColumns: ["number", "status", "customer", "product", "commissionedAt", "nextCheckDueAt"] } },
  fields: {
    number: serverKey(),
    publicCode: serverKey(),
    status: status(SYSTEM_STATUSES),
    version: version(),
    statusReason: serverText(),
    installedAt: serverTime(),
    commissionedAt: serverTime(),
    lastCheckedAt: serverTime(),
    lastCheckResult: serverText(),
    nextCheckDueAt: serverTime(),
    notes: serverText(),
    customer: (0, import_fields13.relationship)({ ref: "Customer.systems", ...ro }),
    site: (0, import_fields13.relationship)({ ref: "Site", ...ro }),
    product: (0, import_fields13.relationship)({ ref: "Product", ...ro }),
    serializedUnit: (0, import_fields13.relationship)({ ref: "SerializedUnit.installedSystem", ...ro }),
    order: (0, import_fields13.relationship)({ ref: "Order.systems", ...ro }),
    installation: (0, import_fields13.relationship)({ ref: "Installation.system", ...ro }),
    warranties: (0, import_fields13.relationship)({ ref: "WarrantyCoverage.system", many: true, ...ro }),
    readings: (0, import_fields13.relationship)({ ref: "SystemReading.system", many: true, ...ro }),
    tickets: (0, import_fields13.relationship)({ ref: "ServiceTicket.system", many: true, ...ro }),
    subscriptions: (0, import_fields13.relationship)({ ref: "ServicePlanSubscription.system", many: true, ...ro }),
    visits: (0, import_fields13.relationship)({ ref: "Visit.system", many: true, ...ro }),
    training: (0, import_fields13.relationship)({ ref: "TrainingRecord.system", many: true, ...ro }),
    ...trackingFields
  }
});
var WarrantyCoverage = (0, import_core7.list)({
  access: staffOrCustomer([...SYSTEM_STAFF], (id) => ({ system: byCustomer3(id) })),
  fields: {
    component: status(["reactor", "appliances", "gas_line", "workmanship"]),
    version: version(),
    startsAt: serverTime(),
    endsAt: serverTime(),
    terms: serverText(),
    isVoid: serverBool(),
    voidReason: serverText(),
    system: (0, import_fields13.relationship)({ ref: "InstalledSystem.warranties", ...ro }),
    ...trackingFields
  }
});
var SystemReading = (0, import_core7.list)({
  access: staffOrCustomer([...SYSTEM_STAFF, "canReadReports"], (id) => ({ system: byCustomer3(id) })),
  fields: {
    at: serverTime(),
    source: status(["customer", "technician", "call", "meter"]),
    working: serverBool(true),
    cookingHours: qty(),
    pressureKpa: qty(),
    feedKg: qty(),
    waterL: qty(),
    slurryUsed: serverBool(),
    problem: serverText(),
    system: (0, import_fields13.relationship)({ ref: "InstalledSystem.readings", ...ro }),
    visit: (0, import_fields13.relationship)({ ref: "Visit.readings", ...ro }),
    recordedBy: (0, import_fields13.relationship)({ ref: "User", ...ro }),
    ...trackingFields
  }
});
var TICKET_STATUSES = ["open", "triaged", "phone_resolved", "visit_scheduled", "in_progress", "awaiting_customer_approval", "resolved", "reopened", "closed", "cancelled"];
var TICKET_CATEGORIES = ["no_gas", "low_pressure", "smell", "leak", "stove_fault", "slurry_overflow", "other"];
var ServiceTicket = (0, import_core7.list)({
  access: staffOrCustomer(["canManageTickets", "canManageSystems", "canManageVisits", "canDoFieldWork"], byCustomer3),
  ui: { labelField: "number", listView: { initialColumns: ["number", "status", "category", "customer", "responseDueAt"] } },
  fields: {
    number: serverKey(),
    status: status(TICKET_STATUSES),
    version: version(),
    effectiveStatus: (0, import_fields13.virtual)({ field: import_core7.graphql.field({ type: import_core7.graphql.String, resolve: (item) => ticketEffectiveStatus(item, /* @__PURE__ */ new Date()) }) }),
    pastTarget: (0, import_fields13.virtual)({ field: import_core7.graphql.field({ type: import_core7.graphql.Boolean, resolve: (item) => ticketPastTarget(item, /* @__PURE__ */ new Date()) }) }),
    channel: status(["portal", "public_form", "phone", "follow_up"]),
    category: status(TICKET_CATEGORIES),
    severity: status(["normal", "urgent"]),
    description: serverText(),
    callbackPhone: serverText(),
    responseDueAt: serverTime(),
    firstResponseAt: serverTime(),
    resolvedAt: serverTime(),
    closedAt: serverTime(),
    resolution: serverText(),
    warrantyDecision: status(["pending", "covered", "not_covered", "goodwill"]),
    warrantyNote: serverText(),
    supplierClaim: serverBool(),
    partReplaced: serverText(),
    customerConfirmed: serverBool(),
    system: (0, import_fields13.relationship)({ ref: "InstalledSystem.tickets", ...ro }),
    customer: (0, import_fields13.relationship)({ ref: "Customer.tickets", ...ro }),
    assignedTo: (0, import_fields13.relationship)({ ref: "User", ...ro }),
    visits: (0, import_fields13.relationship)({ ref: "Visit.ticket", many: true, ...ro }),
    quotes: (0, import_fields13.relationship)({ ref: "Quote.ticket", many: true, ...ro }),
    events: (0, import_fields13.relationship)({ ref: "TicketEvent.ticket", many: true, ...ro }),
    media: (0, import_fields13.relationship)({ ref: "Media.ticket", many: true }),
    ...trackingFields
  }
});
var TicketEvent = (0, import_core7.list)({
  access: {
    operation: { query: ({ session }) => has(session, "canManageTickets") || has(session, "canDoFieldWork") || Boolean(session?.data?.customer?.id), create: sys, update: sys, delete: sys },
    filter: {
      query: ({ session }) => has(session, "canManageTickets") || has(session, "canDoFieldWork") ? true : session?.data?.customer?.id ? { isCustomerVisible: { equals: true }, ticket: byCustomer3(session.data.customer.id) } : false
    }
  },
  fields: {
    type: status(["note", "status", "call", "customer_message"]),
    body: serverText(),
    isCustomerVisible: serverBool(),
    ticket: (0, import_fields13.relationship)({ ref: "ServiceTicket.events", ...ro }),
    user: (0, import_fields13.relationship)({ ref: "User", ...ro }),
    ...trackingFields
  }
});
var ServicePlan = (0, import_core7.list)({
  access: published("canManagePlans"),
  fields: {
    name: (0, import_fields13.text)({ validation: { isRequired: true } }),
    slug: (0, import_fields13.text)({ isIndexed: "unique", validation: { isRequired: true } }),
    description: (0, import_fields13.text)({ ui: { displayMode: "textarea" } }),
    priceAmount: money(),
    currencyCode: currency(),
    billing: choice(["yearly", "monthly"], "yearly"),
    visitsPerYear: (0, import_fields13.integer)({ defaultValue: 1 }),
    partsDiscountPercent: percent("0"),
    priorityResponse: (0, import_fields13.checkbox)({ defaultValue: false }),
    includedItems: (0, import_fields13.json)({ defaultValue: [] }),
    isPublished: (0, import_fields13.checkbox)({ defaultValue: true }),
    subscriptions: (0, import_fields13.relationship)({ ref: "ServicePlanSubscription.plan", many: true, ...ro }),
    ...trackingFields
  }
});
var ServicePlanSubscription = (0, import_core7.list)({
  access: staffOrCustomer(["canManagePlans", "canManageSystems", "canReadPayments"], byCustomer3),
  fields: {
    status: status(["pending_payment", "active", "renewal_due", "grace", "lapsed", "cancelled"]),
    version: version(),
    effectiveStatus: (0, import_fields13.virtual)({ field: import_core7.graphql.field({ type: import_core7.graphql.String, resolve: (item) => subscriptionEffectiveStatus(item, /* @__PURE__ */ new Date()) }) }),
    priceAmount: money({ readOnly: true }),
    currencyCode: currency(),
    billing: serverText(),
    startedAt: serverTime(),
    currentPeriodStart: serverTime(),
    currentPeriodEnd: serverTime(),
    visitsUsed: (0, import_fields13.integer)({ defaultValue: 0, ...ro }),
    autoRenew: serverBool(true),
    cancelledAt: serverTime(),
    cancelReason: serverText(),
    refundAmount: money({ readOnly: true }),
    plan: (0, import_fields13.relationship)({ ref: "ServicePlan.subscriptions", ...ro }),
    system: (0, import_fields13.relationship)({ ref: "InstalledSystem.subscriptions", ...ro }),
    customer: (0, import_fields13.relationship)({ ref: "Customer.subscriptions", ...ro }),
    sessions: (0, import_fields13.relationship)({ ref: "PaymentSession.subscription", many: true, ...ro }),
    visits: (0, import_fields13.relationship)({ ref: "Visit.subscription", many: true, ...ro }),
    ...trackingFields
  }
});
var TroubleshootingGuide = (0, import_core7.list)({
  access: published(["canManageTickets", "canManageSettings"]),
  fields: {
    title: (0, import_fields13.text)({ validation: { isRequired: true } }),
    slug: (0, import_fields13.text)({ isIndexed: "unique", validation: { isRequired: true } }),
    symptomCategory: choice(TICKET_CATEGORIES, "other"),
    steps: (0, import_fields_document2.document)({ formatting: true, links: true, dividers: true }),
    stepsText: (0, import_fields13.text)({ ui: { displayMode: "textarea", description: "Plain steps, one per line (used on phones and in the ticket triage panel)" } }),
    appliesTo: (0, import_fields13.relationship)({ ref: "Product.guides", many: true }),
    language: (0, import_fields13.text)({ defaultValue: "en" }),
    isPublished: (0, import_fields13.checkbox)({ defaultValue: true }),
    ...trackingFields
  }
});
var Resource = (0, import_core7.list)({
  access: published(["canManageCatalog", "canManageSettings"]),
  fields: {
    title: (0, import_fields13.text)({ validation: { isRequired: true } }),
    kind: choice(["manual", "video", "guide"], "manual"),
    file: (0, import_fields13.file)({ storage: "biogas_files" }),
    url: (0, import_fields13.text)(),
    language: (0, import_fields13.text)({ defaultValue: "en" }),
    isPublished: (0, import_fields13.checkbox)({ defaultValue: true }),
    products: (0, import_fields13.relationship)({ ref: "Product.resources", many: true }),
    ...trackingFields
  }
});
var Referral = (0, import_core7.list)({
  access: staffOrCustomer(["canManageCommissions", "canManageLeads", "canReadPayments"], (id) => ({ referrer: { id: { equals: id } } })),
  fields: {
    code: serverText(),
    status: status(["pending", "qualified", "approved", "rewarded", "void"]),
    version: version(),
    rewardAmount: money({ readOnly: true }),
    currencyCode: currency(),
    rewardKind: serverText(),
    qualifiedAt: serverTime(),
    rewardedAt: serverTime(),
    voidReason: serverText(),
    referrer: (0, import_fields13.relationship)({ ref: "Customer.referralsMade", ...ro }),
    lead: (0, import_fields13.relationship)({ ref: "Lead.referral", ...ro }),
    order: (0, import_fields13.relationship)({ ref: "Order.referral", ...ro }),
    ...trackingFields
  }
});
var Commission = (0, import_core7.list)({
  access: {
    operation: { query: ({ session }) => has(session, "canManageCommissions") || has(session, "canManageLeads"), create: sys, update: sys, delete: sys },
    // An agent sees their own commission (section 2).
    filter: { query: ({ session }) => has(session, "canManageCommissions") ? true : { agent: { id: { equals: session?.itemId ?? "" } } } }
  },
  fields: {
    status: status(["accrued", "approved", "paid", "clawed_back"]),
    version: version(),
    basisAmount: money({ readOnly: true }),
    amount: money({ readOnly: true }),
    currencyCode: currency(),
    rule: serverJson(),
    approvedAt: serverTime(),
    paidAt: serverTime(),
    clawedBackAt: serverTime(),
    agent: (0, import_fields13.relationship)({ ref: "User.commissions", ...ro }),
    order: (0, import_fields13.relationship)({ ref: "Order.commissions", ...ro }),
    ...trackingFields
  }
});
var CommissionRule = (0, import_core7.list)({
  access: managed(["canManageCommissions", "canManageSettings"], ["canManageCommissions", "canManageSettings"]),
  fields: {
    name: (0, import_fields13.text)({ validation: { isRequired: true } }),
    type: choice(["percent_of_order", "fixed_per_system"], "percent_of_order"),
    /** percent ("3.5") or minor units ("5000"). */
    value: (0, import_fields13.text)({ defaultValue: "0", validation: { isRequired: true } }),
    isActive: (0, import_fields13.checkbox)({ defaultValue: true }),
    ...trackingFields
  }
});
var Story = (0, import_core7.list)({
  access: published("canManageSettings"),
  fields: {
    title: (0, import_fields13.text)({ validation: { isRequired: true } }),
    slug: (0, import_fields13.text)({ isIndexed: "unique", validation: { isRequired: true } }),
    customerName: (0, import_fields13.text)(),
    location: (0, import_fields13.text)(),
    body: (0, import_fields13.text)({ ui: { displayMode: "textarea" } }),
    imageUrl: (0, import_fields13.text)(),
    savingsText: (0, import_fields13.text)(),
    isPublished: (0, import_fields13.checkbox)({ defaultValue: true }),
    ...trackingFields
  }
});
var Faq = (0, import_core7.list)({
  access: published("canManageSettings"),
  fields: {
    question: (0, import_fields13.text)({ validation: { isRequired: true } }),
    answer: (0, import_fields13.text)({ ui: { displayMode: "textarea" }, validation: { isRequired: true } }),
    category: (0, import_fields13.text)({ defaultValue: "general" }),
    sortOrder: (0, import_fields13.integer)({ defaultValue: 0 }),
    isPublished: (0, import_fields13.checkbox)({ defaultValue: true }),
    ...trackingFields
  }
});

// features/keystone/models/OAuthApp.ts
var import_core8 = require("@keystone-6/core");
var import_fields15 = require("@keystone-6/core/fields");
init_access();

// features/keystone/mcp-oauth/core.ts
var import_node_crypto = __toESM(require("node:crypto"));
var MCP_SCOPES = ["mcp:read", "mcp:write"];
var MCP_ACCESS_PREFIX = "mcp_at_";
var ACCESS_TOKEN_TTL_SECONDS = 60 * 60;
var REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
var AUTHORIZATION_CODE_TTL_MS = 5 * 60 * 1e3;
var CONSENT_TICKET_TTL_MS = 10 * 60 * 1e3;
var DEVELOPMENT_SECRET = "this secret should only be used in testing";
function secret() {
  return process.env.SESSION_SECRET || DEVELOPMENT_SECRET;
}
function randomToken(prefix, bytes = 32) {
  return `${prefix}${import_node_crypto.default.randomBytes(bytes).toString("base64url")}`;
}
function digestToken(token, purpose = "mcp-oauth-token") {
  return import_node_crypto.default.createHmac("sha256", secret()).update(`${purpose}\0${token}`, "utf8").digest("hex");
}
function bearerToken(header) {
  const value = Array.isArray(header) ? header[0] : header;
  if (typeof value !== "string") return null;
  const match = /^Bearer\s+(\S+)\s*$/i.exec(value);
  return match ? match[1] : null;
}
function isMcpAccessToken(token) {
  return typeof token === "string" && token.startsWith(MCP_ACCESS_PREFIX) && token.length > MCP_ACCESS_PREFIX.length;
}
function storedScopes(value) {
  return Array.isArray(value) ? MCP_SCOPES.filter((scope) => value.includes(scope)) : [];
}

// features/keystone/models/OAuthApp.ts
var OAuthApp = (0, import_core8.list)({
  access: {
    operation: {
      query: permissions.canManageUsers,
      create: permissions.canManageUsers,
      update: permissions.canManageUsers,
      delete: permissions.canManageUsers
    }
  },
  fields: {
    name: (0, import_fields15.text)({
      validation: {
        isRequired: true
      }
    }),
    clientId: (0, import_fields15.text)({
      isIndexed: "unique",
      hooks: {
        resolveInput: ({ operation, resolvedData }) => {
          if (operation === "create" && !resolvedData.clientId) {
            return randomToken("mcp_cl_", 18);
          }
          return resolvedData.clientId;
        }
      },
      ui: {
        createView: { fieldMode: "hidden" },
        itemView: { fieldMode: "read" },
        description: "Auto-generated unique identifier for your application."
      }
    }),
    clientSecret: (0, import_fields15.text)({
      access: {
        read: () => false
      },
      hooks: {
        resolveInput: ({ resolvedData }) => {
          if (resolvedData.clientSecret) {
            return digestToken(resolvedData.clientSecret, "oauth-client-secret");
          }
          return void 0;
        }
      },
      ui: {
        createView: { fieldMode: "hidden" },
        itemView: { fieldMode: "hidden" },
        description: "Stored only as a digest. Public MCP clients have no secret."
      }
    }),
    tokenEndpointAuthMethod: (0, import_fields15.select)({
      options: [
        { label: "Client secret (POST)", value: "client_secret_post" },
        { label: "Client secret (Basic)", value: "client_secret_basic" },
        { label: "None (public PKCE client)", value: "none" }
      ],
      defaultValue: "client_secret_post",
      ui: {
        description: "How the app authenticates at the token endpoint. MCP clients are public (none)."
      }
    }),
    redirectUris: (0, import_fields15.json)({
      defaultValue: [],
      ui: {
        description: "Array of allowed redirect URIs for OAuth callbacks"
      }
    }),
    scopes: (0, import_fields15.json)({
      defaultValue: [...MCP_SCOPES],
      ui: {
        description: "Array of allowed OAuth scopes. MCP scopes only narrow the signed-in user's own access."
      }
    }),
    webhookUrl: (0, import_fields15.text)({
      ui: {
        description: "URL to receive webhook notifications"
      }
    }),
    status: (0, import_fields15.select)({
      options: [
        { label: "Active", value: "active" },
        { label: "Suspended", value: "suspended" },
        { label: "Pending", value: "pending" }
      ],
      defaultValue: "active"
    }),
    installUrl: (0, import_fields15.text)({
      ui: {
        description: "URL where users can install this app"
      }
    }),
    uninstallUrl: (0, import_fields15.text)({
      ui: {
        description: "URL to handle app uninstallation"
      }
    }),
    description: (0, import_fields15.text)({
      ui: {
        displayMode: "textarea"
      }
    }),
    metadata: (0, import_fields15.json)({
      defaultValue: {},
      ui: {
        description: "Additional app-specific configuration and settings"
      }
    }),
    developerEmail: (0, import_fields15.text)(),
    privacyPolicyUrl: (0, import_fields15.text)(),
    termsOfServiceUrl: (0, import_fields15.text)(),
    supportUrl: (0, import_fields15.text)(),
    ...trackingFields
  },
  ui: {
    labelField: "name",
    listView: {
      initialColumns: ["name", "clientId", "status", "createdAt"]
    }
  }
});

// features/keystone/models/OAuthToken.ts
var import_core10 = require("@keystone-6/core");
var import_fields16 = require("@keystone-6/core/fields");
init_access();
var digestTokenInput = {
  resolveInput: ({ resolvedData, fieldKey }) => resolvedData[fieldKey] ? digestToken(resolvedData[fieldKey]) : resolvedData[fieldKey]
};
var OAuthToken = (0, import_core10.list)({
  access: {
    operation: {
      query: permissions.canManageUsers,
      create: permissions.canManageUsers,
      update: permissions.canManageUsers,
      delete: permissions.canManageUsers
    }
  },
  fields: {
    tokenType: (0, import_fields16.select)({
      options: [
        { label: "Authorization Code", value: "authorization_code" },
        { label: "Access Token", value: "access_token" },
        { label: "Refresh Token", value: "refresh_token" }
      ],
      validation: {
        isRequired: true
      }
    }),
    token: (0, import_fields16.text)({
      access: { read: () => false },
      validation: {
        isRequired: true
      },
      isIndexed: "unique",
      hooks: digestTokenInput
    }),
    clientId: (0, import_fields16.text)({
      validation: {
        isRequired: true
      },
      isIndexed: true
    }),
    user: (0, import_fields16.relationship)({
      ref: "User",
      ui: {
        description: "The user who authorized this token"
      }
    }),
    scopes: (0, import_fields16.json)({
      defaultValue: [],
      ui: {
        description: "Array of granted scopes"
      }
    }),
    redirectUri: (0, import_fields16.text)({
      ui: {
        description: "The redirect URI used during authorization"
      }
    }),
    resource: (0, import_fields16.text)({
      ui: {
        description: "The MCP endpoint (RFC 8707 resource) this grant is for"
      }
    }),
    expiresAt: (0, import_fields16.timestamp)({
      ui: {
        description: "When this token expires"
      }
    }),
    isRevoked: (0, import_fields16.select)({
      options: [
        { label: "Active", value: "false" },
        { label: "Revoked", value: "true" }
      ],
      defaultValue: "false"
    }),
    authorizationCode: (0, import_fields16.text)({
      access: { read: () => false },
      hooks: digestTokenInput,
      ui: {
        description: "The authorization code that was exchanged for this token (for access tokens)"
      }
    }),
    refreshToken: (0, import_fields16.text)({
      access: { read: () => false },
      hooks: digestTokenInput,
      ui: {
        description: "Associated refresh token (for access tokens)"
      }
    }),
    accessToken: (0, import_fields16.text)({
      access: { read: () => false },
      hooks: digestTokenInput,
      ui: {
        description: "Associated access token (for refresh tokens)"
      }
    }),
    state: (0, import_fields16.text)({
      ui: {
        description: "OAuth state parameter for CSRF protection"
      }
    }),
    codeChallenge: (0, import_fields16.text)({
      ui: {
        description: "PKCE code challenge"
      }
    }),
    codeChallengeMethod: (0, import_fields16.select)({
      options: [
        { label: "Plain", value: "plain" },
        { label: "SHA256", value: "S256" }
      ],
      ui: {
        description: "PKCE code challenge method"
      }
    }),
    ...trackingFields
  },
  ui: {
    labelField: "clientId",
    listView: {
      initialColumns: ["tokenType", "clientId", "user", "scopes", "expiresAt", "isRevoked"]
    }
  }
});

// features/keystone/models/index.ts
var models = {
  // 5.1 Platform
  User,
  Role,
  CompanySettings,
  Branch,
  ServiceArea,
  Sequence,
  CommandReceipt,
  AuditEvent,
  ContactLog,
  Media,
  WebhookEndpoint,
  WebhookEvent,
  // 5.2 Catalogue and stock
  ProductCategory,
  Product,
  DigesterSpec,
  KitComponent,
  Supplier,
  StockLocation,
  StockLevel,
  StockMovement,
  SerializedUnit,
  PurchaseOrder,
  PurchaseOrderLine,
  // 5.3 Customers and sales
  Customer,
  CustomerContact,
  Site,
  SizingAssessment,
  Lead,
  LeadActivity,
  Quote,
  QuoteOption,
  QuoteLine,
  PaymentPlanTemplate,
  QuotePlanOffer,
  IncentiveProgram,
  IncentiveApplication,
  // 5.4 Cart, orders and money
  Cart,
  CartLine,
  Order,
  OrderLine,
  OrderChange,
  PaymentProvider,
  PaymentSession,
  Payment,
  PaymentAllocation,
  Refund,
  PaymentWebhookEvent,
  PaymentPlan,
  Installment,
  Invoice,
  // 5.5 Field work
  ChecklistTemplate,
  ChecklistItem,
  Visit,
  VisitSlotUsage,
  TechnicianTimeOff,
  SiteSurvey,
  Installation,
  SitePrepTask,
  TrainingRecord,
  PartUsage,
  // 5.6–5.7 Installed base, service, growth
  InstalledSystem,
  WarrantyCoverage,
  SystemReading,
  ServiceTicket,
  TicketEvent,
  ServicePlan,
  ServicePlanSubscription,
  TroubleshootingGuide,
  Resource,
  Referral,
  Commission,
  CommissionRule,
  Story,
  Faq,
  // MCP OAuth (starter)
  OAuthApp,
  OAuthToken
};

// features/keystone/index.ts
var import_session = require("@keystone-6/core/session");

// features/keystone/mutations/index.ts
var import_schema = require("@graphql-tools/schema");

// features/keystone/mutations/redirectToInit.ts
async function redirectToInit(root, args, context) {
  const userCount = await context.sudo().query.User.count({});
  if (userCount === 0) {
    return true;
  }
  return false;
}
var redirectToInit_default = redirectToInit;

// features/keystone/mutations/storefront.ts
init_errors();
init_actor();
init_idempotency();

// features/keystone/mutations/ctx.ts
var import_graphql = require("graphql");
init_errors();
init_actor();

// features/keystone/lib/command.ts
init_canonical();
init_actor();
init_idempotency();
init_unitOfWork();
init_outbound();
var RETRYABLE = /deadlock detected|could not serialize|P2034|40P01|40001/i;
async function command(db, spec, work) {
  const principal = principalKey(spec.actor);
  for (let attempt = 1; ; attempt += 1) {
    try {
      const committed = await runInTransaction(db, async (uow) => {
        const receipt = await claimReceipt(uow.tx, { key: spec.idempotencyKey, operation: spec.name, principal, params: spec.params });
        if (receipt.replay) return { replay: true, value: receipt.result };
        const value = toJsonValue(await work(uow));
        await writeReceipt(uow.tx, { key: spec.idempotencyKey, operation: spec.name, principal, params: spec.params, result: value, now: uow.now });
        return { replay: false, value };
      }, { now: spec.now, timeoutMs: spec.timeoutMs });
      await runAfterCommit(db, committed);
      return committed.value;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const code = error?.code ?? "";
      if (attempt < 4 && (RETRYABLE.test(message) || RETRYABLE.test(code))) continue;
      throw error;
    }
  }
}
async function unkeyed(db, work, now) {
  const committed = await runInTransaction(db, work, { now });
  await runAfterCommit(db, committed);
  return committed.value;
}
async function runAfterCommit(db, committed) {
  for (const fn of committed.afterCommit) {
    try {
      await fn(db);
    } catch (error) {
      console.error("After-commit step failed:", error instanceof Error ? error.message.slice(0, 200) : "unknown");
    }
  }
  if (committed.webhookEventIds.length) await deliverWebhookEvents(db, committed.webhookEventIds);
}

// features/keystone/mutations/ctx.ts
var UNSAFE = /prisma|invocation|\bat\s+\S+\s*\(|node_modules|postgres(ql)?:\/\/|\bSQL\b|ECONN|query engine|\.ts:\d+|\.js:\d+/i;
var SAFE_DETAIL_KEYS = /* @__PURE__ */ new Set(["currentStatus", "currentVersion", "to", "reason", "field", "problems", "replay"]);
var op = (fn) => async (root, args, context) => {
  try {
    return await fn(root, args, context);
  } catch (error) {
    if (error instanceof import_graphql.GraphQLError) throw error;
    if (isDomainError(error)) {
      const details = Object.fromEntries(Object.entries(error.details).filter(([key]) => SAFE_DETAIL_KEYS.has(key)));
      throw new import_graphql.GraphQLError(error.message, { extensions: { code: error.code, ...details } });
    }
    const message = typeof error?.message === "string" ? error.message : "";
    if (error?.code === "P2002") throw new import_graphql.GraphQLError("That conflicts with an existing record. Reload and try again.", { extensions: { code: "STALE_STATE" } });
    console.error("Operation failed:", message.slice(0, 300).replace(/postgres(ql)?:\/\/\S+/g, "<url>"));
    const safe = message && message.length <= 300 && !UNSAFE.test(message) && !error?.code;
    throw new import_graphql.GraphQLError(safe ? message : "Unable to complete the request. Please try again.", { extensions: { code: "KS_USER_INPUT_ERROR" } });
  }
};
var staff = (context) => actorFromSession(context.session);
var anyone = (context, guestKey) => actorOrGuest(context.session, guestKey);
async function run(context, name, actor, args, work, now, timeoutMs) {
  const { idempotencyKey, ...params } = args;
  const result = await command(context.prisma, { name, actor, idempotencyKey: String(idempotencyKey ?? ""), params, now, timeoutMs }, work);
  return result.value;
}
var tx = (context, work) => unkeyed(context.prisma, work);
function clientIp(context) {
  const forwarded = context.req?.headers?.["x-forwarded-for"];
  const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim();
  return (first || context.req?.socket?.remoteAddress || "").slice(0, 64);
}

// features/keystone/services/sizing.ts
init_errors();
var FEED = {
  cattle: { kgPerDay: 10, m3PerKg: 0.036 },
  pigs: { kgPerDay: 2, m3PerKg: 0.06 },
  poultry: { kgPerDay: 0.1, m3PerKg: 0.065 },
  kitchen: { kgPerDay: 1, m3PerKg: 0.09 }
};
var BURNER_M3_PER_HOUR = 0.35;
var COOKING_M3_PER_PERSON = 0.25;
var count = (v, field, max = 1e5) => {
  if (v === void 0 || v === null || v === "") return 0;
  const n2 = Number(v);
  if (!Number.isFinite(n2) || n2 < 0 || n2 > max) throw new DomainError(Codes.INVALID_INPUT, `${field} must be between 0 and ${max}.`);
  return n2;
};
function cleanSizingInput(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const input = {
    cattle: Math.floor(count(r.cattle, "Cattle")),
    pigs: Math.floor(count(r.pigs, "Pigs")),
    poultry: Math.floor(count(r.poultry, "Poultry", 1e6)),
    kitchenWasteKgPerDay: Math.round(count(r.kitchenWasteKgPerDay, "Kitchen waste", 5e4) * 10) / 10,
    people: Math.floor(count(r.people, "People", 1e5)),
    monthlyFuelSpendAmount: Math.floor(count(r.monthlyFuelSpendAmount, "Monthly fuel spend", 1e9)),
    interest: ["home", "farm", "institution"].includes(String(r.interest)) ? String(r.interest) : "home"
  };
  if (!input.cattle && !input.pigs && !input.poultry && !input.kitchenWasteKgPerDay) throw new DomainError(Codes.INVALID_INPUT, "Tell us about your animals or your kitchen waste.");
  return input;
}
function gasFrom(input) {
  const parts = [
    { kind: "cattle", kg: input.cattle * FEED.cattle.kgPerDay, m3: input.cattle * FEED.cattle.kgPerDay * FEED.cattle.m3PerKg },
    { kind: "pig", kg: input.pigs * FEED.pigs.kgPerDay, m3: input.pigs * FEED.pigs.kgPerDay * FEED.pigs.m3PerKg },
    { kind: "poultry", kg: input.poultry * FEED.poultry.kgPerDay, m3: input.poultry * FEED.poultry.kgPerDay * FEED.poultry.m3PerKg },
    { kind: "kitchen", kg: input.kitchenWasteKgPerDay, m3: input.kitchenWasteKgPerDay * FEED.kitchen.m3PerKg }
  ];
  const dailyFeedKg = Math.round(parts.reduce((s, p) => s + p.kg, 0) * 10) / 10;
  const estimatedGasM3 = Math.round(parts.reduce((s, p) => s + p.m3, 0) * 100) / 100;
  const cookingHours = Math.round(estimatedGasM3 / BURNER_M3_PER_HOUR * 10) / 10;
  const feedstocks = parts.filter((p) => p.kg > 0).map((p) => p.kind);
  return { dailyFeedKg, estimatedGasM3, cookingHours, feedstocks };
}
function recommend(candidates, gas) {
  const ok = candidates.filter((c) => {
    const s = c.digesterSpec;
    if (!s) return false;
    const types = Array.isArray(s.feedstockTypes) ? s.feedstockTypes : [];
    const takes = gas.feedstocks.every((f) => types.includes(f) || f === "pig" && types.includes("pig") || f !== "kitchen" && types.includes("manure"));
    return takes && Number(s.maxDailyFeedKg ?? 0) >= gas.dailyFeedKg;
  });
  ok.sort((a, b) => Number(a.digesterSpec.capacityM3) - Number(b.digesterSpec.capacityM3));
  return ok.find((c) => Number(c.digesterSpec.minDailyFeedKg ?? 0) <= gas.dailyFeedKg) ?? ok[0] ?? null;
}
async function sizeSystem(tx2, raw) {
  const input = cleanSizingInput(raw);
  const gas = gasFrom(input);
  const candidates = await tx2.product.findMany({
    where: { type: "digester_kit", isPublished: true, digesterSpec: { isNot: null } },
    select: { id: true, name: true, slug: true, priceAmount: true, installFeeAmount: true, currencyCode: true, digesterSpec: { select: { capacityM3: true, minDailyFeedKg: true, maxDailyFeedKg: true, dailyGasM3: true, feedstockTypes: true, servesPeople: true, technology: true } } }
  });
  const pick = recommend(candidates, gas);
  const needM3 = input.people ? input.people * COOKING_M3_PER_PERSON : gas.estimatedGasM3;
  const coverBps = needM3 > 0 ? Math.min(1e4, Math.floor(gas.estimatedGasM3 / needM3 * 1e4)) : 1e4;
  const fuelSavedAmountPerMonth = Math.floor(input.monthlyFuelSpendAmount * coverBps / 1e4);
  const installed = pick ? pick.priceAmount + pick.installFeeAmount : 0;
  const paybackMonths = pick && fuelSavedAmountPerMonth > 0 ? Math.ceil(installed / fuelSavedAmountPerMonth) : null;
  const result = {
    input,
    ...gas,
    coversPercent: Math.round(coverBps / 100),
    fuelSavedAmountPerMonth,
    paybackMonths,
    recommended: pick ? { id: pick.id, name: pick.name, slug: pick.slug, priceAmount: pick.priceAmount, installFeeAmount: pick.installFeeAmount, currencyCode: pick.currencyCode, capacityM3: String(pick.digesterSpec.capacityM3), dailyGasM3: String(pick.digesterSpec.dailyGasM3 ?? "") } : null,
    note: pick ? "" : "None of our standard systems fits this; we will size one for you after a site survey."
  };
  const saved = await tx2.sizingAssessment.create({
    data: {
      inputs: input,
      dailyFeedKg: String(gas.dailyFeedKg),
      estimatedGasM3: String(gas.estimatedGasM3),
      cookingHours: String(gas.cookingHours),
      fuelSavedAmountPerMonth,
      paybackMonths,
      source: "public",
      resultJson: result,
      recommendedProductId: pick?.id ?? null
    },
    select: { id: true }
  });
  return { assessmentId: saved.id, ...result };
}

// features/keystone/services/leads.ts
init_errors();
init_cas();
init_actor();
init_sequence();
init_time();
init_settings();
init_util();
var LEAD_SOURCES = ["website", "phone", "walk_in", "field_agent", "referral", "dealer", "import", "event"];
var INTERESTS = ["home", "farm", "institution", "parts", "service"];
var OPEN = ["new", "contacted", "survey_scheduled", "surveyed", "quoted"];
async function matchArea(tx2, where) {
  const areas = await tx2.serviceArea.findMany({ where: { isActive: true }, include: { branch: { select: { id: true, name: true, isActive: true } } } });
  const pc = (where.postcode ?? "").replace(/\s+/g, "").toUpperCase();
  const region = (where.region ?? "").trim().toLowerCase();
  const byPostcode = pc ? areas.map((a) => ({ a, len: Math.max(0, ...(Array.isArray(a.postcodes) ? a.postcodes : []).map((p) => String(p).replace(/\s+/g, "").toUpperCase()).filter((p) => p && pc.startsWith(p)).map((p) => p.length)) })).filter((x) => x.len > 0).sort((x, y) => y.len - x.len)[0]?.a : void 0;
  const byRegion = !byPostcode && region ? areas.find((a) => a.region.trim().toLowerCase() === region || a.name.trim().toLowerCase() === region) : void 0;
  return byPostcode ?? byRegion ?? null;
}
async function nextAgent(tx2, branchId) {
  const agents = await tx2.user.findMany({
    where: { isActive: true, role: { canManageLeads: true, canSeeAllLeads: false }, ...branchId ? { branchId } : {} },
    orderBy: [{ lastLeadAssignedAt: { sort: "asc", nulls: "first" } }, { createdAt: "asc" }],
    select: { id: true },
    take: 1
  });
  if (agents[0]) return agents[0].id;
  const any = await tx2.user.findFirst({ where: { isActive: true, role: { canManageLeads: true } }, orderBy: [{ lastLeadAssignedAt: { sort: "asc", nulls: "first" } }], select: { id: true } });
  return any?.id ?? null;
}
var referralCodeFor = () => publicCode("R", 2).replace(/-/g, "").slice(0, 9);
async function findOrCreateCustomer(uow, actor, input) {
  const tx2 = uow.tx;
  const phone = normPhone(input.phone);
  const email = normEmail(input.email);
  if (!phone && !email) throw new DomainError(Codes.INVALID_INPUT, "A phone number or email is needed so we can reach you.");
  const existing = await tx2.customer.findFirst({ where: { OR: [...phone ? [{ phone }] : [], ...email ? [{ email }] : []] }, orderBy: { createdAt: "asc" } });
  if (existing) {
    if (input.contactConsent && !existing.contactConsent) await tx2.customer.update({ where: { id: existing.id }, data: { contactConsent: true, consentAt: uow.now } });
    return existing;
  }
  const settings = await getSettings(tx2);
  const customer = await tx2.customer.create({
    data: {
      number: await nextNumber(tx2, "C"),
      name: req(input.name, "Name", 200),
      type: ["household", "farm", "institution"].includes(String(input.type)) ? String(input.type) : "household",
      organisationName: str(input.organisationName, 200),
      phone,
      email,
      preferredLanguage: str(input.preferredLanguage, 10) || "en",
      preferredContact: ["call", "sms", "whatsapp", "email"].includes(String(input.preferredContact)) ? String(input.preferredContact) : "whatsapp",
      contactConsent: Boolean(input.contactConsent),
      consentAt: input.contactConsent ? uow.now : null,
      currencyCode: settings.currencyCode,
      referralCode: referralCodeFor()
    }
  });
  auditChange(uow, actor, "Customer", customer.id, "customer.created", { number: customer.number });
  return customer;
}
async function createSite(tx2, customerId2, input, serviceAreaId) {
  const animals = Object.fromEntries(Object.entries(input.animals ?? {}).filter(([k]) => ["cattle", "pigs", "poultry", "other"].includes(k)).map(([k, v]) => [k, Math.max(0, Math.floor(Number(v) || 0))]));
  return tx2.site.create({
    data: {
      customerId: customerId2,
      serviceAreaId,
      label: str(input.label, 80) || "Home",
      addressLine: str(input.addressLine, 300),
      city: str(input.city, 120),
      region: str(input.region, 120),
      country: str(input.country, 60),
      postcode: str(input.postcode, 20),
      lat: input.lat ? String(input.lat) : null,
      lng: input.lng ? String(input.lng) : null,
      directions: str(input.directions, 1e3),
      siteType: ["home", "farm", "school", "hotel", "hospital", "restaurant", "other"].includes(String(input.siteType)) ? String(input.siteType) : "home",
      animals,
      kitchenWasteKgPerDay: input.kitchenWasteKgPerDay ? String(input.kitchenWasteKgPerDay) : null,
      peopleServed: input.peopleServed ? Math.floor(Number(input.peopleServed)) : null,
      waterSource: str(input.waterSource, 120),
      monthlyFuelSpendAmount: Math.max(0, Math.floor(Number(input.monthlyFuelSpendAmount) || 0)),
      currentFuels: Array.isArray(input.currentFuels) ? input.currentFuels.map((f) => str(f, 40)).filter(Boolean) : []
    }
  });
}
async function createLeadCore(uow, actor, input) {
  const tx2 = uow.tx;
  const settings = await getSettings(tx2);
  const area = await matchArea(tx2, input.site);
  const customer = await findOrCreateCustomer(uow, actor, input.contact);
  const site = await createSite(tx2, customer.id, input.site, area?.id ?? null);
  const branchId = area?.branchId ?? null;
  const assignedToId = input.assignedToId ?? await nextAgent(tx2, branchId);
  if (assignedToId) await tx2.user.update({ where: { id: assignedToId }, data: { lastLeadAssignedAt: uow.now } });
  const lead = await tx2.lead.create({
    data: {
      number: await nextNumber(tx2, "L"),
      status: "new",
      source: input.source,
      interest: input.interest,
      message: str(input.message, 4e3),
      firstResponseDueAt: addWorkingDays(uow.now, settings.leadResponseWorkingDays),
      utm: input.utm ?? {},
      customerId: customer.id,
      siteId: site.id,
      branchId,
      assignedToId
    }
  });
  if (input.assessmentId) {
    const a = await tx2.sizingAssessment.findUnique({ where: { id: input.assessmentId }, select: { leadId: true } });
    if (a && !a.leadId) await tx2.sizingAssessment.update({ where: { id: input.assessmentId }, data: { leadId: lead.id, siteId: site.id } });
  }
  const code = str(input.referralCode, 20).toUpperCase().replace(/[^0-9A-Z]/g, "");
  const referrer = input.referrerCustomerId ? await tx2.customer.findUnique({ where: { id: input.referrerCustomerId } }) : code ? await tx2.customer.findUnique({ where: { referralCode: code } }) : null;
  if (referrer && referrer.id !== customer.id) {
    const referral = await tx2.referral.create({ data: { code: referrer.referralCode ?? code, status: "pending", referrerId: referrer.id, currencyCode: settings.currencyCode, rewardAmount: settings.referralRewardAmount } });
    await tx2.lead.update({ where: { id: lead.id }, data: { referralId: referral.id } });
    auditChange(uow, actor, "Referral", referral.id, "referral.created", { leadId: lead.id }, { toStatus: "pending" });
  }
  auditChange(uow, actor, "Lead", lead.id, "lead.created", { source: input.source, number: lead.number }, { toStatus: "new" });
  uow.emit("lead.created", "Lead", lead.id, { number: lead.number, source: input.source, interest: input.interest, served: Boolean(area) });
  return { lead, customer, site, area };
}
function parseLeadInput(raw, source) {
  const r = raw ?? {};
  return {
    contact: { name: req(r.name, "Name", 200), phone: r.phone, email: r.email, type: r.customerType ?? (r.interest === "institution" ? "institution" : r.interest === "farm" ? "farm" : "household"), organisationName: r.organisationName, preferredLanguage: r.preferredLanguage, preferredContact: r.preferredContact, contactConsent: Boolean(r.contactConsent) },
    site: { addressLine: r.addressLine, city: r.city, region: r.region, country: r.country, postcode: r.postcode, lat: r.lat, lng: r.lng, directions: r.directions, siteType: r.siteType, animals: r.animals, kitchenWasteKgPerDay: r.kitchenWasteKgPerDay, peopleServed: r.peopleServed, monthlyFuelSpendAmount: r.monthlyFuelSpendAmount, currentFuels: r.currentFuels, waterSource: r.waterSource },
    source: oneOf(source, LEAD_SOURCES, "Source"),
    interest: oneOf(r.interest ?? "home", INTERESTS, "Interest"),
    message: r.message,
    assessmentId: r.assessmentId ?? null,
    referralCode: r.referralCode ?? null,
    referrerCustomerId: r.referrerCustomerId ?? null,
    utm: r.utm && typeof r.utm === "object" ? Object.fromEntries(Object.entries(r.utm).slice(0, 10).map(([k, v]) => [String(k).slice(0, 40), String(v).slice(0, 200)])) : {},
    assignedToId: r.assignedToId ?? null
  };
}
async function transitionLead(uow, actor, input) {
  requirePermission(actor, "canManageLeads");
  const to = oneOf(input.to, ["contacted", "lost", "unqualified", "new"], "Move");
  const reason = str(input.reason, 500);
  const from = to === "contacted" ? ["new"] : to === "new" ? ["lost"] : OPEN;
  if ((to === "lost" || to === "unqualified") && !reason) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
  await scopeLead(uow.tx, actor, input.leadId);
  const lead = await transition(uow, {
    model: "Lead",
    id: input.leadId,
    from,
    to,
    expectedVersion: input.expectedVersion,
    actor,
    action: `lead.${to}`,
    reason,
    data: (row) => to === "contacted" ? { firstContactAt: row.firstContactAt ?? uow.now } : to === "new" ? { lostReason: "" } : { lostReason: reason }
  });
  if (to === "contacted") await uow.tx.leadActivity.create({ data: { type: "status", summary: "First contact made", outcome: reason, leadId: lead.id, userId: actorUserId(actor) } });
  return lead;
}
async function scopeLead(tx2, actor, leadId) {
  const lead = await tx2.lead.findUnique({ where: { id: leadId }, select: { id: true, assignedToId: true } });
  if (!lead) throw new DomainError(Codes.NOT_FOUND, "Lead not found.");
  if (actor.kind === "user" && !actor.permissions.has("canSeeAllLeads") && lead.assignedToId !== actor.userId) throw new DomainError(Codes.NOT_AUTHORIZED, "This lead is assigned to someone else.");
  return lead;
}
async function assignLead(uow, actor, input) {
  requirePermission(actor, "canSeeAllLeads");
  const user = await uow.tx.user.findUnique({ where: { id: input.userId }, include: { role: true } });
  if (!user?.isActive || !user.role?.canManageLeads) throw new DomainError(Codes.INVALID_INPUT, "Pick an active sales agent.");
  const lead = await uow.tx.lead.findUnique({ where: { id: input.leadId } });
  if (!lead) throw new DomainError(Codes.NOT_FOUND, "Lead not found.");
  if (input.expectedVersion !== void 0 && input.expectedVersion !== null && input.expectedVersion !== lead.version) throw new DomainError(Codes.STALE_STATE, "This was changed by someone else. Reload and try again.");
  const res = await uow.tx.lead.updateMany({ where: { id: lead.id, version: lead.version }, data: { assignedToId: user.id, version: { increment: 1 } } });
  if (res.count !== 1) throw new DomainError(Codes.STALE_STATE, "This was changed by someone else. Reload and try again.");
  await uow.tx.user.update({ where: { id: user.id }, data: { lastLeadAssignedAt: uow.now } });
  auditChange(uow, actor, "Lead", lead.id, "lead.assigned", { from: lead.assignedToId, to: user.id });
  return uow.tx.lead.findUnique({ where: { id: lead.id } });
}
async function logContact(uow, actor, input) {
  requirePermission(actor, "canAccessDashboard");
  const channel = oneOf(input.channel, ["call", "sms", "whatsapp", "email", "in_person"], "Channel");
  const purpose = oneOf(input.purpose, ["quote_link", "visit_date", "payment_reminder", "follow_up", "pay_link", "other"], "Purpose");
  const relatedType = str(input.relatedType, 40);
  const relatedId = str(input.relatedId, 60);
  let customerId2 = input.customerId ?? null;
  if (relatedType === "Lead" && relatedId) {
    const lead = await scopeLead(uow.tx, actor, relatedId);
    const row2 = await uow.tx.lead.findUnique({ where: { id: lead.id } });
    customerId2 = customerId2 ?? row2?.customerId ?? null;
    await uow.tx.leadActivity.create({ data: { type: channel === "in_person" ? "visit" : channel, summary: str(input.note, 1e3) || `${channel} (${purpose.replace("_", " ")})`, leadId: lead.id, userId: actorUserId(actor) } });
    if (row2 && !row2.firstContactAt) await uow.tx.lead.update({ where: { id: row2.id }, data: { firstContactAt: uow.now } });
  }
  if (relatedType === "Installment" && relatedId) {
    const inst2 = await uow.tx.installment.findUnique({ where: { id: relatedId }, include: { plan: { select: { customerId: true } } } });
    if (inst2) {
      await uow.tx.installment.update({ where: { id: inst2.id }, data: { remindedAt: uow.now } });
      customerId2 = customerId2 ?? inst2.plan?.customerId ?? null;
    }
  }
  if (relatedType === "ServiceTicket" && relatedId) {
    await uow.tx.ticketEvent.create({ data: { type: "call", body: str(input.note, 2e3) || `${channel} with the customer`, ticketId: relatedId, userId: actorUserId(actor) } });
    const t = await uow.tx.serviceTicket.findUnique({ where: { id: relatedId } });
    if (t && !t.firstResponseAt) await uow.tx.serviceTicket.update({ where: { id: t.id }, data: { firstResponseAt: uow.now } });
  }
  const row = await uow.tx.contactLog.create({ data: { channel, purpose, note: str(input.note, 2e3), customerId: customerId2, userId: actorUserId(actor), relatedType, relatedId, at: uow.now } });
  auditChange(uow, actor, "ContactLog", row.id, "contact.logged", { channel, purpose, relatedType, relatedId });
  return row;
}

// features/keystone/mutations/storefront.ts
init_scheduling();
init_visits();

// features/keystone/services/quotes.ts
init_errors();
init_cas();
init_actor();
init_sequence();
init_time();
init_settings();
init_pricing();
init_util();
init_orders();
init_money();
var LINE_KINDS = ["product", "labour", "delivery", "discount", "incentive", "fee"];
var latestKeyOf = (q) => q.leadId ? `${q.leadId}:${q.kind}` : q.ticketId ? `ticket:${q.ticketId}:${q.kind}` : `customer:${q.customerId}:${q.kind}`;
async function buildOption(tx2, option2, index, settings, kind) {
  if (!Array.isArray(option2.lines) || !option2.lines.length) throw new DomainError(Codes.INVALID_INPUT, `Option ${index + 1} needs at least one line.`);
  if (option2.lines.length > 40) throw new DomainError(Codes.INVALID_INPUT, "At most 40 lines per option.");
  const lines = [];
  let kitPrice = 0;
  let capacity = null;
  for (const raw of option2.lines) {
    const k = oneOf(raw.kind, LINE_KINDS, "Line kind");
    const quantity = int(raw.quantity ?? 1, "Quantity", { min: 1, max: 1e4 });
    if (k === "product") {
      const product = await tx2.product.findUnique({ where: { id: String(raw.productId ?? "") }, include: { digesterSpec: true } });
      if (!product) throw new DomainError(Codes.INVALID_INPUT, "A product line points at a product that does not exist.");
      lines.push({ kind: "product", productId: product.id, name: product.name, sku: product.sku, quantity, unitAmount: product.priceAmount, taxable: product.taxable, warrantyMonths: product.warrantyMonths ?? 0, requiresInstallation: product.requiresInstallation, incentiveProgramId: null, snapshot: { name: product.name, sku: product.sku, priceAmount: product.priceAmount, warrantyMonths: product.warrantyMonths ?? 0, type: product.type } });
      if (product.type === "digester_kit") {
        kitPrice += product.priceAmount * quantity;
        capacity = product.digesterSpec?.capacityM3 ? Number(product.digesterSpec.capacityM3) : capacity;
        if (product.installFeeAmount > 0 && kind === "sale" && !option2.lines.some((l) => l.kind === "labour")) lines.push({ kind: "labour", productId: null, name: `Installation: ${product.name}`, sku: "", quantity: 1, unitAmount: product.installFeeAmount, taxable: true, warrantyMonths: 0, requiresInstallation: false, incentiveProgramId: null, snapshot: {} });
      }
      continue;
    }
    if (k === "incentive") continue;
    const description = str(raw.description, 200);
    if (!description) throw new DomainError(Codes.INVALID_INPUT, `Describe the ${k} line.`);
    const amount = Math.trunc(Number(raw.unitAmount ?? 0));
    const unitAmount = k === "discount" ? -Math.abs(amount) : Math.abs(amount);
    lines.push({ kind: k, productId: null, name: description, sku: "", quantity, unitAmount, taxable: k !== "discount", warrantyMonths: 0, requiresInstallation: false, incentiveProgramId: null, snapshot: {} });
  }
  for (const raw of option2.lines.filter((l) => l.kind === "incentive")) {
    const program = await tx2.incentiveProgram.findUnique({ where: { id: String(raw.incentiveProgramId ?? "") } });
    if (!program?.isActive) throw new DomainError(Codes.INVALID_INPUT, "Pick an active incentive programme.");
    const amount = incentiveAmount({ amountType: program.amountType, amountValue: program.amountValue, capacityTable: program.capacityTable, capAmount: program.capAmount }, kitPrice, capacity);
    if (amount <= 0) continue;
    const offNow = program.treatment === "off_price_now";
    lines.push({ kind: "incentive", productId: null, name: offNow ? program.name : `${program.name} (paid to you after install)`, sku: "", quantity: 1, unitAmount: offNow ? -amount : 0, taxable: false, warrantyMonths: 0, requiresInstallation: false, incentiveProgramId: program.id, snapshot: { programId: program.id, amount, treatment: program.treatment } });
  }
  const priced = priceLines(lines.filter((l) => !(l.kind === "incentive" && l.unitAmount === 0)), settings);
  const infoLines = lines.filter((l) => l.kind === "incentive" && l.unitAmount === 0).map((l) => ({ ...l, totalAmount: 0, taxAmount: 0 }));
  const templates = option2.planTemplateIds?.length ? await tx2.paymentPlanTemplate.findMany({ where: { id: { in: option2.planTemplateIds }, isActive: true }, orderBy: { sortOrder: "asc" } }) : [];
  const offers = templates.map((t) => planOffer({ ...t, depositPercent: String(t.depositPercent), planFeePercent: String(t.planFeePercent) }, priced.totalAmount)).filter(Boolean);
  return { priced: { ...priced, lines: [...priced.lines, ...infoLines] }, offers, discountBps: discountBps(lines) };
}
async function saveQuoteDraft(uow, actor, input) {
  requirePermission(actor, "canManageQuotes", "canManageTickets");
  const tx2 = uow.tx;
  const settings = await getSettings(tx2);
  if (!Array.isArray(input.options) || input.options.length < 1 || input.options.length > 3) throw new DomainError(Codes.INVALID_INPUT, "A quote has one to three options.");
  const kind = oneOf(input.kind ?? "sale", ["sale", "service"], "Quote kind");
  let quote;
  if (input.quoteId) {
    quote = await lockRow(tx2, "Quote", input.quoteId);
    if (!["draft", "pending_approval", "approved"].includes(quote.status)) throw new DomainError(Codes.INVALID_TRANSITION, "A sent quote is not edited; issue a new version.", { currentStatus: quote.status });
    if (quote.leadId) await scopeLead(tx2, actor, quote.leadId);
    await tx2.quoteLine.deleteMany({ where: { option: { quoteId: quote.id } } });
    await tx2.quotePlanOffer.deleteMany({ where: { option: { quoteId: quote.id } } });
    await tx2.quoteOption.deleteMany({ where: { quoteId: quote.id } });
  } else {
    let leadId = input.leadId ?? null;
    let customerId2 = input.customerId ?? null;
    let siteId = null;
    if (leadId) {
      await scopeLead(tx2, actor, leadId);
      const lead = await tx2.lead.findUnique({ where: { id: leadId } });
      customerId2 = lead?.customerId ?? customerId2;
      siteId = lead?.siteId ?? null;
    }
    if (input.ticketId) {
      const t = await tx2.serviceTicket.findUnique({ where: { id: input.ticketId }, include: { system: true } });
      if (!t) throw new DomainError(Codes.NOT_FOUND, "Ticket not found.");
      customerId2 = t.customerId;
      siteId = t.system?.siteId ?? null;
    }
    if (!customerId2) throw new DomainError(Codes.INVALID_INPUT, "A quote needs a lead, a ticket or a customer.");
    leadId = leadId ?? null;
    quote = await tx2.quote.create({ data: { number: await nextNumber(tx2, "Q"), version: 1, kind, status: "draft", publicCode: publicCode("Q"), currencyCode: settings.currencyCode, leadId, customerId: customerId2, siteId, ticketId: input.ticketId ?? null, preparedById: actorUserId(actor) } });
    auditChange(uow, actor, "Quote", quote.id, "quote.created", { number: quote.number }, { toStatus: "draft" });
  }
  let worst = 0;
  const totals = [];
  for (const [i, option2] of input.options.entries()) {
    const built = await buildOption(tx2, option2, i, settings, kind);
    worst = Math.max(worst, built.discountBps);
    totals.push(built.priced.totalAmount);
    await tx2.quoteOption.create({
      data: {
        quoteId: quote.id,
        label: str(option2.label, 120) || `Option ${i + 1}`,
        description: str(option2.description, 1e3),
        sortOrder: i,
        isRecommended: Boolean(option2.isRecommended),
        subtotalAmount: built.priced.subtotalAmount,
        discountAmount: built.priced.discountAmount,
        taxAmount: built.priced.taxAmount,
        totalAmount: built.priced.totalAmount,
        lines: { create: built.priced.lines.map((l) => ({ kind: l.kind, description: l.name, quantity: l.quantity, unitAmount: l.unitAmount, taxAmount: l.taxAmount, totalAmount: l.totalAmount, productId: l.productId, incentiveProgramId: l.incentiveProgramId, snapshot: { ...l.snapshot, sku: l.sku, taxable: l.taxable, warrantyMonths: l.warrantyMonths, requiresInstallation: l.requiresInstallation } })) },
        planOffers: { create: built.offers.map((o) => ({ label: o.label, depositAmount: o.depositAmount, instalmentAmount: o.instalmentAmount, instalmentCount: o.instalmentCount, frequency: o.frequency, planFeeAmount: o.planFeeAmount, totalAmount: o.totalAmount, schedule: o.schedule, templateId: o.templateId })) }
      }
    });
  }
  const status2 = quote.status === "draft" ? "draft" : "draft";
  await tx2.quote.update({
    where: { id: quote.id },
    data: { status: status2, notes: str(input.notes, 4e3), terms: str(input.terms, 8e3), totalAmount: Math.min(...totals), subtotalAmount: 0, taxAmount: 0, discountAmount: 0, approvedById: null, casVersion: { increment: 1 } }
  });
  if (quote.status !== "draft") auditChange(uow, actor, "Quote", quote.id, "quote.edited", { maxDiscountBps: worst }, { fromStatus: quote.status, toStatus: "draft" });
  return tx2.quote.findUnique({ where: { id: quote.id }, include: { options: { include: { lines: true, planOffers: true }, orderBy: { sortOrder: "asc" } } } });
}
async function maxDiscountBps(tx2, quoteId) {
  const options2 = await tx2.quoteOption.findMany({ where: { quoteId }, include: { lines: true } });
  return Math.max(0, ...options2.map((o) => discountBps(o.lines.map((l) => ({ kind: l.kind, quantity: l.quantity ?? 1, unitAmount: l.unitAmount })))));
}
var limitBps = (actor) => actor.kind === "system" ? 1e4 : actor.kind === "user" ? Math.round(actor.discountLimitPercent * 100) : 0;
async function sendQuote(uow, actor, input) {
  requirePermission(actor, "canManageQuotes", "canManageTickets");
  const tx2 = uow.tx;
  const settings = await getSettings(tx2);
  const quote = await lockRow(tx2, "Quote", input.quoteId);
  if (quote.leadId) await scopeLead(tx2, actor, quote.leadId);
  const options2 = await tx2.quoteOption.count({ where: { quoteId: quote.id } });
  if (!options2) throw new DomainError(Codes.GUARD_FAILED, "Add at least one option before sending.");
  const bps = await maxDiscountBps(tx2, quote.id);
  if (quote.status === "draft" && bps > limitBps(actor)) {
    return transition(uow, { model: "Quote", id: quote.id, from: ["draft"], to: "pending_approval", expectedVersion: input.expectedVersion, versionField: "casVersion", actor, action: "quote.approval_requested", data: { approvedById: null } });
  }
  const key = latestKeyOf(quote);
  const older = await tx2.quote.findMany({ where: { latestKey: key, id: { not: quote.id } } });
  for (const o of older) {
    await tx2.quote.update({ where: { id: o.id }, data: { latestKey: null, isLatest: false } });
    if (["sent", "viewed", "draft", "pending_approval", "approved"].includes(o.status)) await transition(uow, { model: "Quote", id: o.id, from: [o.status], to: "superseded", versionField: "casVersion", actor, action: "quote.superseded", reason: `Replaced by version ${quote.version}` });
  }
  const sent = await transition(uow, {
    model: "Quote",
    id: quote.id,
    from: ["draft", "approved"],
    to: "sent",
    expectedVersion: input.expectedVersion,
    versionField: "casVersion",
    actor,
    action: "quote.sent",
    data: { sentAt: uow.now, validUntil: addDays(uow.now, settings.quoteValidDays), latestKey: key, isLatest: true }
  });
  if (quote.leadId) {
    const lead = await tx2.lead.findUnique({ where: { id: quote.leadId } });
    if (lead && ["new", "contacted", "survey_scheduled", "surveyed"].includes(lead.status)) await transition(uow, { model: "Lead", id: lead.id, from: [lead.status], to: "quoted", actor: systemActor("quotes"), action: "lead.quoted", data: { firstContactAt: lead.firstContactAt ?? uow.now } });
  }
  if (quote.ticketId && quote.kind === "service") {
    const t = await tx2.serviceTicket.findUnique({ where: { id: quote.ticketId } });
    if (t && ["triaged", "in_progress", "visit_scheduled", "reopened"].includes(t.status)) await transition(uow, { model: "ServiceTicket", id: t.id, from: [t.status], to: "awaiting_customer_approval", actor, action: "ticket.awaiting_customer_approval" });
  }
  uow.emit("quote.sent", "Quote", quote.id, { number: quote.number, version: quote.version, publicCode: quote.publicCode });
  return sent;
}
async function approveQuote(uow, actor, input) {
  requirePermission(actor, "canApproveDiscounts");
  const bps = await maxDiscountBps(uow.tx, input.quoteId);
  if (bps > limitBps(actor)) throw new DomainError(Codes.APPROVAL_REQUIRED, "This discount is over your own approval limit.");
  return transition(uow, { model: "Quote", id: input.quoteId, from: ["pending_approval"], to: "approved", expectedVersion: input.expectedVersion, versionField: "casVersion", actor, action: "quote.approved", data: { approvedById: actorUserId(actor) } });
}
async function reviseQuote(uow, actor, input) {
  requirePermission(actor, "canManageQuotes", "canManageTickets");
  const tx2 = uow.tx;
  const old = await tx2.quote.findUnique({ where: { id: input.quoteId }, include: { options: { include: { lines: true, planOffers: true } } } });
  if (!old) throw new DomainError(Codes.NOT_FOUND, "Quote not found.");
  if (["accepted", "cancelled"].includes(old.status)) throw new DomainError(Codes.INVALID_TRANSITION, "An accepted quote is changed through an order change.", { currentStatus: old.status });
  const top = await tx2.quote.aggregate({ where: { number: old.number }, _max: { version: true } });
  const draft = await tx2.quote.create({
    data: {
      number: old.number,
      version: (top._max.version ?? old.version) + 1,
      kind: old.kind,
      status: "draft",
      publicCode: publicCode("Q"),
      currencyCode: old.currencyCode,
      notes: old.notes,
      terms: old.terms,
      totalAmount: old.totalAmount,
      leadId: old.leadId,
      customerId: old.customerId,
      siteId: old.siteId,
      ticketId: old.ticketId,
      preparedById: actorUserId(actor),
      previousId: old.id,
      isLatest: false,
      options: { create: old.options.map((o) => ({ label: o.label, description: o.description, sortOrder: o.sortOrder, isRecommended: o.isRecommended, subtotalAmount: o.subtotalAmount, discountAmount: o.discountAmount, taxAmount: o.taxAmount, totalAmount: o.totalAmount, lines: { create: o.lines.map((l) => ({ kind: l.kind, description: l.description, quantity: l.quantity, unitAmount: l.unitAmount, taxAmount: l.taxAmount, totalAmount: l.totalAmount, snapshot: l.snapshot ?? {}, productId: l.productId, incentiveProgramId: l.incentiveProgramId })) }, planOffers: { create: o.planOffers.map((p) => ({ label: p.label, depositAmount: p.depositAmount, instalmentAmount: p.instalmentAmount, instalmentCount: p.instalmentCount, frequency: p.frequency, planFeeAmount: p.planFeeAmount, totalAmount: p.totalAmount, schedule: p.schedule ?? [], templateId: p.templateId })) } })) }
    }
  });
  auditChange(uow, actor, "Quote", draft.id, "quote.revised", { from: old.id, version: draft.version }, { toStatus: "draft" });
  return draft;
}
async function cancelQuote(uow, actor, input) {
  requirePermission(actor, "canManageQuotes", "canManageTickets");
  return transition(uow, { model: "Quote", id: input.quoteId, from: ["draft", "pending_approval", "approved"], to: "cancelled", expectedVersion: input.expectedVersion, versionField: "casVersion", actor, action: "quote.cancelled", reason: str(input.reason, 500), data: { latestKey: null, isLatest: false } });
}
var QUOTE_PUBLIC_INCLUDE = {
  options: { orderBy: { sortOrder: "asc" }, include: { lines: { orderBy: { createdAt: "asc" } }, planOffers: { orderBy: { totalAmount: "asc" } } } },
  customer: { select: { name: true } },
  site: { select: { label: true, city: true, region: true } },
  order: { select: { publicCode: true, status: true } }
};
async function viewQuote(uow, code) {
  const tx2 = uow.tx;
  const quote = await tx2.quote.findUnique({ where: { publicCode: code } });
  if (!quote || ["draft", "pending_approval", "approved", "cancelled"].includes(quote.status)) return null;
  if (quote.status === "sent" && quoteEffectiveStatus(quote, uow.now) === "sent") {
    await transition(uow, { model: "Quote", id: quote.id, from: ["sent"], to: "viewed", versionField: "casVersion", actor: { kind: "guest", key: code }, action: "quote.viewed", data: { viewedAt: uow.now } }).catch(() => void 0);
  }
  const full = await tx2.quote.findUnique({ where: { id: quote.id }, include: QUOTE_PUBLIC_INCLUDE });
  return full && { ...full, effectiveStatus: quoteEffectiveStatus(full, uow.now) };
}
async function acceptQuote(uow, actor, input) {
  const tx2 = uow.tx;
  const found = await tx2.quote.findUnique({ where: { publicCode: input.code }, select: { id: true } });
  if (!found) throw new DomainError(Codes.NOT_FOUND, "Quote not found.");
  if (actor.kind === "user" && actor.permissions.has("canAccessDashboard")) requirePermission(actor, "canManageQuotes", "canManageTickets");
  const signedName = str(input.signedName, 120);
  if (signedName.length < 2) throw new DomainError(Codes.INVALID_INPUT, "Type your full name to sign.");
  let option2;
  let offer = null;
  const quote = await transition(uow, {
    model: "Quote",
    id: found.id,
    from: ["sent", "viewed"],
    to: "accepted",
    versionField: "casVersion",
    actor,
    action: "quote.accepted",
    guard: async (row) => {
      if (quoteEffectiveStatus(row, uow.now) === "expired") throw new DomainError(Codes.EXPIRED, "This quote has expired. Ask us for a new one.");
      if (!row.isLatest || !row.latestKey) throw new DomainError(Codes.INVALID_TRANSITION, "A newer version of this quote exists.", { currentStatus: "superseded" });
      option2 = await tx2.quoteOption.findFirst({ where: { id: input.optionId, quoteId: found.id }, include: { lines: true, planOffers: true } });
      if (!option2) throw new DomainError(Codes.INVALID_INPUT, "Pick one of the options on this quote.");
      if (input.planOfferId) {
        offer = option2.planOffers.find((p) => p.id === input.planOfferId);
        if (!offer) throw new DomainError(Codes.INVALID_INPUT, "Pick a payment plan offered for this option.");
      } else {
        offer = option2.planOffers.find((p) => (p.instalmentCount ?? 0) === 0 && (p.depositAmount ?? 0) >= (p.totalAmount ?? 0)) ?? null;
      }
    },
    data: { signedName, signedAt: uow.now, signedIp: str(input.ip, 64), acceptedOptionId: input.optionId, acceptedPlanOfferId: input.planOfferId ?? null }
  });
  if (offer && !input.planOfferId) await tx2.quote.update({ where: { id: quote.id }, data: { acceptedPlanOfferId: offer.id } });
  if (quote.kind === "service") {
    const { onServiceQuoteAccepted: onServiceQuoteAccepted2 } = await Promise.resolve().then(() => (init_tickets(), tickets_exports));
    const result = await onServiceQuoteAccepted2(uow, actor, quote, option2);
    uow.emit("quote.accepted", "Quote", quote.id, { number: quote.number, optionId: option2.id });
    return result;
  }
  const lines = option2.lines.filter((l) => l.totalAmount !== 0 || l.kind === "product").map((l) => ({ kind: l.kind, productId: l.productId, name: l.description, sku: l.snapshot?.sku ?? "", quantity: l.quantity ?? 1, unitAmount: l.unitAmount, taxable: Boolean(l.snapshot?.taxable ?? l.kind !== "discount"), warrantyMonths: Number(l.snapshot?.warrantyMonths ?? 0), requiresInstallation: Boolean(l.snapshot?.requiresInstallation), snapshot: l.snapshot ?? {}, taxAmount: l.taxAmount, totalAmount: l.totalAmount }));
  const lead = quote.leadId ? await tx2.lead.findUnique({ where: { id: quote.leadId } }) : null;
  const order = await createOrderFromLines(uow, actor, {
    channel: "quote",
    lines,
    customerId: quote.customerId,
    siteId: quote.siteId,
    quoteId: quote.id,
    branchId: lead?.branchId ?? null,
    salesAgentId: lead?.assignedToId ?? quote.preparedById,
    referralId: lead?.referralId ?? null,
    fulfilment: lines.some((l) => l.requiresInstallation) ? "install" : "delivery",
    fixedTotals: { subtotalAmount: option2.subtotalAmount, discountAmount: option2.discountAmount, taxAmount: option2.taxAmount, totalAmount: option2.totalAmount }
  });
  const firstDue = offer ? offer.schedule?.[0]?.amount ?? offer.depositAmount : order.totalAmount;
  const amount = Math.max(0, Math.min(firstDue, order.totalAmount));
  const session = amount > 0 ? await openSession(uow, { code: "bank_transfer", amount, currencyCode: order.currencyCode, purpose: offer && offer.instalmentCount > 0 ? "deposit" : "full", description: `${order.number} ${offer && offer.instalmentCount > 0 ? "deposit" : "payment"}`, target: { orderId: order.id, quoteId: quote.id, customerId: order.customerId }, keyHash: input.keyHash ?? null }) : null;
  if (session) await tx2.paymentSession.update({ where: { id: session.id }, data: { providerId: null } });
  uow.emit("quote.accepted", "Quote", quote.id, { number: quote.number, orderNumber: order.number, optionId: option2.id });
  return { quoteId: quote.id, orderId: order.id, orderNumber: order.number, orderCode: order.publicCode, sessionCode: session?.publicCode ?? null, amount, currencyCode: order.currencyCode };
}
async function declineQuote(uow, actor, input) {
  const found = await uow.tx.quote.findUnique({ where: { publicCode: input.code }, select: { id: true } });
  if (!found) throw new DomainError(Codes.NOT_FOUND, "Quote not found.");
  const reason = str(input.reason, 500);
  return transition(uow, { model: "Quote", id: found.id, from: ["sent", "viewed"], to: "declined", versionField: "casVersion", actor, action: "quote.declined", reason, data: { declinedReason: reason } });
}

// features/keystone/services/carts.ts
init_errors();
init_canonical();
init_sequence();
init_actor();
init_time();
init_settings();
init_pricing();
init_stock();
init_orders();
init_money();
init_util();
init_time();
init_money2();
var hashToken = (token) => sha256(`cart:${token}`);
async function cartByToken(tx2, token) {
  if (!token || token.length < 20) return null;
  const cart = await tx2.cart.findUnique({ where: { tokenHash: hashToken(token) }, include: { lines: { include: { product: true }, orderBy: { createdAt: "asc" } } } });
  return cart && cart.status === "active" ? cart : null;
}
async function newCart(tx2, actor) {
  const settings = await getSettings(tx2);
  const token = randomToken2(24);
  const cart = await tx2.cart.create({ data: { tokenHash: hashToken(token), status: "active", fulfilment: "delivery", currencyCode: settings.currencyCode, expiresAt: addDays(/* @__PURE__ */ new Date(), 30), customerId: actor.kind === "user" ? actor.customerId : null, createdById: actor.kind === "user" && !actor.customerId ? actor.userId : null } });
  return { token, cartId: cart.id };
}
async function planDiscountPercent(tx2, customerId2) {
  if (!customerId2) return "0";
  const subs = await tx2.servicePlanSubscription.findMany({ where: { customerId: customerId2, status: { in: ["active"] } }, include: { plan: true } });
  const now = /* @__PURE__ */ new Date();
  const live = subs.filter((s) => subscriptionGivesBenefits(subscriptionEffectiveStatus(s, now)));
  return live.reduce((best, s) => Number(s.plan?.partsDiscountPercent ?? 0) > Number(best) ? String(s.plan?.partsDiscountPercent ?? 0) : best, "0");
}
async function priceCart(tx2, cartId) {
  const settings = await getSettings(tx2);
  const cart = await tx2.cart.findUnique({ where: { id: cartId }, include: { lines: { include: { product: true }, orderBy: { createdAt: "asc" } }, serviceArea: true, pickupBranch: true } });
  if (!cart) throw new DomainError(Codes.NOT_FOUND, "Cart not found.");
  const lines = cart.lines.filter((l) => l.product && l.product.isPublished && l.product.sellOnline);
  const items = lines.map((l) => ({ kind: "product", quantity: l.quantity ?? 1, unitAmount: l.product.priceAmount, taxable: l.product.taxable, lineId: l.id, product: l.product }));
  const pct = await planDiscountPercent(tx2, cart.customerId);
  const partsValue = items.filter((i) => i.product.type !== "digester_kit").reduce((s, i) => s + i.quantity * i.unitAmount, 0);
  const discount = Number(pct) > 0 ? percentOf(partsValue, pct) : 0;
  const delivery = cart.fulfilment === "delivery" && items.length ? cart.serviceArea?.deliveryFeeAmount ?? 0 : 0;
  const priced = priceLines([...items, ...discount > 0 ? [{ kind: "discount", quantity: 1, unitAmount: -discount, taxable: false }] : [], ...delivery > 0 ? [{ kind: "delivery", quantity: 1, unitAmount: delivery, taxable: true }] : []], settings);
  const stock = await Promise.all(items.map(async (i) => ({ lineId: i.lineId, available: await availableQuantity(tx2, i.product.id) })));
  return {
    id: cart.id,
    fulfilment: cart.fulfilment,
    currencyCode: settings.currencyCode,
    serviceArea: cart.serviceArea ? { id: cart.serviceArea.id, name: cart.serviceArea.name } : null,
    pickupBranch: cart.pickupBranch ? { id: cart.pickupBranch.id, name: cart.pickupBranch.name, address: cart.pickupBranch.address } : null,
    address: cart.address ?? {},
    name: cart.name,
    email: cart.email,
    phone: cart.phone,
    lines: items.map((i, idx) => ({ id: i.lineId, productId: i.product.id, name: i.product.name, slug: i.product.slug, imageUrl: i.product.imageUrl, quantity: i.quantity, unitAmount: i.unitAmount, totalAmount: priced.lines[idx].totalAmount, available: stock[idx].available })),
    planDiscountPercent: pct,
    discountAmount: priced.discountAmount,
    deliveryAmount: delivery,
    subtotalAmount: priced.subtotalAmount - delivery,
    taxAmount: priced.taxAmount,
    totalAmount: priced.totalAmount,
    count: items.reduce((s, i) => s + i.quantity, 0)
  };
}
async function addToCart(tx2, cartId, productId, quantity) {
  const product = await tx2.product.findUnique({ where: { id: productId } });
  if (!product || !product.isPublished || !product.sellOnline) throw new DomainError(Codes.NOT_FOUND, "That item is not for sale online.");
  if (product.requiresSurvey) throw new DomainError(Codes.GUARD_FAILED, "This system needs a site survey first. Ask for a quote.");
  const q = int(quantity, "Quantity", { min: 1, max: 99 });
  const existing = await tx2.cartLine.findFirst({ where: { cartId, productId } });
  if (existing) await tx2.cartLine.update({ where: { id: existing.id }, data: { quantity: Math.min(99, (existing.quantity ?? 0) + q), unitAmount: product.priceAmount } });
  else {
    if (await tx2.cartLine.count({ where: { cartId } }) >= 50) throw new DomainError(Codes.INVALID_INPUT, "A cart holds at most 50 different items.");
    await tx2.cartLine.create({ data: { cartId, productId, quantity: q, unitAmount: product.priceAmount } });
  }
}
async function updateCartLine(tx2, cartId, lineId, quantity) {
  const line = await tx2.cartLine.findFirst({ where: { id: lineId, cartId } });
  if (!line) throw new DomainError(Codes.NOT_FOUND, "Line not found.");
  const q = int(quantity, "Quantity", { min: 0, max: 99 });
  if (q === 0) await tx2.cartLine.delete({ where: { id: line.id } });
  else await tx2.cartLine.update({ where: { id: line.id }, data: { quantity: q } });
}
async function removeCartLine(tx2, cartId, lineId) {
  await tx2.cartLine.deleteMany({ where: { id: lineId, cartId } });
}
async function setCartFulfilment(tx2, cartId, input) {
  const fulfilment = oneOf(input.fulfilment, ["delivery", "pickup"], "Delivery or pickup");
  const address = Object.fromEntries(["addressLine", "city", "region", "country", "postcode", "directions"].map((k) => [k, str(input.address?.[k], 300)]));
  let serviceAreaId = null;
  let pickupBranchId = null;
  if (fulfilment === "delivery") {
    const area = await matchArea(tx2, address);
    if (!area) throw new DomainError(Codes.OUT_OF_AREA, "We do not deliver to that address yet. Pick up at a branch, or call us.");
    serviceAreaId = area.id;
  } else {
    const branch = input.pickupBranchId ? await tx2.branch.findUnique({ where: { id: input.pickupBranchId } }) : null;
    if (!branch?.isActive) throw new DomainError(Codes.INVALID_INPUT, "Pick a branch to collect from.");
    pickupBranchId = branch.id;
  }
  await tx2.cart.update({ where: { id: cartId }, data: { fulfilment, address, serviceAreaId, pickupBranchId, name: str(input.name, 200), email: normEmail(input.email), phone: normPhone(input.phone) } });
}
async function completeCart(uow, actor, cartId, keyHash2) {
  const tx2 = uow.tx;
  const rows = await tx2.$queryRaw`SELECT id FROM "Cart" WHERE id = ${cartId} FOR UPDATE`;
  if (!rows.length) throw new DomainError(Codes.NOT_FOUND, "Cart not found.");
  const cart = await tx2.cart.findUnique({ where: { id: cartId } });
  if (cart?.status !== "active") throw new DomainError(Codes.INVALID_TRANSITION, "This cart has already been checked out.", { currentStatus: cart?.status });
  const priced = await priceCart(tx2, cartId);
  if (!priced.lines.length) throw new DomainError(Codes.INVALID_INPUT, "Your cart is empty.");
  for (const l of priced.lines) if (l.available < l.quantity) throw new DomainError(Codes.OUT_OF_STOCK, `Only ${l.available} ${l.name} left.`, { field: l.productId });
  if (cart.fulfilment === "delivery" && !cart.serviceAreaId) throw new DomainError(Codes.INVALID_INPUT, "Add a delivery address.");
  if (cart.fulfilment === "pickup" && !cart.pickupBranchId) throw new DomainError(Codes.INVALID_INPUT, "Pick a branch to collect from.");
  const customer = actor.kind === "user" && actor.customerId ? await tx2.customer.findUnique({ where: { id: actor.customerId } }) : await findOrCreateCustomer(uow, actor, { name: req(cart.name, "Name", 200), phone: cart.phone, email: cart.email });
  const products = await tx2.product.findMany({ where: { id: { in: priced.lines.map((l) => l.productId) } } });
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines = priced.lines.map((l) => {
    const p = byId.get(l.productId);
    return { kind: "product", productId: p.id, name: p.name, sku: p.sku, quantity: l.quantity, unitAmount: p.priceAmount, taxable: p.taxable, warrantyMonths: p.warrantyMonths ?? 0, requiresInstallation: false, snapshot: { name: p.name, sku: p.sku, priceAmount: p.priceAmount, warrantyMonths: p.warrantyMonths ?? 0, type: p.type } };
  });
  if (priced.discountAmount > 0) lines.push({ kind: "discount", productId: null, name: `Service plan discount (${priced.planDiscountPercent}%)`, sku: "", quantity: 1, unitAmount: -priced.discountAmount, taxable: false, warrantyMonths: 0, requiresInstallation: false, snapshot: {} });
  const area = cart.serviceAreaId ? await tx2.serviceArea.findUnique({ where: { id: cart.serviceAreaId } }) : null;
  const channel = actor.kind === "user" && !actor.customerId && actor.permissions.has("canAccessDashboard") ? "staff" : "shop";
  const order = await createOrderFromLines(uow, actor, {
    channel,
    lines,
    customerId: customer.id,
    branchId: cart.pickupBranchId ?? area?.branchId ?? null,
    salesAgentId: channel === "staff" ? actorUserId(actor) : null,
    fulfilment: cart.fulfilment,
    deliveryAmount: priced.deliveryAmount,
    shippingAddress: { ...cart.address, name: cart.name, phone: cart.phone }
  });
  if (priced.totalAmount !== order.totalAmount) throw new DomainError(Codes.STALE_STATE, "Prices changed while you were checking out. Review your cart.");
  await tx2.cart.update({ where: { id: cartId }, data: { status: "converted", orderId: order.id, tokenHash: null } });
  const session = await openSession(uow, { code: "bank_transfer", amount: order.totalAmount, currencyCode: order.currencyCode, purpose: "full", description: `Order ${order.number}`, target: { orderId: order.id, customerId: order.customerId }, keyHash: keyHash2 ?? null });
  await tx2.paymentSession.update({ where: { id: session.id }, data: { providerId: null } });
  return { orderId: order.id, orderNumber: order.number, orderCode: order.publicCode, sessionCode: session.publicCode, amount: order.totalAmount, currencyCode: order.currencyCode };
}

// features/keystone/mutations/storefront.ts
init_payments();
init_tickets();
init_systems();

// features/keystone/services/backoffice.ts
init_errors();
init_cas();
init_actor();
init_sequence();
init_settings();
init_stock();
init_money();
init_subscriptions2();
init_payments();
init_util();
init_time();
async function savePurchaseOrder(uow, actor, input) {
  requirePermission(actor, "canManageInventory");
  const tx2 = uow.tx;
  const settings = await getSettings(tx2);
  if (!input.lines?.length) throw new DomainError(Codes.INVALID_INPUT, "Add at least one line.");
  const lines = input.lines.map((l) => ({ productId: str(l.productId, 60), quantity: int(l.quantity, "Quantity", { min: 1, max: 1e6 }), unitCostAmount: int(l.unitCostAmount, "Unit cost", { min: 0 }) }));
  const total = lines.reduce((s, l) => s + l.quantity * l.unitCostAmount, 0);
  const data = { supplierId: input.supplierId, locationId: input.locationId, expectedAt: input.expectedAt ? new Date(input.expectedAt) : null, notes: str(input.notes, 2e3), totalAmount: total, currencyCode: settings.currencyCode };
  if (input.purchaseOrderId) {
    const po2 = await lockRow(tx2, "PurchaseOrder", input.purchaseOrderId);
    if (po2.status !== "draft") throw new DomainError(Codes.INVALID_TRANSITION, "Only a draft order is edited.", { currentStatus: po2.status });
    await tx2.purchaseOrderLine.deleteMany({ where: { purchaseOrderId: po2.id } });
    await tx2.purchaseOrder.update({ where: { id: po2.id }, data: { ...data, version: { increment: 1 }, lines: { create: lines } } });
    auditChange(uow, actor, "PurchaseOrder", po2.id, "po.edited", { total });
    return tx2.purchaseOrder.findUnique({ where: { id: po2.id } });
  }
  const po = await tx2.purchaseOrder.create({ data: { number: await nextNumber(tx2, "PO"), status: "draft", ...data, lines: { create: lines } } });
  auditChange(uow, actor, "PurchaseOrder", po.id, "po.created", { total }, { toStatus: "draft" });
  return po;
}
async function transitionPurchaseOrder(uow, actor, input) {
  requirePermission(actor, "canManageInventory");
  const map = { send: { from: ["draft"], to: "sent" }, close: { from: ["partially_received", "received"], to: "closed" }, cancel: { from: ["draft", "sent"], to: "cancelled" } };
  const m = map[input.action];
  if (!m) throw new DomainError(Codes.INVALID_INPUT, "Unknown move.");
  return transition(uow, { model: "PurchaseOrder", id: input.purchaseOrderId, from: m.from, to: m.to, expectedVersion: input.expectedVersion, actor, action: `po.${m.to}`, reason: str(input.reason, 500) });
}
async function receivePurchaseOrder(uow, actor, input) {
  requirePermission(actor, "canManageInventory");
  const tx2 = uow.tx;
  const po = await lockRow(tx2, "PurchaseOrder", input.purchaseOrderId);
  if (!["sent", "partially_received"].includes(po.status)) throw new DomainError(Codes.INVALID_TRANSITION, "Send the order before receiving it.", { currentStatus: po.status });
  if (input.expectedVersion !== void 0 && input.expectedVersion !== null && input.expectedVersion !== po.version) throw new DomainError(Codes.STALE_STATE, "This was changed by someone else. Reload and try again.", { currentVersion: po.version });
  const locationId = input.locationId ?? po.locationId;
  if (!locationId) throw new DomainError(Codes.INVALID_INPUT, "Pick where the stock goes.");
  let received = 0;
  for (const r of input.lines ?? []) {
    const qty2 = int(r.quantity, "Quantity", { min: 0, max: 1e6 });
    if (!qty2) continue;
    const line = await tx2.purchaseOrderLine.findFirst({ where: { id: r.lineId, purchaseOrderId: po.id }, include: { product: true } });
    if (!line?.productId) throw new DomainError(Codes.INVALID_INPUT, "Line not on this order.");
    const left = line.quantity - (line.receivedQuantity ?? 0);
    if (qty2 > left) throw new DomainError(Codes.INVALID_INPUT, `Only ${left} of ${line.product?.name} are still expected.`);
    await receive(tx2, line.productId, locationId, qty2, { refType: "PurchaseOrder", refId: po.id, userId: actorUserId(actor), unitCostAmount: line.unitCostAmount });
    await tx2.purchaseOrderLine.update({ where: { id: line.id }, data: { receivedQuantity: { increment: qty2 } } });
    if (line.product?.isSerialized) {
      const serials = (r.serialNumbers ?? []).map((s) => str(s, 80)).filter(Boolean);
      if (serials.length !== qty2) throw new DomainError(Codes.INVALID_INPUT, `Enter ${qty2} serial number(s) for ${line.product.name}.`);
      for (const serialNumber of serials) await tx2.serializedUnit.create({ data: { serialNumber, status: "in_stock", productId: line.productId, locationId } });
    }
    if (line.unitCostAmount > 0) await tx2.product.update({ where: { id: line.productId }, data: { unitCostAmount: line.unitCostAmount } });
    received += qty2;
  }
  if (!received) throw new DomainError(Codes.INVALID_INPUT, "Enter what arrived.");
  const lines = await tx2.purchaseOrderLine.findMany({ where: { purchaseOrderId: po.id } });
  const complete = lines.every((l) => (l.receivedQuantity ?? 0) >= l.quantity);
  return transition(uow, { model: "PurchaseOrder", id: po.id, from: ["sent", "partially_received"], to: complete ? "received" : "partially_received", actor, action: complete ? "po.received" : "po.partially_received", data: {} });
}
async function adjustStock(uow, actor, input) {
  requirePermission(actor, "canManageInventory");
  const tx2 = uow.tx;
  const reason = str(input.reason, 300);
  if (!reason) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
  let delta = input.delta !== void 0 && input.delta !== null ? Math.trunc(Number(input.delta)) : NaN;
  if (input.countedQuantity !== void 0 && input.countedQuantity !== null) {
    const counted = int(input.countedQuantity, "Counted", { min: 0 });
    const { lockLevel: lockLevel2 } = await Promise.resolve().then(() => (init_stock(), stock_exports));
    const level = await lockLevel2(tx2, input.productId, input.locationId);
    delta = counted - level.onHand;
    if (delta === 0) return { delta: 0 };
  }
  if (!Number.isSafeInteger(delta) || delta === 0) throw new DomainError(Codes.INVALID_INPUT, "Enter the change or the counted number.");
  const result = await adjust(tx2, input.productId, input.locationId, delta, { refType: "Adjustment", refId: input.locationId, userId: actorUserId(actor), reason });
  auditChange(uow, actor, "StockLevel", `${input.productId}:${input.locationId}`, "stock.adjusted", { delta, ...result }, { reason });
  return { delta, ...result };
}
async function transferStock(uow, actor, input) {
  requirePermission(actor, "canManageInventory");
  const qty2 = int(input.quantity, "Quantity", { min: 1, max: 1e6 });
  await transfer(uow.tx, input.productId, input.fromLocationId, input.toLocationId, qty2, { refType: "Transfer", refId: `${input.fromLocationId}>${input.toLocationId}`, userId: actorUserId(actor), reason: str(input.reason, 300) });
  await uow.tx.serializedUnit.updateMany({ where: { productId: input.productId, locationId: input.fromLocationId, status: "in_stock" }, data: {} });
  auditChange(uow, actor, "StockLevel", input.productId, "stock.transferred", { from: input.fromLocationId, to: input.toLocationId, quantity: qty2 });
  return { quantity: qty2 };
}
async function moveSerial(uow, actor, input) {
  requirePermission(actor, "canManageInventory");
  const unit = await uow.tx.serializedUnit.findUnique({ where: { serialNumber: str(input.serialNumber, 80) } });
  if (!unit) throw new DomainError(Codes.NOT_FOUND, "Serial not found.");
  const status2 = input.status ? oneOf(input.status, ["in_stock", "returned", "scrapped"], "Status") : unit.status;
  if (unit.status === "installed") throw new DomainError(Codes.GUARD_FAILED, "An installed unit moves with its system.");
  await uow.tx.serializedUnit.update({ where: { id: unit.id }, data: { status: status2, locationId: input.locationId ?? unit.locationId } });
  auditChange(uow, actor, "SerializedUnit", unit.id, "serial.moved", { status: status2, locationId: input.locationId }, { reason: input.reason });
  return uow.tx.serializedUnit.findUnique({ where: { id: unit.id } });
}
var INCENTIVE = {
  submit: { from: ["draft"], to: "submitted" },
  approve: { from: ["submitted"], to: "approved" },
  reject: { from: ["submitted"], to: "rejected" },
  mark_paid: { from: ["approved"], to: "paid" },
  withdraw: { from: ["draft", "submitted"], to: "withdrawn" }
};
async function transitionIncentiveApplication(uow, actor, input) {
  requirePermission(actor, "canManageIncentives");
  const tx2 = uow.tx;
  const m = INCENTIVE[input.action];
  if (!m) throw new DomainError(Codes.INVALID_INPUT, "Unknown move.");
  const app = await tx2.incentiveApplication.findUnique({ where: { id: input.applicationId }, include: { program: true, media: true } });
  if (!app) throw new DomainError(Codes.NOT_FOUND, "Application not found.");
  const reason = str(input.reason, 1e3);
  const data = {};
  if (input.action === "submit") {
    const required = Array.isArray(app.program?.requiredDocuments) ? app.program.requiredDocuments : [];
    if (required.length > app.media.length) throw new DomainError(Codes.GUARD_FAILED, `Attach the required documents: ${required.join(", ")}.`);
    Object.assign(data, { submittedAt: uow.now, reference: str(input.reference, 120) || app.reference });
  }
  if (["approve", "reject"].includes(input.action)) data.decidedAt = uow.now;
  if (input.action === "mark_paid") data.paidAt = uow.now;
  if (input.action === "reject") {
    if (!reason) throw new DomainError(Codes.INVALID_INPUT, "Give the reason the programme gave.");
    const settings = await getSettings(tx2);
    const handling = input.rejectionHandling ?? (settings.incentiveRejectionPolicy === "final_instalment" ? "final_instalment" : "absorb");
    data.rejectionHandling = handling;
    if (handling === "final_instalment" && app.treatment === "off_price_now" && app.orderId && app.amount > 0) {
      const order = await lockRow(tx2, "Order", app.orderId);
      if (!order.planId) throw new DomainError(Codes.GUARD_FAILED, "This order has no plan to add an instalment to. Absorb it instead.");
      const top = await tx2.installment.aggregate({ where: { planId: order.planId }, _max: { sequence: true } });
      await tx2.installment.create({ data: { planId: order.planId, sequence: (top._max.sequence ?? 0) + 1, label: `${app.program?.name ?? "Incentive"} not paid`, amount: app.amount, dueDate: uow.now, trigger: "date", status: "due" } });
      await tx2.paymentPlan.update({ where: { id: order.planId }, data: { totalAmount: { increment: app.amount }, status: "active", version: { increment: 1 } } });
      await tx2.order.update({ where: { id: order.id }, data: { totalAmount: { increment: app.amount }, discountAmount: { decrement: Math.min(order.discountAmount, app.amount) } } });
    }
  }
  if (input.action === "mark_paid" && app.treatment === "paid_to_customer_later") data.notes = `${app.notes ? `${app.notes}
` : ""}Paid to the customer by the programme`;
  return transition(uow, { model: "IncentiveApplication", id: app.id, from: m.from, to: m.to, expectedVersion: input.expectedVersion, actor, action: `incentive.${m.to}`, reason, data });
}
async function openIncentiveApplication(uow, actor, input) {
  requirePermission(actor, "canManageIncentives");
  const tx2 = uow.tx;
  const program = await tx2.incentiveProgram.findUnique({ where: { id: input.programId } });
  if (!program?.isActive) throw new DomainError(Codes.INVALID_INPUT, "Pick an active programme.");
  const settings = await getSettings(tx2);
  const app = await tx2.incentiveApplication.create({ data: { status: "draft", programId: program.id, orderId: input.orderId ?? null, customerId: input.customerId, amount: Math.max(0, Math.trunc(Number(input.amount ?? 0))), currencyCode: settings.currencyCode, treatment: program.treatment, notes: str(input.notes, 2e3) } });
  auditChange(uow, actor, "IncentiveApplication", app.id, "incentive.opened", {}, { toStatus: "draft" });
  return app;
}
async function approveCommission(uow, actor, input) {
  requirePermission(actor, "canManageCommissions");
  const action = input.action ?? "approve";
  const m = { approve: { from: ["accrued"], to: "approved", data: { approvedAt: /* @__PURE__ */ new Date() } }, mark_paid: { from: ["approved"], to: "paid", data: { paidAt: /* @__PURE__ */ new Date() } }, claw_back: { from: ["accrued", "approved", "paid"], to: "clawed_back", data: { clawedBackAt: /* @__PURE__ */ new Date() } } }[action];
  if (!m) throw new DomainError(Codes.INVALID_INPUT, "Unknown move.");
  if (action === "claw_back" && !str(input.reason, 500)) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
  return transition(uow, { model: "Commission", id: input.commissionId, from: m.from, to: m.to, expectedVersion: input.expectedVersion, actor, action: `commission.${m.to}`, reason: str(input.reason, 500), data: m.data });
}
async function grantReferralReward(uow, actor, input) {
  requirePermission(actor, "canManageCommissions", "canManagePayments");
  const tx2 = uow.tx;
  const action = input.action ?? "grant";
  const r = await tx2.referral.findUnique({ where: { id: input.referralId } });
  if (!r) throw new DomainError(Codes.NOT_FOUND, "Referral not found.");
  if (action === "void") {
    const reason = str(input.reason, 500);
    if (!reason) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
    return transition(uow, { model: "Referral", id: r.id, from: ["pending", "qualified", "approved"], to: "void", expectedVersion: input.expectedVersion, actor, action: "referral.void", reason, data: { voidReason: reason } });
  }
  if (action === "approve") return transition(uow, { model: "Referral", id: r.id, from: ["qualified"], to: "approved", expectedVersion: input.expectedVersion, actor, action: "referral.approved" });
  if (!r.referrerId) throw new DomainError(Codes.GUARD_FAILED, "This referral has no referrer.");
  const settings = await getSettings(tx2);
  const kind = input.rewardKind ?? "store_credit";
  let amount = r.rewardAmount || settings.referralRewardAmount;
  if (kind === "free_instalment") {
    const inst2 = await tx2.installment.findFirst({ where: { plan: { customerId: r.referrerId, status: { in: ["active", "in_arrears", "defaulted"] } }, status: { notIn: ["paid", "waived", "cancelled"] } }, orderBy: [{ dueDate: "asc" }, { sequence: "asc" }], include: { plan: { include: { order: true } } } });
    if (!inst2?.plan?.order) throw new DomainError(Codes.GUARD_FAILED, "The referrer has no instalment due. Give store credit instead.");
    amount = inst2.amount - inst2.paidAmount;
    await tx2.order.update({ where: { id: inst2.plan.order.id }, data: { discountAmount: { increment: amount }, totalAmount: { decrement: amount } } });
    await tx2.installment.update({ where: { id: inst2.id }, data: { status: "waived", waivedReason: "Referral reward", version: { increment: 1 } } });
    await tx2.paymentPlan.update({ where: { id: inst2.plan.id }, data: { totalAmount: { decrement: amount }, version: { increment: 1 } } });
  } else {
    if (amount <= 0) throw new DomainError(Codes.GUARD_FAILED, "Set the referral reward amount in settings first.");
    await tx2.customer.update({ where: { id: r.referrerId }, data: { storeCreditAmount: { increment: amount } } });
  }
  return transition(uow, { model: "Referral", id: r.id, from: ["approved", "qualified"], to: "rewarded", expectedVersion: input.expectedVersion, actor, action: "referral.rewarded", data: { rewardedAt: uow.now, rewardAmount: amount, rewardKind: kind } });
}
async function waiveInstallment(uow, actor, input) {
  requirePermission(actor, "canManagePlans");
  const tx2 = uow.tx;
  const reason = str(input.reason, 500);
  if (!reason) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
  const inst2 = await tx2.installment.findUnique({ where: { id: input.installmentId }, include: { plan: { include: { order: true } } } });
  if (!inst2?.plan) throw new DomainError(Codes.NOT_FOUND, "Instalment not found.");
  await lockRow(tx2, "PaymentPlan", inst2.plan.id);
  const waived = inst2.amount - inst2.paidAmount;
  const out = await transition(uow, { model: "Installment", id: inst2.id, from: ["scheduled", "due", "partially_paid", "overdue"], to: "waived", expectedVersion: input.expectedVersion, actor, action: "installment.waived", reason, data: { waivedReason: reason } });
  await tx2.paymentPlan.update({ where: { id: inst2.plan.id }, data: { totalAmount: { decrement: waived }, version: { increment: 1 } } });
  if (inst2.plan.order) await tx2.order.update({ where: { id: inst2.plan.order.id }, data: { totalAmount: { decrement: waived }, discountAmount: { increment: waived } } });
  await settlePlanIfDone(uow, inst2.plan.id);
  return out;
}
async function settlePlanIfDone(uow, planId) {
  const open = await uow.tx.installment.count({ where: { planId, status: { notIn: ["paid", "waived", "cancelled"] } } });
  const plan = await uow.tx.paymentPlan.findUnique({ where: { id: planId } });
  if (!open && plan && ["pending", "active", "in_arrears", "defaulted"].includes(plan.status)) await transition(uow, { model: "PaymentPlan", id: planId, from: [plan.status], to: "completed", actor: { kind: "system", name: "plans" }, action: "plan.completed" });
}
async function reschedulePlan(uow, actor, input) {
  requirePermission(actor, "canManagePlans");
  const tx2 = uow.tx;
  const reason = str(input.reason, 500);
  if (!reason) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
  const plan = await lockRow(tx2, "PaymentPlan", input.planId);
  if (input.expectedVersion !== void 0 && input.expectedVersion !== null && input.expectedVersion !== plan.version) throw new DomainError(Codes.STALE_STATE, "This was changed by someone else. Reload and try again.", { currentVersion: plan.version });
  if (!["active", "in_arrears", "defaulted", "pending"].includes(plan.status)) throw new DomainError(Codes.INVALID_TRANSITION, "This plan is closed.", { currentStatus: plan.status });
  const days = Math.trunc(Number(input.shiftDays ?? 0));
  const months = Math.trunc(Number(input.shiftMonths ?? 0));
  if (!days && !months || Math.abs(days) > 365 || Math.abs(months) > 24) throw new DomainError(Codes.INVALID_INPUT, "Shift by up to 365 days or 24 months.");
  const { addMonths: addMonths2, addDays: addDays2 } = await Promise.resolve().then(() => (init_time(), time_exports));
  const rows = await tx2.installment.findMany({ where: { planId: plan.id, status: { in: ["scheduled", "due", "partially_paid", "overdue"] }, dueDate: { not: null } } });
  for (const r of rows) {
    const next = months ? addMonths2(r.dueDate, months) : addDays2(r.dueDate, days);
    await tx2.installment.update({ where: { id: r.id }, data: { dueDate: next, status: r.status === "overdue" || r.status === "due" ? next.getTime() > uow.now.getTime() ? "scheduled" : "due" : r.status, version: { increment: 1 } } });
  }
  const settings = await getSettings(tx2);
  const fresh = await tx2.installment.findMany({ where: { planId: plan.id, status: { notIn: ["paid", "waived", "cancelled"] } }, orderBy: { sequence: "asc" } });
  const late = fresh.some((r) => installmentEffectiveStatus(r, uow.now, settings.instalmentGraceDays) === "overdue");
  await tx2.paymentPlan.update({ where: { id: plan.id }, data: { version: { increment: 1 }, status: plan.status === "pending" ? "pending" : late ? plan.status : "active", nextDueAt: fresh.find((r) => r.dueDate)?.dueDate ?? null } });
  auditChange(uow, actor, "PaymentPlan", plan.id, "plan.rescheduled", { days, months, instalments: rows.length }, { reason });
  return tx2.paymentPlan.findUnique({ where: { id: plan.id } });
}
async function installmentSession(uow, actor, input) {
  const tx2 = uow.tx;
  const settings = await getSettings(tx2);
  const plan = await lockRow(tx2, "PaymentPlan", input.planId);
  if (input.customerId && plan.customerId !== input.customerId) throw new DomainError(Codes.NOT_FOUND, "Plan not found.");
  const order = await tx2.order.findFirst({ where: { planId: plan.id } });
  if (!order) throw new DomainError(Codes.NOT_FOUND, "Plan has no order.");
  const open = await tx2.installment.findMany({ where: { planId: plan.id, status: { notIn: ["paid", "waived", "cancelled"] } }, orderBy: { sequence: "asc" } });
  if (!open.length) throw new DomainError(Codes.GUARD_FAILED, "Nothing is due on this plan.");
  let rows = input.payoff ? open : input.installmentIds?.length ? open.filter((r) => input.installmentIds.includes(r.id)) : [open[0]];
  if (!rows.length) throw new DomainError(Codes.INVALID_INPUT, "Pick instalments on this plan.");
  rows = open.slice(0, Math.max(...rows.map((r) => open.indexOf(r))) + 1);
  let amount = rows.reduce((s2, r) => s2 + r.amount - r.paidAmount, 0);
  if (input.payoff && settings.waivePlanFeeOnPayoff && plan.planFeeAmount > 0) {
    const future = open.filter((r) => r.dueDate && r.dueDate.getTime() > uow.now.getTime());
    const instalmentCount = await tx2.installment.count({ where: { planId: plan.id, sequence: { gt: 0 } } });
    const feeBack = instalmentCount ? Math.floor(plan.planFeeAmount * future.length / instalmentCount) : 0;
    if (feeBack > 0) {
      const last = future[future.length - 1];
      await tx2.installment.update({ where: { id: last.id }, data: { amount: last.amount - Math.min(feeBack, last.amount - last.paidAmount), version: { increment: 1 } } });
      await tx2.paymentPlan.update({ where: { id: plan.id }, data: { totalAmount: { decrement: Math.min(feeBack, last.amount - last.paidAmount) }, version: { increment: 1 } } });
      await tx2.order.update({ where: { id: order.id }, data: { totalAmount: { decrement: Math.min(feeBack, last.amount - last.paidAmount) } } });
      amount -= Math.min(feeBack, last.amount - last.paidAmount);
      auditChange(uow, actor, "PaymentPlan", plan.id, "plan.payoff_fee_waived", { amount: feeBack });
    }
  }
  const s = await openSession(uow, { code: "bank_transfer", amount, currencyCode: plan.currencyCode, purpose: input.payoff ? "payoff" : "instalment", description: input.payoff ? `${order.number} payoff` : `${order.number} ${rows.map((r) => r.label).join(", ")}`.slice(0, 280), target: { orderId: order.id, installmentIds: rows.map((r) => r.id), customerId: plan.customerId } });
  await tx2.paymentSession.update({ where: { id: s.id }, data: { providerId: null } });
  return { sessionCode: s.publicCode, amount, currencyCode: plan.currencyCode };
}
async function applyStoreCredit(uow, actor, input) {
  requirePermission(actor, "canManagePayments");
  const tx2 = uow.tx;
  const order = await lockRow(tx2, "Order", input.orderId);
  if (!order.customerId) throw new DomainError(Codes.GUARD_FAILED, "No customer.");
  const customer = await lockRow(tx2, "Customer", order.customerId);
  const due = order.totalAmount - (order.paidAmount - order.refundedAmount);
  const amount = Math.min(int(input.amount, "Amount", { min: 1 }), customer.storeCreditAmount, due);
  if (amount <= 0) throw new DomainError(Codes.GUARD_FAILED, "No credit or nothing due.");
  await tx2.customer.update({ where: { id: customer.id }, data: { storeCreditAmount: { decrement: amount } } });
  const payment = await tx2.payment.create({ data: { status: "verified", method: "store_credit", amount, currencyCode: order.currencyCode, reference: `credit:${order.number}:${uow.now.getTime()}`, receivedAt: uow.now, verifiedAt: uow.now, orderId: order.id, customerId: customer.id, verifiedById: actorUserId(actor) } });
  const { applyMoney: applyMoney2 } = await Promise.resolve().then(() => (init_money(), money_exports));
  await applyMoney2(uow, actor, payment.id);
  auditChange(uow, actor, "Payment", payment.id, "payment.store_credit", { amount }, { toStatus: "verified" });
  return payment;
}
async function subscribeToPlan(uow, actor, input) {
  const tx2 = uow.tx;
  const plan = await tx2.servicePlan.findUnique({ where: { id: input.planId } });
  assertSellable(plan);
  const system = await tx2.installedSystem.findUnique({ where: { id: input.systemId } });
  if (!system || input.customerId && system.customerId !== input.customerId) throw new DomainError(Codes.NOT_FOUND, "System not found.");
  if (["decommissioned"].includes(system.status)) throw new DomainError(Codes.GUARD_FAILED, "This system is decommissioned.");
  const live = await tx2.servicePlanSubscription.findFirst({ where: { systemId: system.id, status: { in: ["active", "pending_payment"] } } });
  if (live?.status === "active") throw new DomainError(Codes.GUARD_FAILED, "This system already has a plan. Renew it instead.");
  const sub = live ?? await tx2.servicePlanSubscription.create({ data: { status: "pending_payment", priceAmount: plan.priceAmount, currencyCode: plan.currencyCode, billing: plan.billing, planId: plan.id, systemId: system.id, customerId: system.customerId, autoRenew: false } });
  if (!live) auditChange(uow, actor, "ServicePlanSubscription", sub.id, "subscription.created", { planId: plan.id }, { toStatus: "pending_payment" });
  const s = await openSession(uow, { code: "bank_transfer", amount: sub.priceAmount, currencyCode: sub.currencyCode, purpose: "plan", description: `${plan.name} for ${system.number}`, target: { subscriptionId: sub.id, customerId: system.customerId } });
  await tx2.paymentSession.update({ where: { id: s.id }, data: { providerId: null } });
  return { subscriptionId: sub.id, sessionCode: s.publicCode, amount: sub.priceAmount, currencyCode: sub.currencyCode };
}
async function renewSubscription(uow, actor, input) {
  requirePermission(actor, "canManagePlans", "canManageSystems");
  const sub = await uow.tx.servicePlanSubscription.findUnique({ where: { id: input.subscriptionId }, include: { plan: true, system: true } });
  if (!sub || sub.status === "cancelled") throw new DomainError(Codes.NOT_FOUND, "Subscription not found.");
  const s = await openSession(uow, { code: "bank_transfer", amount: sub.priceAmount, currencyCode: sub.currencyCode, purpose: "plan", description: `Renew ${sub.plan?.name ?? "plan"} for ${sub.system?.number ?? ""}`, target: { subscriptionId: sub.id, customerId: sub.customerId } });
  await uow.tx.paymentSession.update({ where: { id: s.id }, data: { providerId: null } });
  return { sessionCode: s.publicCode, amount: sub.priceAmount, currencyCode: sub.currencyCode };
}
async function cancelSubscription(uow, actor, input) {
  requirePermission(actor, "canManagePlans");
  const tx2 = uow.tx;
  const reason = str(input.reason, 500);
  if (!reason) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
  const sub = await lockRow(tx2, "ServicePlanSubscription", input.subscriptionId);
  const settings = await getSettings(tx2);
  const visitPrice = input.visitListPriceAmount ?? settings.surveyFeeAmount;
  const refundAmount = sub.status === "active" ? proRataRefund(sub, Math.max(0, visitPrice), uow.now) : 0;
  await transition(uow, { model: "ServicePlanSubscription", id: sub.id, from: ["pending_payment", "active", "renewal_due", "grace", "lapsed"], to: "cancelled", expectedVersion: input.expectedVersion, actor, action: "subscription.cancelled", reason, data: { cancelledAt: uow.now, cancelReason: reason, refundAmount } });
  await tx2.visit.updateMany({ where: { subscriptionId: sub.id, status: "requested" }, data: { status: "cancelled", cancelReason: "Plan cancelled", cancelledBy: "company" } });
  let left = refundAmount;
  if (left > 0) {
    const allocs = await tx2.paymentAllocation.findMany({ where: { subscriptionId: sub.id }, include: { payment: true }, orderBy: { createdAt: "desc" } });
    for (const a of allocs) {
      if (left <= 0 || !a.payment) break;
      const take = Math.min(left, a.amount, a.payment.amount - a.payment.refundedAmount);
      if (take <= 0) continue;
      await refund(uow, actor, { paymentId: a.payment.id, amount: take, reason: `Plan cancelled: ${reason}`, payoutReference: input.payoutReference, idempotencyKey: `${input.idempotencyKey}:${a.payment.id}` });
      left -= take;
    }
  }
  return { subscriptionId: sub.id, refundAmount: refundAmount - left };
}

// features/keystone/services/views.ts
init_settings();
init_time();
init_payment();
init_stripe();
var iso = (d) => d ? d.toISOString() : null;
async function paymentMethods(tx2) {
  const settings = await getSettings(tx2);
  const rows = await tx2.paymentProvider.findMany({ orderBy: { sortOrder: "asc" } });
  const byCode = new Map(rows.map((r) => [r.code, r]));
  return PROVIDER_CODES.filter((code) => (byCode.get(code)?.isEnabled ?? true) && PROVIDERS[code].available()).map((code) => ({
    code,
    label: byCode.get(code)?.name || PROVIDERS[code].label,
    kind: PROVIDERS[code].settlement === "processor" ? "card" : "reference",
    customerCanSubmit: PROVIDERS[code].settlement === "processor" || PROVIDERS[code].customerCanSubmit,
    instructions: byCode.get(code)?.instructions || settings.offlinePaymentInstructions[code] || "",
    publishableKey: code === "stripe" ? stripePublishableKey() : ""
  }));
}
async function storefrontInfo(tx2) {
  const settings = await getSettings(tx2);
  const row = await tx2.companySettings.findFirst();
  const branches = await tx2.branch.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: { id: true, name: true, code: true, address: true, phone: true, lat: true, lng: true } });
  return {
    name: settings.name,
    legalName: row?.legalName ?? "",
    country: settings.country,
    currencyCode: settings.currencyCode,
    timezone: settings.timezone,
    units: settings.units,
    phone: settings.phone,
    whatsappNumber: settings.whatsappNumber,
    email: settings.email,
    address: settings.address,
    taxLabel: settings.taxLabel,
    taxRatePercent: settings.taxRatePercent,
    taxInclusive: settings.taxInclusive,
    heroText: row?.heroText ?? "",
    about: row?.about ?? "",
    impactNumbers: row?.impactNumbers ?? [],
    surveyFeeAmount: settings.surveyFeeAmount,
    quoteValidDays: settings.quoteValidDays,
    returnWindowDays: settings.returnWindowDays,
    visitCancelCutoffHours: settings.visitCancelCutoffHours,
    cardPayments: stripeConfigured(),
    branches: branches.map((b) => ({ ...b, lat: b.lat ? String(b.lat) : null, lng: b.lng ? String(b.lng) : null })),
    paymentMethods: await paymentMethods(tx2)
  };
}
function quoteView(q, now = /* @__PURE__ */ new Date()) {
  return {
    code: q.publicCode,
    number: q.number,
    version: q.version,
    kind: q.kind,
    status: quoteEffectiveStatus(q, now),
    validUntil: iso(q.validUntil),
    sentAt: iso(q.sentAt),
    notes: q.notes,
    terms: q.terms,
    currencyCode: q.currencyCode,
    customerName: q.customer?.name ?? "",
    site: q.site ?? null,
    signedName: q.signedName,
    signedAt: iso(q.signedAt),
    acceptedOptionId: q.acceptedOptionId,
    acceptedPlanOfferId: q.acceptedPlanOfferId,
    canAccept: ["sent", "viewed"].includes(quoteEffectiveStatus(q, now)) && q.isLatest,
    order: q.order ? { code: q.order.publicCode, status: q.order.status } : null,
    options: (q.options ?? []).map((o) => ({
      id: o.id,
      label: o.label,
      description: o.description,
      isRecommended: o.isRecommended,
      subtotalAmount: o.subtotalAmount,
      discountAmount: o.discountAmount,
      taxAmount: o.taxAmount,
      totalAmount: o.totalAmount,
      lines: o.lines.map((l) => ({ id: l.id, kind: l.kind, description: l.description, quantity: l.quantity, unitAmount: l.unitAmount, totalAmount: l.totalAmount, productId: l.productId, warrantyMonths: Number(l.snapshot?.warrantyMonths ?? 0) })),
      planOffers: o.planOffers.map((p) => ({ id: p.id, label: p.label, depositAmount: p.depositAmount, instalmentAmount: p.instalmentAmount, instalmentCount: p.instalmentCount, frequency: p.frequency, planFeeAmount: p.planFeeAmount, totalAmount: p.totalAmount, schedule: p.schedule }))
    }))
  };
}
async function sessionView(tx2, code) {
  const s = await tx2.paymentSession.findUnique({ where: { publicCode: code }, include: { provider: true, order: { select: { number: true, publicCode: true, status: true } }, installments: { select: { id: true, label: true, amount: true, paidAmount: true, dueDate: true } }, payments: { select: { status: true, method: true, reference: true, amount: true, receiptNumber: true, rejectReason: true, createdAt: true }, orderBy: { createdAt: "desc" } }, subscription: { include: { plan: { select: { name: true } } } }, visit: { select: { number: true, publicCode: true } } } });
  if (!s) return null;
  const now = /* @__PURE__ */ new Date();
  const status2 = sessionEffectiveStatus(s, now);
  const waiting = s.payments.find((p) => p.status === "submitted");
  return {
    code: s.publicCode,
    status: waiting && status2 !== "captured" ? "awaiting_verification" : status2,
    amount: s.amount,
    currencyCode: s.currencyCode,
    purpose: s.purpose,
    description: s.description,
    expiresAt: iso(s.expiresAt),
    provider: s.provider?.code ?? null,
    order: s.order ? { number: s.order.number, code: s.order.publicCode, status: s.order.status } : null,
    visit: s.visit ? { number: s.visit.number, code: s.visit.publicCode } : null,
    plan: s.subscription ? { name: s.subscription.plan?.name ?? "" } : null,
    installments: s.installments.map((i) => ({ ...i, dueDate: iso(i.dueDate) })),
    payments: s.payments.map((p) => ({ status: p.status, method: p.method, reference: p.reference, amount: p.amount, receiptNumber: p.receiptNumber, rejectReason: p.rejectReason, at: iso(p.createdAt) })),
    canPay: status2 === "pending" && !waiting,
    methods: status2 === "pending" && !waiting ? await paymentMethods(tx2) : []
  };
}
async function orderView(tx2, where) {
  const o = await tx2.order.findUnique({
    where: where.publicCode ? { publicCode: where.publicCode } : { id: where.id },
    include: {
      lines: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { createdAt: "asc" }, select: { status: true, method: true, amount: true, reference: true, receiptNumber: true, refundedAmount: true, createdAt: true } },
      sessions: { where: { status: { in: ["pending"] } }, orderBy: { createdAt: "desc" }, select: { publicCode: true, amount: true, purpose: true, expiresAt: true, status: true } },
      plan: { include: { installments: { orderBy: { sequence: "asc" } } } },
      installation: { include: { prepTasks: { orderBy: { sortOrder: "asc" } }, visits: { orderBy: { createdAt: "asc" }, select: { type: true, status: true, windowStart: true, windowEnd: true, publicCode: true, number: true } } } },
      refunds: { select: { amount: true, status: true, createdAt: true, reason: true } },
      branch: { select: { name: true, address: true, phone: true } },
      quote: { select: { publicCode: true, number: true } },
      invoices: { select: { number: true, status: true, totalAmount: true, issuedAt: true, dueAt: true } },
      systems: { select: { id: true, number: true, publicCode: true } }
    }
  });
  if (!o) return null;
  const settings = await getSettings(tx2);
  const now = /* @__PURE__ */ new Date();
  return {
    id: o.id,
    code: o.publicCode,
    number: o.number,
    status: o.status,
    channel: o.channel,
    fulfilment: o.fulfilment,
    currencyCode: o.currencyCode,
    subtotalAmount: o.subtotalAmount,
    discountAmount: o.discountAmount,
    deliveryAmount: o.deliveryAmount,
    taxAmount: o.taxAmount,
    totalAmount: o.totalAmount,
    paidAmount: o.paidAmount,
    refundedAmount: o.refundedAmount,
    balanceAmount: o.totalAmount - (o.paidAmount - o.refundedAmount),
    surveyFeeCreditAmount: o.surveyFeeCreditAmount,
    trackingNumber: o.trackingNumber,
    carrier: o.carrier,
    cancelReason: o.cancelReason,
    createdAt: iso(o.createdAt),
    confirmedAt: iso(o.confirmedAt),
    pickedAt: iso(o.pickedAt),
    deliveredAt: iso(o.deliveredAt),
    completedAt: iso(o.completedAt),
    cancelledAt: iso(o.cancelledAt),
    branch: o.branch,
    quote: o.quote ? { code: o.quote.publicCode, number: o.quote.number } : null,
    lines: o.lines.map((l) => ({ id: l.id, kind: l.kind, name: l.name, sku: l.sku, quantity: l.quantity, unitAmount: l.unitAmount, taxAmount: l.taxAmount, totalAmount: l.totalAmount, warrantyMonths: l.warrantyMonths, returnedQuantity: l.returnedQuantity })),
    payments: o.payments.map((p) => ({ status: p.status, method: p.method, amount: p.amount, reference: p.reference, receiptNumber: p.receiptNumber, refundedAmount: p.refundedAmount, at: iso(p.createdAt) })),
    refunds: o.refunds.map((r) => ({ amount: r.amount, status: r.status, reason: r.reason, at: iso(r.createdAt) })),
    payLinks: o.sessions.filter((s) => sessionEffectiveStatus(s, now) === "pending").map((s) => ({ code: s.publicCode, amount: s.amount, purpose: s.purpose, expiresAt: iso(s.expiresAt) })),
    plan: o.plan ? planView(o.plan, settings.instalmentGraceDays, settings.defaultAfterDays, now) : null,
    installation: o.installation ? { number: o.installation.number, status: o.installation.status, targetDate: iso(o.installation.targetDate), prepTasks: o.installation.prepTasks.map((t) => ({ id: t.id, prompt: t.prompt, helpText: t.helpText, isRequired: t.isRequired, status: t.status, doneAt: iso(t.doneAt), doneBy: t.doneBy })), visits: o.installation.visits.map((v) => ({ ...v, windowStart: iso(v.windowStart), windowEnd: iso(v.windowEnd) })) } : null,
    invoices: o.invoices.map((i) => ({ ...i, issuedAt: iso(i.issuedAt), dueAt: iso(i.dueAt) })),
    systems: o.systems
  };
}
function planView(plan, graceDays, defaultAfterDays, now = /* @__PURE__ */ new Date()) {
  const rows = plan.installments ?? [];
  return {
    id: plan.id,
    status: planEffectiveStatus(plan, rows, now, graceDays, defaultAfterDays),
    kind: plan.kind,
    currencyCode: plan.currencyCode,
    totalAmount: plan.totalAmount,
    paidAmount: plan.paidAmount,
    planFeeAmount: plan.planFeeAmount,
    depositAmount: plan.depositAmount,
    balanceAmount: plan.totalAmount - plan.paidAmount,
    frequency: plan.frequency,
    nextDueAt: iso(plan.nextDueAt),
    installments: rows.map((r) => ({ id: r.id, sequence: r.sequence, label: r.label, amount: r.amount, paidAmount: r.paidAmount, dueDate: iso(r.dueDate), status: installmentEffectiveStatus(r, now, graceDays), trigger: r.trigger, paidAt: iso(r.paidAt) }))
  };
}
async function visitView(tx2, code) {
  const { visitByCode: visitByCode2 } = await Promise.resolve().then(() => (init_visits(), visits_exports));
  const v = await visitByCode2(tx2, code);
  if (!v) return null;
  return {
    code: v.publicCode,
    number: v.number,
    type: v.type,
    status: v.status,
    date: v.scheduledDate ? v.scheduledDate.toISOString().slice(0, 10) : null,
    slotIndex: v.slotIndex,
    windowStart: iso(v.windowStart),
    windowEnd: iso(v.windowEnd),
    technicians: v.technicians.map((t) => t.name.split(" ")[0]),
    site: v.site,
    canChange: v.canChange,
    freeChangeUntil: iso(v.freeChangeUntil),
    cutoffHours: v.cutoffHours,
    feeAmount: v.feeAmount,
    feePaid: v.feePaid,
    cancelReason: v.cancelReason
  };
}
async function systemView(tx2, where, full = false) {
  const s = await tx2.installedSystem.findUnique({
    where: where.publicCode ? { publicCode: where.publicCode } : { id: where.id },
    include: { product: { select: { name: true, slug: true, id: true } }, serializedUnit: { select: { serialNumber: true } }, warranties: { orderBy: { component: "asc" } }, subscriptions: { include: { plan: { select: { name: true, slug: true, visitsPerYear: true, partsDiscountPercent: true } } }, orderBy: { createdAt: "desc" } }, site: { select: { label: true, city: true } }, tickets: full ? { orderBy: { createdAt: "desc" }, take: 10, select: { id: true, number: true, status: true, category: true, createdAt: true, resolvedAt: true } } : false, visits: full ? { where: { status: { in: ["scheduled", "requested", "completed"] } }, orderBy: { createdAt: "desc" }, take: 10, select: { number: true, type: true, status: true, windowStart: true, dueAt: true, publicCode: true } } : false }
  });
  if (!s) return null;
  const now = /* @__PURE__ */ new Date();
  const base = { code: s.publicCode, number: s.number, status: s.status, model: s.product?.name ?? "", productSlug: s.product?.slug ?? "", commissionedAt: iso(s.commissionedAt), site: s.site };
  if (!full) return base;
  return {
    ...base,
    id: s.id,
    serialNumber: s.serializedUnit?.serialNumber ?? null,
    installedAt: iso(s.installedAt),
    lastCheckedAt: iso(s.lastCheckedAt),
    nextCheckDueAt: iso(s.nextCheckDueAt),
    warranties: s.warranties.map((w) => ({ component: w.component, startsAt: iso(w.startsAt), endsAt: iso(w.endsAt), isVoid: w.isVoid, active: !w.isVoid && (!w.endsAt || w.endsAt > now) })),
    servicePlan: s.subscriptions.filter((x) => x.status !== "cancelled").map((x) => ({ id: x.id, name: x.plan?.name ?? "", status: subscriptionEffectiveStatus(x, now), currentPeriodEnd: iso(x.currentPeriodEnd), visitsUsed: x.visitsUsed, visitsPerYear: x.plan?.visitsPerYear ?? 0 }))[0] ?? null,
    tickets: (s.tickets ?? []).map((t) => ({ ...t, status: ticketEffectiveStatus(t, now), createdAt: iso(t.createdAt), resolvedAt: iso(t.resolvedAt) })),
    visits: (s.visits ?? []).map((v) => ({ ...v, windowStart: iso(v.windowStart), dueAt: iso(v.dueAt) }))
  };
}
async function ticketView(tx2, id, customerId2) {
  const t = await tx2.serviceTicket.findFirst({ where: { id, customerId: customerId2 }, include: { events: { where: { isCustomerVisible: true }, orderBy: { createdAt: "asc" } }, visits: { orderBy: { createdAt: "desc" }, select: { number: true, type: true, status: true, windowStart: true, windowEnd: true, publicCode: true } }, quotes: { where: { status: { in: ["sent", "viewed", "accepted", "declined", "expired"] } }, orderBy: { createdAt: "desc" }, include: { options: { include: { lines: true, planOffers: true }, orderBy: { sortOrder: "asc" } }, order: { select: { publicCode: true, status: true } } } }, system: { select: { number: true, publicCode: true, product: { select: { name: true } } } } } });
  if (!t) return null;
  const now = /* @__PURE__ */ new Date();
  const sessions = await tx2.paymentSession.findMany({ where: { ticketId: t.id, status: "pending" }, select: { publicCode: true, amount: true, expiresAt: true, status: true } });
  return {
    id: t.id,
    number: t.number,
    status: ticketEffectiveStatus(t, now),
    category: t.category,
    severity: t.severity,
    description: t.description,
    createdAt: iso(t.createdAt),
    resolvedAt: iso(t.resolvedAt),
    resolution: t.resolution,
    warrantyDecision: t.warrantyDecision,
    system: t.system ? { number: t.system.number, code: t.system.publicCode, model: t.system.product?.name ?? "" } : null,
    events: t.events.map((e) => ({ type: e.type, body: e.body, at: iso(e.createdAt) })),
    visits: t.visits.map((v) => ({ ...v, windowStart: iso(v.windowStart), windowEnd: iso(v.windowEnd) })),
    repairQuote: t.quotes[0] ? quoteView({ ...t.quotes[0], customer: null, site: null }, now) : null,
    payLinks: sessions.filter((s) => sessionEffectiveStatus(s, now) === "pending").map((s) => ({ code: s.publicCode, amount: s.amount, expiresAt: iso(s.expiresAt) }))
  };
}

// features/keystone/mutations/storefront.ts
init_settings();
init_time();
init_util();
init_stripe();

// features/keystone/services/accounts.ts
var import_bcryptjs = __toESM(require("bcryptjs"));
init_errors();
init_cas();
init_sequence();
init_settings();
init_util();
var ACCOUNT_EXISTS = "An account with this email already exists. Sign in.";
var NEED_CODE = "We already have your details from an earlier enquiry or order. To link this account, enter the code on your quote, receipt or system sticker.";
var NEED_PRIVATE_CODE = "To link this account, enter the code on your quote or order receipt, or use the email or phone number we have on file.";
async function codeHolder(tx2, code) {
  const c = str(code, 40).toUpperCase();
  if (!c) return null;
  const [q, o, v, s] = await Promise.all([
    tx2.quote.findUnique({ where: { publicCode: c }, select: { customerId: true } }),
    tx2.order.findUnique({ where: { publicCode: c }, select: { customerId: true } }),
    tx2.visit.findUnique({ where: { publicCode: c }, select: { customerId: true } }),
    tx2.installedSystem.findUnique({ where: { publicCode: c }, select: { customerId: true } })
  ]);
  const privateOwner = q?.customerId ?? o?.customerId;
  if (privateOwner) return { customerId: privateOwner, private: true };
  const seenOwner = v?.customerId ?? s?.customerId;
  return seenOwner ? { customerId: seenOwner, private: false } : null;
}
async function registerCustomer(uow, actor, raw) {
  const tx2 = uow.tx;
  const name = str(raw.name, 200);
  const email = normEmail(raw.email);
  const phone = normPhone(raw.phone);
  const password2 = typeof raw.password === "string" ? raw.password : "";
  if (name.length < 2) throw new DomainError(Codes.INVALID_INPUT, "Enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new DomainError(Codes.INVALID_INPUT, "Enter a valid email address.");
  if (password2.length < 8) throw new DomainError(Codes.INVALID_INPUT, "Use a password of at least 8 characters.");
  if (password2.length > 200) throw new DomainError(Codes.INVALID_INPUT, "That password is too long.");
  const existingUser = await tx2.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } }, select: { id: true } });
  if (existingUser) throw new DomainError(Codes.GUARD_FAILED, ACCOUNT_EXISTS);
  const matches = await tx2.customer.findMany({ where: { OR: [{ email }, ...phone ? [{ phone }] : []] }, select: { id: true, userId: true } });
  const holder = raw.code ? await codeHolder(tx2, raw.code) : null;
  let customerId2;
  let codeOnly = false;
  if (matches.length) {
    const match = holder ? matches.find((m) => m.id === holder.customerId) : void 0;
    if (!match) throw new DomainError(Codes.GUARD_FAILED, NEED_CODE);
    if (match.userId) throw new DomainError(Codes.GUARD_FAILED, ACCOUNT_EXISTS);
    customerId2 = match.id;
    await tx2.customer.update({ where: { id: customerId2 }, data: { email, ...phone ? { phone } : {} } });
  } else if (holder) {
    if (!holder.private) throw new DomainError(Codes.GUARD_FAILED, NEED_PRIVATE_CODE);
    const owner = await tx2.customer.findUnique({ where: { id: holder.customerId }, select: { id: true, userId: true } });
    if (!owner) throw new DomainError(Codes.GUARD_FAILED, NEED_PRIVATE_CODE);
    if (owner.userId) throw new DomainError(Codes.GUARD_FAILED, ACCOUNT_EXISTS);
    customerId2 = owner.id;
    codeOnly = true;
  } else {
    const settings = await getSettings(tx2);
    const created = await tx2.customer.create({
      data: { number: await nextNumber(tx2, "C"), name, email, phone, type: "household", currencyCode: settings.currencyCode, referralCode: publicCode("R", 2).replace(/-/g, "").slice(0, 9), contactConsent: false }
    });
    customerId2 = created.id;
  }
  const user = await tx2.user.create({ data: { name, email, phone, password: await import_bcryptjs.default.hash(password2, 10), isActive: true, roleId: null, customer: { connect: { id: customerId2 } } } });
  auditChange(uow, actor, "User", user.id, matches.length || codeOnly ? "customer.account_linked" : "customer.registered", { customerId: customerId2, ...codeOnly ? { linkedBy: "code", loginEmail: email } : {} });
  return { customerId: customerId2 };
}

// features/keystone/mutations/storefront.ts
var graphql4 = String.raw;
var storefrontTypeDefs = graphql4`
  type Query {
    storefrontInfo: JSON
    availableVisitSlots(from: String, days: Int, postcode: String, region: String, country: String): JSON
    checkServiceArea(postcode: String, region: String, country: String): JSON
    getQuoteByCode(code: String!): JSON
    getOrderByCode(code: String!): JSON
    getVisitByCode(code: String!): JSON
    getSystemByCode(code: String!): JSON
    getPaymentSession(code: String!): JSON
    activeCart: JSON
    myOverview: JSON
    myOrders: JSON
    myOrder(id: ID!): JSON
    myPayments: JSON
    mySystems: JSON
    mySystem(id: ID!): JSON
    myTickets: JSON
    myTicket(id: ID!): JSON
    myProfile: JSON
  }
  type Mutation {
    sizeSystem(input: JSON!): JSON
    submitQuoteRequest(input: JSON!, idempotencyKey: String!): JSON
    bookSurveyVisit(leadCode: String!, date: String!, slotIndex: Int!, idempotencyKey: String!): JSON
    acceptQuote(code: String!, optionId: ID!, planOfferId: ID, signedName: String!, idempotencyKey: String!): JSON
    declineQuote(code: String!, reason: String, idempotencyKey: String!): JSON
    addToCart(productId: ID!, quantity: Int!): JSON
    updateCartLineQuantity(lineId: ID!, quantity: Int!): JSON
    removeCartLine(lineId: ID!): JSON
    setCartFulfilment(input: JSON!): JSON
    completeCart(idempotencyKey: String!): JSON
    initiatePaymentSession(code: String!, provider: String!, email: String): JSON
    completePaymentSession(code: String!): JSON
    submitOfflinePayment(code: String!, provider: String!, reference: String!, payerPhone: String, idempotencyKey: String!): JSON
    rescheduleVisitByCode(code: String!, date: String!, slotIndex: Int!, idempotencyKey: String!): JSON
    cancelVisitByCode(code: String!, reason: String, idempotencyKey: String!): JSON
    createTicket(input: JSON!, idempotencyKey: String!): JSON
    completeSitePrepTask(taskId: ID!, done: Boolean!, note: String, idempotencyKey: String!): JSON
    acceptServiceQuote(code: String!, optionId: ID!, signedName: String!, idempotencyKey: String!): JSON
    payInstallment(planId: ID!, installmentIds: [ID!], payoff: Boolean, idempotencyKey: String!): JSON
    subscribeToPlan(planId: ID!, systemId: ID!, idempotencyKey: String!): JSON
    updateMyProfile(input: JSON!): JSON
    registerCustomer(input: JSON!): JSON
  }
`;
var CART_COOKIE = "biogas_cart";
function cookie(context, name) {
  const raw = context.req?.headers?.cookie;
  const header = Array.isArray(raw) ? raw.join(";") : raw ?? "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}
function setCookie(context, name, value, maxAge) {
  const res = context.res;
  if (!res?.setHeader) return;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const prev = res.getHeader?.("Set-Cookie");
  const list9 = Array.isArray(prev) ? prev.map(String) : prev ? [String(prev)] : [];
  res.setHeader("Set-Cookie", [...list9, `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`]);
}
var cartToken = (context) => {
  const h = context.req?.headers?.["x-cart-token"];
  return (Array.isArray(h) ? h[0] : h) || cookie(context, CART_COOKIE);
};
async function ensureCart(context, actor) {
  const existing = await cartByToken(context.prisma, cartToken(context));
  if (existing) return { id: existing.id, token: null };
  const created = await newCart(context.prisma, actor);
  setCookie(context, CART_COOKIE, created.token, 30 * 86400);
  return { id: created.cartId, token: created.token };
}
var guest = (context, key) => anyone(context, key);
var customerId = (context) => {
  try {
    return requireCustomer(anyone(context, "me"));
  } catch {
    throw new DomainError(Codes.NOT_AUTHORIZED, "Sign in with your customer account.");
  }
};
var storefrontResolvers = {
  Query: {
    storefrontInfo: op(async (_r, _a, c) => storefrontInfo(c.prisma)),
    availableVisitSlots: op(async (_r, a, c) => {
      const today = await todayLocal(c.prisma);
      const from = a.from && a.from > today ? a.from : today;
      const area = a.postcode || a.region ? await matchArea(c.prisma, a) : null;
      if ((a.postcode || a.region) && !area) return { served: false, slots: [] };
      const slots = await openSlots(c.prisma, { from, days: Math.min(a.days ?? 14, 14), branchId: area?.branchId ?? null });
      return { served: true, slots: slots.map(({ technicianIds, ...s }) => ({ ...s, free: technicianIds.length })) };
    }),
    checkServiceArea: op(async (_r, a, c) => {
      const area = await matchArea(c.prisma, a);
      return area ? { served: true, area: { name: area.name, deliveryFeeAmount: area.deliveryFeeAmount, installSurchargeAmount: area.installSurchargeAmount, branch: area.branch?.name ?? null } } : { served: false, area: null };
    }),
    getQuoteByCode: op(async (_r, a, c) => {
      const q = await tx(c, (uow) => viewQuote(uow, str(a.code, 40)));
      return q ? quoteView(q) : null;
    }),
    getOrderByCode: op(async (_r, a, c) => orderView(c.prisma, { publicCode: str(a.code, 40) })),
    getVisitByCode: op(async (_r, a, c) => visitView(c.prisma, str(a.code, 40))),
    getSystemByCode: op(async (_r, a, c) => systemView(c.prisma, { publicCode: str(a.code, 40) })),
    getPaymentSession: op(async (_r, a, c) => sessionView(c.prisma, str(a.code, 40))),
    activeCart: op(async (_r, _a, c) => {
      const cart = await cartByToken(c.prisma, cartToken(c));
      return cart ? priceCart(c.prisma, cart.id) : null;
    }),
    myOverview: op(async (_r, _a, c) => myOverview(c, customerId(c))),
    myOrders: op(async (_r, _a, c) => {
      const id = customerId(c);
      const [orders, quotes] = await Promise.all([
        c.prisma.order.findMany({ where: { customerId: id }, orderBy: { createdAt: "desc" }, select: { id: true, number: true, publicCode: true, status: true, totalAmount: true, paidAmount: true, refundedAmount: true, currencyCode: true, createdAt: true, fulfilment: true } }),
        c.prisma.quote.findMany({ where: { customerId: id, status: { notIn: ["draft", "pending_approval", "approved", "cancelled"] } }, orderBy: { createdAt: "desc" }, select: { number: true, version: true, publicCode: true, status: true, validUntil: true, totalAmount: true, currencyCode: true, kind: true, createdAt: true } })
      ]);
      const { quoteEffectiveStatus: quoteEffectiveStatus2 } = await Promise.resolve().then(() => (init_time(), time_exports));
      return { orders: orders.map((o) => ({ ...o, code: o.publicCode, balanceAmount: o.totalAmount - (o.paidAmount - o.refundedAmount) })), quotes: quotes.map((q) => ({ ...q, code: q.publicCode, status: quoteEffectiveStatus2(q, /* @__PURE__ */ new Date()) })) };
    }),
    myOrder: op(async (_r, a, c) => {
      const id = customerId(c);
      const owned = await c.prisma.order.count({ where: { id: a.id, customerId: id } });
      return owned ? orderView(c.prisma, { id: a.id }) : null;
    }),
    myPayments: op(async (_r, _a, c) => {
      const id = customerId(c);
      const settings = await getSettings(c.prisma);
      const [plans, payments, customer] = await Promise.all([
        c.prisma.paymentPlan.findMany({ where: { customerId: id, status: { not: "cancelled" } }, include: { installments: { orderBy: { sequence: "asc" } }, order: { select: { number: true, publicCode: true } } }, orderBy: { createdAt: "desc" } }),
        c.prisma.payment.findMany({ where: { customerId: id }, orderBy: { createdAt: "desc" }, take: 100, select: { status: true, method: true, amount: true, currencyCode: true, reference: true, receiptNumber: true, refundedAmount: true, createdAt: true, order: { select: { number: true } } } }),
        c.prisma.customer.findUnique({ where: { id }, select: { storeCreditAmount: true, currencyCode: true } })
      ]);
      return { storeCreditAmount: customer?.storeCreditAmount ?? 0, plans: plans.map((p) => ({ ...planView(p, settings.instalmentGraceDays, settings.defaultAfterDays), order: p.order ? { number: p.order.number, code: p.order.publicCode } : null })), payments };
    }),
    mySystems: op(async (_r, _a, c) => {
      const id = customerId(c);
      const rows = await c.prisma.installedSystem.findMany({ where: { customerId: id }, orderBy: { createdAt: "desc" }, select: { id: true } });
      return Promise.all(rows.map((r) => systemView(c.prisma, { id: r.id }, true)));
    }),
    mySystem: op(async (_r, a, c) => {
      const id = customerId(c);
      const owned = await c.prisma.installedSystem.count({ where: { id: a.id, customerId: id } });
      if (!owned) return null;
      const view = await systemView(c.prisma, { id: a.id }, true);
      const plans = await c.prisma.servicePlan.findMany({ where: { isPublished: true }, orderBy: { priceAmount: "asc" }, select: { id: true, name: true, slug: true, priceAmount: true, currencyCode: true, billing: true, visitsPerYear: true, partsDiscountPercent: true, priorityResponse: true, includedItems: true, description: true } });
      return { ...view, availablePlans: plans.map((p) => ({ ...p, partsDiscountPercent: String(p.partsDiscountPercent) })) };
    }),
    myTickets: op(async (_r, _a, c) => {
      const id = customerId(c);
      const { ticketEffectiveStatus: ticketEffectiveStatus2 } = await Promise.resolve().then(() => (init_time(), time_exports));
      const rows = await c.prisma.serviceTicket.findMany({ where: { customerId: id }, orderBy: { createdAt: "desc" }, select: { id: true, number: true, status: true, category: true, createdAt: true, resolvedAt: true, system: { select: { number: true } }, visits: { where: { status: { in: ["scheduled", "rescheduled"] } }, select: { windowStart: true }, take: 1 } } });
      return rows.map((t) => ({ ...t, status: ticketEffectiveStatus2(t, /* @__PURE__ */ new Date()), nextVisitAt: t.visits[0]?.windowStart ?? null }));
    }),
    myTicket: op(async (_r, a, c) => ticketView(c.prisma, a.id, customerId(c))),
    myProfile: op(async (_r, _a, c) => {
      const id = customerId(c);
      const cu = await c.prisma.customer.findUnique({ where: { id }, select: { name: true, organisationName: true, type: true, phone: true, altPhone: true, email: true, preferredLanguage: true, preferredContact: true, contactConsent: true, referralCode: true, storeCreditAmount: true, currencyCode: true, number: true } });
      return cu;
    })
  },
  Mutation: {
    sizeSystem: op(async (_r, a, c) => sizeSystem(c.prisma, a.input)),
    submitQuoteRequest: op(async (_r, a, c) => {
      const actor = guest(c, `quote-request:${a.idempotencyKey}`);
      const input = parseLeadInput(a.input, "website");
      return run(c, "submitQuoteRequest", actor, a, async (uow) => {
        const { lead, area } = await createLeadCore(uow, actor, { ...input, assignedToId: null, referrerCustomerId: null });
        const leadCode = `${lead.id}.${keyHash(`lead:${lead.id}:${process.env.SESSION_SECRET ?? ""}`).slice(0, 24)}`;
        let survey = null;
        const wanted = a.input?.survey;
        if (area && wanted?.date && Number.isInteger(wanted.slotIndex)) survey = await bookSurveyForLead(uow, actor, { leadId: lead.id, date: wanted.date, slotIndex: wanted.slotIndex });
        return { leadNumber: lead.number, leadCode, served: Boolean(area), areaName: area?.name ?? null, survey };
      });
    }),
    bookSurveyVisit: op(async (_r, a, c) => {
      const [leadId, mac] = str(a.leadCode, 120).split(".");
      if (!leadId || mac !== keyHash(`lead:${leadId}:${process.env.SESSION_SECRET ?? ""}`).slice(0, 24)) throw new DomainError(Codes.NOT_FOUND, "Request not found.");
      const actor = guest(c, `lead:${leadId}`);
      return run(c, "bookSurveyVisit", actor, a, (uow) => bookSurveyForLead(uow, actor, { leadId, date: a.date, slotIndex: a.slotIndex }));
    }),
    acceptQuote: op(async (_r, a, c) => {
      const actor = guest(c, `quote:${a.code}`);
      return run(c, "acceptQuote", actor, a, (uow) => acceptQuote(uow, actor, { ...a, ip: clientIp(c), keyHash: keyHash(`accept:${a.code}`) }));
    }),
    declineQuote: op(async (_r, a, c) => {
      const actor = guest(c, `quote:${a.code}`);
      return run(c, "declineQuote", actor, a, async (uow) => {
        const q = await declineQuote(uow, actor, a);
        return { status: q.status };
      });
    }),
    addToCart: op(async (_r, a, c) => {
      const actor = guest(c, "cart");
      const cart = await ensureCart(c, actor);
      await addToCart(c.prisma, cart.id, a.productId, a.quantity);
      return { ...await priceCart(c.prisma, cart.id), cartToken: cart.token };
    }),
    updateCartLineQuantity: op(async (_r, a, c) => {
      const cart = await cartByToken(c.prisma, cartToken(c));
      if (!cart) throw new DomainError(Codes.NOT_FOUND, "Your cart is empty.");
      await updateCartLine(c.prisma, cart.id, a.lineId, a.quantity);
      return priceCart(c.prisma, cart.id);
    }),
    removeCartLine: op(async (_r, a, c) => {
      const cart = await cartByToken(c.prisma, cartToken(c));
      if (!cart) throw new DomainError(Codes.NOT_FOUND, "Your cart is empty.");
      await removeCartLine(c.prisma, cart.id, a.lineId);
      return priceCart(c.prisma, cart.id);
    }),
    setCartFulfilment: op(async (_r, a, c) => {
      const cart = await cartByToken(c.prisma, cartToken(c));
      if (!cart) throw new DomainError(Codes.NOT_FOUND, "Your cart is empty.");
      await setCartFulfilment(c.prisma, cart.id, a.input ?? {});
      return priceCart(c.prisma, cart.id);
    }),
    completeCart: op(async (_r, a, c) => {
      const cart = await cartByToken(c.prisma, cartToken(c));
      const actor = guest(c, `cart:${cart?.id ?? "none"}`);
      return run(c, "completeCart", actor, a, async (uow) => {
        if (!cart) {
          throw new DomainError(Codes.NOT_FOUND, "Your cart is empty.");
        }
        return completeCart(uow, actor, cart.id, keyHash(`cart:${a.idempotencyKey}`));
      });
    }),
    initiatePaymentSession: op(async (_r, a, c) => {
      const code = providerCode(a.provider);
      const s = await c.prisma.paymentSession.findUnique({ where: { publicCode: str(a.code, 40) } });
      if (!s) throw new DomainError(Codes.NOT_FOUND, "Payment link not found.");
      if (sessionEffectiveStatus(s, /* @__PURE__ */ new Date()) !== "pending") throw new DomainError(Codes.INVALID_TRANSITION, s.status === "pending" ? "This payment link has expired. Ask us for a new one." : "This is already paid.", { currentStatus: s.status });
      if (code === "stripe") {
        const intent = await attachCardIntent(c.prisma, s.id, a.email);
        return { provider: "stripe", clientSecret: intent.clientSecret, publishableKey: intent.publishableKey, amount: s.amount, currencyCode: s.currencyCode };
      }
      const methods = (await sessionView(c.prisma, s.publicCode))?.methods ?? [];
      const m = methods.find((x) => x.code === code);
      if (!m) throw new DomainError(Codes.PROVIDER_UNAVAILABLE, "That payment method is not offered.");
      return { provider: code, instructions: m.instructions, amount: s.amount, currencyCode: s.currencyCode, reference: s.publicCode };
    }),
    completePaymentSession: op(async (_r, a, c) => {
      const s = await c.prisma.paymentSession.findUnique({ where: { publicCode: str(a.code, 40) } });
      if (!s) throw new DomainError(Codes.NOT_FOUND, "Payment link not found.");
      if (s.providerRef) await reconcileSession(c.prisma, s.id).catch((e) => e instanceof DomainError && e.code === Codes.PROVIDER_ERROR ? null : Promise.reject(e));
      return sessionView(c.prisma, s.publicCode);
    }),
    submitOfflinePayment: op(async (_r, a, c) => {
      const s = await c.prisma.paymentSession.findUnique({ where: { publicCode: str(a.code, 40) } });
      if (!s) throw new DomainError(Codes.NOT_FOUND, "Payment link not found.");
      const actor = guest(c, `session:${s.publicCode}`);
      return run(c, "submitOfflinePayment", actor, a, (uow) => submitOffline(uow, actor, { sessionId: s.id, code: providerCode(a.provider), reference: a.reference, payerPhone: a.payerPhone }));
    }),
    rescheduleVisitByCode: op(async (_r, a, c) => {
      const actor = guest(c, `visit:${a.code}`);
      return run(c, "rescheduleVisitByCode", actor, a, async (uow) => {
        await rescheduleByCode(uow, actor, a);
        return visitView(uow.tx, a.code);
      });
    }),
    cancelVisitByCode: op(async (_r, a, c) => {
      const actor = guest(c, `visit:${a.code}`);
      return run(c, "cancelVisitByCode", actor, a, async (uow) => {
        const out = await cancelByCode(uow, actor, a);
        return { status: out.status, feeKept: out.feeKept };
      });
    }),
    createTicket: op(async (_r, a, c) => {
      const i = a.input ?? {};
      const signedIn = (() => {
        try {
          return customerId(c);
        } catch {
          return null;
        }
      })();
      let systemId = null;
      if (i.systemCode) {
        const s = await c.prisma.installedSystem.findUnique({ where: { publicCode: str(i.systemCode, 40) } });
        if (!s) throw new DomainError(Codes.NOT_FOUND, "We could not find a system with that code. Check the sticker, or call us.");
        systemId = s.id;
      } else if (i.systemId && signedIn) {
        const s = await c.prisma.installedSystem.findFirst({ where: { id: str(i.systemId, 60), customerId: signedIn } });
        if (!s) throw new DomainError(Codes.NOT_FOUND, "System not found.");
        systemId = s.id;
      }
      if (!systemId && !signedIn) throw new DomainError(Codes.INVALID_INPUT, "Sign in, or enter the code on your system\u2019s sticker.");
      const actor = guest(c, `ticket:${systemId ?? signedIn}`);
      return run(c, "createTicket", actor, a, async (uow) => {
        const t = await openTicket(uow, actor, { systemId, customerId: signedIn, channel: signedIn ? "portal" : "public_form", category: i.category, description: i.description, callbackPhone: i.callbackPhone, severity: i.severity, mediaIds: Array.isArray(i.mediaIds) ? i.mediaIds : [] });
        return { number: t.number, id: signedIn ? t.id : null, status: t.status, responseDueAt: t.responseDueAt };
      });
    }),
    completeSitePrepTask: op(async (_r, a, c) => {
      customerId(c);
      const actor = anyone(c, "me");
      return run(c, "completeSitePrepTask", actor, a, async (uow) => {
        const t = await setPrepTask(uow, actor, { taskId: a.taskId, status: a.done ? "done" : "pending", note: a.note, by: "customer" });
        return { id: t.id, status: t.status };
      });
    }),
    acceptServiceQuote: op(async (_r, a, c) => {
      const me = customerId(c);
      const q = await c.prisma.quote.findUnique({ where: { publicCode: str(a.code, 40) }, select: { customerId: true, kind: true } });
      if (!q || q.customerId !== me || q.kind !== "service") throw new DomainError(Codes.NOT_FOUND, "Quote not found.");
      const actor = anyone(c, "me");
      return run(c, "acceptServiceQuote", actor, a, (uow) => acceptQuote(uow, actor, { ...a, ip: clientIp(c) }));
    }),
    payInstallment: op(async (_r, a, c) => {
      const me = customerId(c);
      const actor = anyone(c, "me");
      return run(c, "payInstallment", actor, a, (uow) => installmentSession(uow, actor, { planId: a.planId, installmentIds: a.installmentIds ?? void 0, payoff: Boolean(a.payoff), customerId: me }));
    }),
    subscribeToPlan: op(async (_r, a, c) => {
      const me = customerId(c);
      const actor = anyone(c, "me");
      return run(c, "subscribeToPlan", actor, a, (uow) => subscribeToPlan(uow, actor, { planId: a.planId, systemId: a.systemId, customerId: me }));
    }),
    registerCustomer: op(async (_r, a, c) => {
      const { idempotencyKey, password: password2, ...rest } = a.input ?? {};
      const actor = guest(c, "register");
      const { keyHash: hashOf } = await Promise.resolve().then(() => (init_idempotency(), idempotency_exports));
      return run(c, "registerCustomer", actor, { idempotencyKey, ...rest, passwordHash: hashOf(`pw:${String(password2 ?? "")}`) }, (uow) => registerCustomer(uow, actor, { ...rest, password: password2 }));
    }),
    updateMyProfile: op(async (_r, a, c) => {
      const me = customerId(c);
      const i = a.input ?? {};
      const { normPhone: normPhone2 } = await Promise.resolve().then(() => (init_util(), util_exports));
      const data = {};
      if (typeof i.name === "string" && i.name.trim()) data.name = str(i.name, 200);
      if (typeof i.phone === "string") data.phone = normPhone2(i.phone);
      if (typeof i.altPhone === "string") data.altPhone = normPhone2(i.altPhone);
      if (typeof i.preferredLanguage === "string") data.preferredLanguage = str(i.preferredLanguage, 10);
      if (["call", "sms", "whatsapp", "email"].includes(i.preferredContact)) data.preferredContact = i.preferredContact;
      if (typeof i.contactConsent === "boolean") Object.assign(data, { contactConsent: i.contactConsent, consentAt: i.contactConsent ? /* @__PURE__ */ new Date() : null });
      const cu = await c.prisma.customer.update({ where: { id: me }, data, select: { name: true, phone: true, altPhone: true, preferredLanguage: true, preferredContact: true, contactConsent: true } });
      if (data.name) await c.prisma.user.update({ where: { id: c.session.itemId }, data: { name: data.name } });
      return cu;
    })
  }
};
async function myOverview(c, id) {
  const settings = await getSettings(c.prisma);
  const now = /* @__PURE__ */ new Date();
  const [customer, visits, plans, installations, quotes, systems, tickets] = await Promise.all([
    c.prisma.customer.findUnique({ where: { id }, select: { name: true, number: true, referralCode: true, storeCreditAmount: true, currencyCode: true } }),
    c.prisma.visit.findMany({ where: { customerId: id, status: { in: ["scheduled", "rescheduled", "en_route"] }, windowStart: { gte: new Date(now.getTime() - 12 * 36e5) } }, orderBy: { windowStart: "asc" }, take: 5, select: { number: true, type: true, status: true, windowStart: true, windowEnd: true, publicCode: true } }),
    c.prisma.paymentPlan.findMany({ where: { customerId: id, status: { in: ["active", "in_arrears", "defaulted", "pending"] } }, include: { installments: { orderBy: { sequence: "asc" } }, order: { select: { number: true, publicCode: true, id: true } } } }),
    c.prisma.installation.findMany({ where: { customerId: id, status: { notIn: ["commissioned", "cancelled"] } }, include: { prepTasks: { where: { status: "pending" }, orderBy: { sortOrder: "asc" } }, order: { select: { id: true, number: true } } } }),
    c.prisma.quote.findMany({ where: { customerId: id, status: { in: ["sent", "viewed"] }, isLatest: true }, select: { number: true, publicCode: true, validUntil: true, status: true, totalAmount: true, currencyCode: true } }),
    c.prisma.installedSystem.count({ where: { customerId: id } }),
    c.prisma.serviceTicket.count({ where: { customerId: id, status: { notIn: ["resolved", "closed", "cancelled", "phone_resolved"] } } })
  ]);
  const due = plans.flatMap((p) => planView(p, settings.instalmentGraceDays, settings.defaultAfterDays, now).installments.filter((i) => ["due", "overdue", "partially_paid"].includes(i.status) || i.status === "scheduled" && i.dueDate && new Date(i.dueDate).getTime() < now.getTime() + 14 * 864e5).map((i) => ({ ...i, planId: p.id, order: p.order ? { number: p.order.number, id: p.order.id } : null })));
  const { quoteEffectiveStatus: quoteEffectiveStatus2 } = await Promise.resolve().then(() => (init_time(), time_exports));
  return {
    customer,
    nextVisits: visits,
    paymentsDue: due,
    toGetReady: installations.map((i) => ({ installationNumber: i.number, orderId: i.order?.id ?? null, orderNumber: i.order?.number ?? null, status: i.status, tasks: i.prepTasks.map((t) => ({ id: t.id, prompt: t.prompt, helpText: t.helpText, isRequired: t.isRequired })) })),
    openQuotes: quotes.filter((q) => quoteEffectiveStatus2(q, now) !== "expired").map((q) => ({ ...q, code: q.publicCode })),
    systemCount: systems,
    openTicketCount: tickets
  };
}

// features/keystone/mutations/staff.ts
init_errors();
init_actor();
init_visits();
init_systems();
init_tickets();
init_payments();
init_orders();
init_scheduling();
init_orders();
init_settings();
init_util();

// features/keystone/services/money-links.ts
init_errors();
init_money();
init_cas();
init_util();
async function startSession2(uow, actor, input) {
  const tx2 = uow.tx;
  let session;
  if (input.orderId) {
    const order = await tx2.order.findUnique({ where: { id: input.orderId } });
    if (!order || order.status === "cancelled") throw new DomainError(Codes.NOT_FOUND, "Order not found.");
    const due = await orderBalance(tx2, order.id);
    if (due <= 0) throw new DomainError(Codes.GUARD_FAILED, "Nothing is owed on this order.");
    const amount = input.amount ? Math.min(int(input.amount, "Amount", { min: 1 }), due) : due;
    const purpose = order.status === "pending_payment" ? order.planId ? "deposit" : "full" : "balance";
    session = await openSession(uow, { code: "bank_transfer", amount, currencyCode: order.currencyCode, purpose, description: `${order.number} ${purpose}`, target: { orderId: order.id, customerId: order.customerId } });
  } else if (input.visitId) {
    const v = await tx2.visit.findUnique({ where: { id: input.visitId } });
    if (!v || v.feeAmount <= 0 || v.feePaid) throw new DomainError(Codes.GUARD_FAILED, "This visit has no unpaid fee.");
    const { getSettings: getSettings2 } = await Promise.resolve().then(() => (init_settings(), settings_exports));
    const settings = await getSettings2(tx2);
    session = await openSession(uow, { code: "bank_transfer", amount: v.feeAmount, currencyCode: settings.currencyCode, purpose: "survey_fee", description: `Survey ${v.number}`, target: { visitId: v.id, customerId: v.customerId } });
  } else if (input.ticketId) {
    const q = await tx2.quote.findFirst({ where: { ticketId: input.ticketId, status: "accepted", kind: "service" }, include: { order: true }, orderBy: { createdAt: "desc" } });
    if (!q?.order) throw new DomainError(Codes.GUARD_FAILED, "The repair quote is not accepted yet.");
    const due = await orderBalance(tx2, q.order.id);
    if (due <= 0) throw new DomainError(Codes.GUARD_FAILED, "The repair is paid.");
    session = await openSession(uow, { code: "bank_transfer", amount: due, currencyCode: q.order.currencyCode, purpose: "service", description: `Repair ${q.order.number}`, target: { orderId: q.order.id, ticketId: input.ticketId, customerId: q.order.customerId } });
  } else throw new DomainError(Codes.INVALID_INPUT, "Pick an order, a visit or a ticket.");
  await tx2.paymentSession.update({ where: { id: session.id }, data: { providerId: null } });
  auditChange(uow, actor, "PaymentSession", session.id, "session.pay_link", { amount: session.amount, purpose: session.purpose }, { toStatus: "pending" });
  return { sessionId: session.id, code: session.publicCode, amount: session.amount, currencyCode: session.currencyCode, purpose: session.purpose, expiresAt: session.expiresAt };
}
async function awaiting(tx2, where) {
  const r = await tx2.payment.aggregate({ where: { status: "submitted", ...where }, _sum: { amount: true } });
  return r._sum.amount ?? 0;
}
async function collectOnSite(uow, actor, input) {
  const tx2 = uow.tx;
  const { requirePermission: requirePermission2 } = await Promise.resolve().then(() => (init_actor(), actor_exports));
  requirePermission2(actor, "canDoFieldWork", "canManageVisits");
  const visit = await tx2.visit.findUnique({ where: { id: String(input.visitId ?? "") }, include: { technicians: { select: { id: true } }, installation: { select: { orderId: true } } } });
  if (!visit) throw new DomainError(Codes.NOT_FOUND, "Visit not found.");
  if (actor.kind === "user" && !actor.permissions.has("canManageVisits") && !visit.technicians.some((t) => t.id === actor.userId)) throw new DomainError(Codes.NOT_AUTHORIZED, "You are not on this visit.");
  const { getSettings: getSettings2 } = await Promise.resolve().then(() => (init_settings(), settings_exports));
  const { localDay: localDay2 } = await Promise.resolve().then(() => (init_time(), time_exports));
  const settings = await getSettings2(tx2);
  const today = localDay2(uow.now, settings.timezone);
  const doneToday = visit.status === "completed" && visit.checkOutAt && localDay2(visit.checkOutAt, settings.timezone) === today;
  if (visit.status !== "on_site" && !doneToday) throw new DomainError(Codes.GUARD_FAILED, "Take a payment while on site, or on the day the visit was completed.", { currentStatus: visit.status });
  const { providerCode: providerCode2, submitOffline: submitOffline2 } = await Promise.resolve().then(() => (init_payments(), payments_exports));
  const code = providerCode2(input.provider);
  if (code === "stripe") throw new DomainError(Codes.INVALID_INPUT, "Pick cash, mobile money or bank transfer.");
  let target = null;
  if (visit.feeAmount > 0 && !visit.feePaid) {
    const owed = visit.feeAmount - await awaiting(tx2, { session: { visitId: visit.id, purpose: { equals: "survey_fee" } } });
    target = { purpose: "survey_fee", owed, currencyCode: settings.currencyCode, description: `Survey ${visit.number}`, visitId: visit.id, customerId: visit.customerId };
  }
  if (!target && visit.ticketId) {
    const q = await tx2.quote.findFirst({ where: { ticketId: visit.ticketId, status: "accepted", kind: "service" }, include: { order: true }, orderBy: { createdAt: "desc" } });
    if (q?.order && q.order.status !== "cancelled") {
      const owed = await orderBalance(tx2, q.order.id) - await awaiting(tx2, { orderId: q.order.id });
      if (owed > 0) target = { purpose: "service", owed, currencyCode: q.order.currencyCode, description: `Repair ${q.order.number}`, orderId: q.order.id, ticketId: visit.ticketId, customerId: q.order.customerId };
    }
  }
  if (!target && visit.installation?.orderId) {
    const order = await tx2.order.findUnique({ where: { id: visit.installation.orderId } });
    if (order && order.status !== "cancelled") {
      const owed = await orderBalance(tx2, order.id) - await awaiting(tx2, { orderId: order.id });
      if (owed > 0) target = { purpose: order.status === "pending_payment" ? order.planId ? "deposit" : "full" : "balance", owed, currencyCode: order.currencyCode, description: `${order.number} on site`, orderId: order.id, customerId: order.customerId };
    }
  }
  if (!target || target.owed <= 0) throw new DomainError(Codes.GUARD_FAILED, "Nothing is owed on this visit, or the payment is already waiting for finance.");
  const amount = input.amount === void 0 || input.amount === null ? target.owed : int(input.amount, "Amount", { min: 1 });
  if (amount > target.owed) throw new DomainError(Codes.INVALID_INPUT, `At most ${target.owed} can be taken; that is what is still owed.`);
  const session = await openSession(uow, { code, amount, currencyCode: target.currencyCode, purpose: target.purpose, description: target.description, target: { orderId: target.orderId, visitId: target.visitId, ticketId: target.ticketId, customerId: target.customerId } });
  const paid = await submitOffline2(uow, actor, { sessionId: session.id, code, reference: String(input.reference ?? ""), payerPhone: input.payerPhone, amount, collectedByStaff: true });
  auditChange(uow, actor, "Visit", visit.id, "visit.payment_collected", { paymentId: paid.paymentId, amount, method: code, purpose: target.purpose });
  return { paymentId: paid.paymentId, status: paid.status, reference: paid.reference, amount, currencyCode: target.currencyCode, purpose: target.purpose, sessionCode: session.publicCode };
}

// features/keystone/mutations/staff.ts
var graphql5 = String.raw;
var staffTypeDefs = graphql5`
  type Query {
    staffVisitSlots(from: String!, days: Int, branchId: ID, technicianId: ID): JSON
    cancellationPreview(orderId: ID!, byCompany: Boolean, kitReturned: Boolean): JSON
    staffCart(cartId: ID!): JSON
    visitChecklist(visitId: ID!, kind: String): JSON
  }
  type Mutation {
    addLead(input: JSON!, idempotencyKey: String!): JSON
    transitionLead(leadId: ID!, to: String!, reason: String, expectedVersion: Int, idempotencyKey: String!): JSON
    assignLead(leadId: ID!, userId: ID!, expectedVersion: Int, idempotencyKey: String!): JSON
    staffSizeSystem(leadId: ID, input: JSON!): JSON
    logContact(input: JSON!, idempotencyKey: String!): JSON

    saveQuoteDraft(input: JSON!, idempotencyKey: String!): JSON
    sendQuote(quoteId: ID!, expectedVersion: Int, idempotencyKey: String!): JSON
    approveQuote(quoteId: ID!, expectedVersion: Int, idempotencyKey: String!): JSON
    reviseQuote(quoteId: ID!, idempotencyKey: String!): JSON
    cancelQuote(quoteId: ID!, reason: String, expectedVersion: Int, idempotencyKey: String!): JSON
    staffAcceptQuote(quoteId: ID!, optionId: ID!, planOfferId: ID, signedName: String!, idempotencyKey: String!): JSON

    scheduleVisit(input: JSON!, idempotencyKey: String!): JSON
    assignVisit(visitId: ID!, technicianIds: [ID!]!, expectedVersion: Int, idempotencyKey: String!): JSON
    cancelVisit(visitId: ID!, reason: String!, expectedVersion: Int, idempotencyKey: String!): JSON
    startVisitTravel(visitId: ID!, expectedVersion: Int, idempotencyKey: String!): JSON
    checkInVisit(visitId: ID!, lat: String, lng: String, expectedVersion: Int, idempotencyKey: String!): JSON
    saveVisitChecklist(visitId: ID!, answers: JSON!, idempotencyKey: String!): JSON
    logPartUsage(visitId: ID!, productId: ID!, quantity: Int!, locationId: ID, chargeable: Boolean, idempotencyKey: String!): JSON
    completeVisit(input: JSON!, idempotencyKey: String!): JSON
    addTechnicianTimeOff(technicianId: ID!, date: String!, reason: String, idempotencyKey: String!): JSON
    removeTechnicianTimeOff(id: ID!, idempotencyKey: String!): JSON

    transitionInstallation(installationId: ID!, action: String!, reason: String, expectedVersion: Int, idempotencyKey: String!): JSON
    setSitePrepTask(taskId: ID!, status: String!, note: String, idempotencyKey: String!): JSON
    commissionSystem(input: JSON!, idempotencyKey: String!): JSON
    submitReading(input: JSON!, idempotencyKey: String!): JSON
    setSystemStatus(systemId: ID!, to: String!, reason: String!, expectedVersion: Int, idempotencyKey: String!): JSON
    voidWarranty(warrantyId: ID!, reason: String!, idempotencyKey: String!): JSON

    staffCreateTicket(input: JSON!, idempotencyKey: String!): JSON
    transitionTicket(input: JSON!, idempotencyKey: String!): JSON
    addTicketNote(ticketId: ID!, body: String!, isCustomerVisible: Boolean, idempotencyKey: String!): JSON

    createPayLink(input: JSON!, idempotencyKey: String!): JSON
    recordOfflinePayment(sessionCode: String!, provider: String!, reference: String!, payerPhone: String, idempotencyKey: String!): JSON
    collectOnSite(visitId: ID!, provider: String!, reference: String!, payerPhone: String, amount: Int, idempotencyKey: String!): JSON
    verifyOfflinePayment(paymentId: ID!, expectedVersion: Int, idempotencyKey: String!): JSON
    rejectOfflinePayment(paymentId: ID!, reason: String!, expectedVersion: Int, idempotencyKey: String!): JSON
    reconcilePaymentSession(sessionId: ID!): JSON
    reconcileRefund(refundId: ID!): JSON
    refundPayment(paymentId: ID!, amount: Int!, reason: String!, payoutReference: String, idempotencyKey: String!): JSON
    applyStoreCredit(orderId: ID!, amount: Int!, idempotencyKey: String!): JSON

    cancelOrder(input: JSON!, idempotencyKey: String!): JSON
    fulfilOrder(input: JSON!, idempotencyKey: String!): JSON
    proposeOrderChange(input: JSON!, idempotencyKey: String!): JSON
    decideOrderChange(changeId: ID!, approve: Boolean!, reason: String, expectedVersion: Int, idempotencyKey: String!): JSON
    returnOrderLines(input: JSON!, idempotencyKey: String!): JSON
    issueInvoice(orderId: ID!, installmentId: ID, dueDays: Int, idempotencyKey: String!): JSON
    voidInvoice(invoiceId: ID!, reason: String!, expectedVersion: Int, idempotencyKey: String!): JSON
    staffStartCart(customerId: ID): JSON
    staffAddToCart(cartId: ID!, productId: ID!, quantity: Int!): JSON
    staffSetCartFulfilment(cartId: ID!, input: JSON!): JSON
    staffCompleteCart(cartId: ID!, idempotencyKey: String!): JSON

    waiveInstallment(installmentId: ID!, reason: String!, expectedVersion: Int, idempotencyKey: String!): JSON
    reschedulePlan(planId: ID!, shiftDays: Int, shiftMonths: Int, reason: String!, expectedVersion: Int, idempotencyKey: String!): JSON
    staffInstallmentLink(planId: ID!, installmentIds: [ID!], payoff: Boolean, idempotencyKey: String!): JSON

    staffSubscribeToPlan(planId: ID!, systemId: ID!, idempotencyKey: String!): JSON
    renewSubscription(subscriptionId: ID!, idempotencyKey: String!): JSON
    cancelSubscription(subscriptionId: ID!, reason: String!, visitListPriceAmount: Int, payoutReference: String, expectedVersion: Int, idempotencyKey: String!): JSON

    savePurchaseOrder(input: JSON!, idempotencyKey: String!): JSON
    transitionPurchaseOrder(purchaseOrderId: ID!, action: String!, reason: String, expectedVersion: Int, idempotencyKey: String!): JSON
    receivePurchaseOrder(purchaseOrderId: ID!, lines: JSON!, locationId: ID, expectedVersion: Int, idempotencyKey: String!): JSON
    adjustStock(productId: ID!, locationId: ID!, delta: Int, countedQuantity: Int, reason: String!, idempotencyKey: String!): JSON
    transferStock(productId: ID!, fromLocationId: ID!, toLocationId: ID!, quantity: Int!, reason: String, idempotencyKey: String!): JSON
    moveSerial(serialNumber: String!, locationId: ID, status: String, reason: String, idempotencyKey: String!): JSON

    openIncentiveApplication(programId: ID!, customerId: ID!, orderId: ID, amount: Int, notes: String, idempotencyKey: String!): JSON
    transitionIncentiveApplication(applicationId: ID!, action: String!, reference: String, reason: String, rejectionHandling: String, expectedVersion: Int, idempotencyKey: String!): JSON
    approveCommission(commissionId: ID!, action: String, reason: String, expectedVersion: Int, idempotencyKey: String!): JSON
    grantReferralReward(referralId: ID!, action: String, rewardKind: String, reason: String, expectedVersion: Int, idempotencyKey: String!): JSON
  }
`;
var cmd = (name, fn) => op(async (_r, a, c) => {
  const actor = staff(c);
  return run(c, name, actor, a, (uow) => fn(uow, actor, a));
});
var staffResolvers = {
  Query: {
    staffVisitSlots: op(async (_r, a, c) => {
      requirePermission(staff(c), "canManageVisits");
      return openSlots(c.prisma, { from: a.from, days: a.days ?? 7, branchId: a.branchId, technicianId: a.technicianId });
    }),
    cancellationPreview: op(async (_r, a, c) => {
      requirePermission(staff(c), "canManageOrders");
      const order = await c.prisma.order.findUnique({ where: { id: a.orderId }, include: { lines: true } });
      if (!order) throw new DomainError(Codes.NOT_FOUND, "Order not found.");
      return cancellationRefund(order, await getSettings(c.prisma), /* @__PURE__ */ new Date(), { byCompany: Boolean(a.byCompany), kitReturned: Boolean(a.kitReturned) });
    }),
    // The checklist the server enforces for this visit (P26), and the commissioning one an install visit can also complete.
    visitChecklist: op(async (_r, a, c) => {
      const actor = staff(c);
      requirePermission(actor, "canDoFieldWork", "canManageVisits");
      if (actor.kind !== "user") throw new DomainError(Codes.NOT_AUTHORIZED, "Sign in.");
      const visit = await c.prisma.visit.findFirst({ where: { id: a.visitId, ...actor.permissions.has("canManageVisits") ? {} : { technicians: { some: { id: actor.userId } } } }, select: { type: true, siteId: true, installationId: true } });
      if (!visit) throw new DomainError(Codes.NOT_FOUND, "Visit not found.");
      const t = await checklistFor(c.prisma, a.kind === "commissioning" ? { type: "commissioning", siteId: visit.siteId, installationId: null } : visit);
      return t ? { id: t.id, name: t.name, kind: t.kind, items: t.items.map((i) => ({ id: i.id, prompt: i.prompt, helpText: i.helpText, inputType: i.inputType, choices: i.choices, unit: i.unit, isRequired: i.isRequired })) } : null;
    }),
    staffCart: op(async (_r, a, c) => {
      requirePermission(staff(c), "canManageOrders");
      return priceCart(c.prisma, a.cartId);
    })
  },
  Mutation: {
    addLead: cmd("addLead", async (uow, actor, a) => {
      requirePermission(actor, "canManageLeads");
      const source = str(a.input?.source, 20) || "phone";
      const input = parseLeadInput(a.input, source);
      const { lead } = await createLeadCore(uow, actor, input);
      return { id: lead.id, number: lead.number };
    }),
    transitionLead: cmd("transitionLead", (uow, actor, a) => transitionLead(uow, actor, a)),
    assignLead: cmd("assignLead", (uow, actor, a) => assignLead(uow, actor, a)),
    staffSizeSystem: op(async (_r, a, c) => {
      const actor = staff(c);
      requirePermission(actor, "canManageLeads", "canManageQuotes");
      const result = await sizeSystem(c.prisma, a.input);
      const lead = a.leadId ? await c.prisma.lead.findUnique({ where: { id: a.leadId } }) : null;
      await c.prisma.sizingAssessment.update({ where: { id: result.assessmentId }, data: { source: "staff", leadId: lead?.id ?? null, siteId: lead?.siteId ?? null } });
      return result;
    }),
    logContact: cmd("logContact", (uow, actor, a) => logContact(uow, actor, a.input ?? {})),
    saveQuoteDraft: cmd("saveQuoteDraft", (uow, actor, a) => saveQuoteDraft(uow, actor, a.input ?? {})),
    sendQuote: cmd("sendQuote", (uow, actor, a) => sendQuote(uow, actor, a)),
    approveQuote: cmd("approveQuote", (uow, actor, a) => approveQuote(uow, actor, a)),
    reviseQuote: cmd("reviseQuote", (uow, actor, a) => reviseQuote(uow, actor, a)),
    cancelQuote: cmd("cancelQuote", (uow, actor, a) => cancelQuote(uow, actor, a)),
    staffAcceptQuote: cmd("staffAcceptQuote", async (uow, actor, a) => {
      requirePermission(actor, "canManageQuotes", "canManageTickets");
      const q = await uow.tx.quote.findUnique({ where: { id: a.quoteId }, select: { publicCode: true } });
      if (!q?.publicCode) throw new DomainError(Codes.NOT_FOUND, "Quote not found.");
      return acceptQuote(uow, actor, { code: q.publicCode, optionId: a.optionId, planOfferId: a.planOfferId, signedName: a.signedName, ip: "staff" });
    }),
    scheduleVisit: cmd("scheduleVisit", (uow, actor, a) => scheduleVisit(uow, actor, a.input ?? {})),
    assignVisit: cmd("assignVisit", (uow, actor, a) => assignVisit(uow, actor, a)),
    cancelVisit: cmd("cancelVisit", (uow, actor, a) => staffCancelVisit(uow, actor, a)),
    startVisitTravel: cmd("startVisitTravel", (uow, actor, a) => startTravel(uow, actor, a)),
    checkInVisit: cmd("checkInVisit", (uow, actor, a) => checkInVisit(uow, actor, a)),
    saveVisitChecklist: cmd("saveVisitChecklist", (uow, actor, a) => saveChecklist(uow, actor, { visitId: a.visitId, answers: Array.isArray(a.answers) ? a.answers : [] })),
    logPartUsage: cmd("logPartUsage", (uow, actor, a) => logPartUsage(uow, actor, a)),
    completeVisit: cmd("completeVisit", (uow, actor, a) => completeVisit(uow, actor, a.input ?? {})),
    addTechnicianTimeOff: cmd("addTechnicianTimeOff", (uow, actor, a) => addTimeOff(uow, actor, a)),
    removeTechnicianTimeOff: cmd("removeTechnicianTimeOff", (uow, actor, a) => removeTimeOff(uow, actor, a)),
    transitionInstallation: cmd("transitionInstallation", (uow, actor, a) => transitionInstallation(uow, actor, a)),
    setSitePrepTask: cmd("setSitePrepTask", (uow, actor, a) => setPrepTask(uow, actor, { ...a, by: "staff" })),
    commissionSystem: cmd("commissionSystem", (uow, actor, a) => commissionSystem(uow, actor, a.input ?? {})),
    submitReading: cmd("submitReading", async (uow, actor, a) => {
      requirePermission(actor, "canManageSystems", "canDoFieldWork", "canManageTickets");
      return recordReading(uow, actor, a.input ?? {});
    }),
    setSystemStatus: cmd("setSystemStatus", (uow, actor, a) => setSystemStatus(uow, actor, a)),
    voidWarranty: cmd("voidWarranty", (uow, actor, a) => voidWarranty(uow, actor, a)),
    staffCreateTicket: cmd("staffCreateTicket", async (uow, actor, a) => {
      requirePermission(actor, "canManageTickets");
      const i = a.input ?? {};
      return openTicket(uow, actor, { systemId: i.systemId ?? null, customerId: i.customerId ?? null, channel: "phone", category: i.category, description: i.description, callbackPhone: i.callbackPhone, severity: i.severity });
    }),
    transitionTicket: cmd("transitionTicket", (uow, actor, a) => transitionTicket(uow, actor, a.input ?? {})),
    addTicketNote: cmd("addTicketNote", (uow, actor, a) => addTicketNote(uow, actor, a)),
    createPayLink: cmd("createPayLink", async (uow, actor, a) => {
      requirePermission(actor, "canManagePayments", "canManageOrders", "canManageVisits", "canManageTickets");
      return startSession2(uow, actor, a.input ?? {});
    }),
    collectOnSite: cmd("collectOnSite", (uow, actor, a) => collectOnSite(uow, actor, a)),
    recordOfflinePayment: cmd("recordOfflinePayment", async (uow, actor, a) => {
      requirePermission(actor, "canManagePayments", "canDoFieldWork");
      const s = await sessionByCode(uow.tx, a.sessionCode);
      const code = providerCode(a.provider);
      if (actor.permissions?.has?.("canManagePayments")) return recordAndVerify(uow, actor, { sessionId: s.id, code, reference: a.reference, payerPhone: a.payerPhone });
      return submitOffline(uow, actor, { sessionId: s.id, code, reference: a.reference, payerPhone: a.payerPhone, collectedByStaff: true });
    }),
    verifyOfflinePayment: cmd("verifyOfflinePayment", async (uow, actor, a) => {
      requirePermission(actor, "canManagePayments");
      return verifyOffline(uow, actor, a.paymentId, a.expectedVersion);
    }),
    rejectOfflinePayment: cmd("rejectOfflinePayment", async (uow, actor, a) => {
      requirePermission(actor, "canManagePayments");
      return rejectOffline(uow, actor, a.paymentId, a.reason, a.expectedVersion);
    }),
    reconcilePaymentSession: op(async (_r, a, c) => {
      requirePermission(staff(c), "canManagePayments");
      return reconcileSession(c.prisma, a.sessionId);
    }),
    reconcileRefund: op(async (_r, a, c) => {
      requirePermission(staff(c), "canIssueRefunds", "canManagePayments");
      return reconcileRefund(c.prisma, a.refundId);
    }),
    refundPayment: cmd("refundPayment", async (uow, actor, a) => {
      requirePermission(actor, "canIssueRefunds");
      if (!str(a.reason, 500)) throw new DomainError(Codes.INVALID_INPUT, "Give a reason.");
      return refund(uow, actor, a);
    }),
    applyStoreCredit: cmd("applyStoreCredit", (uow, actor, a) => applyStoreCredit(uow, actor, a)),
    cancelOrder: cmd("cancelOrder", (uow, actor, a) => cancelOrder(uow, actor, { ...a.input ?? {}, idempotencyKey: a.idempotencyKey })),
    fulfilOrder: cmd("fulfilOrder", (uow, actor, a) => fulfilOrder(uow, actor, a.input ?? {})),
    proposeOrderChange: cmd("proposeOrderChange", (uow, actor, a) => proposeOrderChange(uow, actor, a.input ?? {})),
    decideOrderChange: cmd("decideOrderChange", (uow, actor, a) => decideOrderChange(uow, actor, a)),
    returnOrderLines: cmd("returnOrderLines", (uow, actor, a) => returnOrderLines(uow, actor, { ...a.input ?? {}, idempotencyKey: a.idempotencyKey })),
    issueInvoice: cmd("issueInvoice", (uow, actor, a) => issueInvoice(uow, actor, a)),
    voidInvoice: cmd("voidInvoice", (uow, actor, a) => voidInvoice(uow, actor, a)),
    staffStartCart: op(async (_r, a, c) => {
      const actor = staff(c);
      requirePermission(actor, "canManageOrders");
      const { cartId } = await newCart(c.prisma, actor);
      if (a.customerId) {
        const cu = await c.prisma.customer.findUnique({ where: { id: a.customerId } });
        if (!cu) throw new DomainError(Codes.NOT_FOUND, "Customer not found.");
        await c.prisma.cart.update({ where: { id: cartId }, data: { customerId: cu.id, name: cu.name, phone: cu.phone, email: cu.email } });
      }
      return priceCart(c.prisma, cartId);
    }),
    staffAddToCart: op(async (_r, a, c) => {
      requirePermission(staff(c), "canManageOrders");
      await addToCart(c.prisma, a.cartId, a.productId, a.quantity).catch(async (e) => {
        if (e instanceof DomainError && e.code === Codes.GUARD_FAILED) {
          const p = await c.prisma.product.findUnique({ where: { id: a.productId } });
          if (!p) throw e;
          await c.prisma.cartLine.create({ data: { cartId: a.cartId, productId: p.id, quantity: a.quantity, unitAmount: p.priceAmount } });
          return;
        }
        throw e;
      });
      return priceCart(c.prisma, a.cartId);
    }),
    staffSetCartFulfilment: op(async (_r, a, c) => {
      requirePermission(staff(c), "canManageOrders");
      await setCartFulfilment(c.prisma, a.cartId, a.input ?? {});
      return priceCart(c.prisma, a.cartId);
    }),
    staffCompleteCart: cmd("staffCompleteCart", async (uow, actor, a) => {
      requirePermission(actor, "canManageOrders");
      const cart = await uow.tx.cart.findUnique({ where: { id: a.cartId } });
      if (!cart) throw new DomainError(Codes.NOT_FOUND, "Cart not found.");
      const asCustomer = cart.customerId ? { ...actor, customerId: cart.customerId } : actor;
      const out = await completeCart(uow, asCustomer, a.cartId);
      await uow.tx.order.update({ where: { id: out.orderId }, data: { channel: "staff", salesAgentId: actor.userId } });
      return out;
    }),
    waiveInstallment: cmd("waiveInstallment", (uow, actor, a) => waiveInstallment(uow, actor, a)),
    reschedulePlan: cmd("reschedulePlan", (uow, actor, a) => reschedulePlan(uow, actor, a)),
    staffInstallmentLink: cmd("staffInstallmentLink", async (uow, actor, a) => {
      requirePermission(actor, "canManagePlans", "canManagePayments");
      return installmentSession(uow, actor, { planId: a.planId, installmentIds: a.installmentIds ?? void 0, payoff: Boolean(a.payoff) });
    }),
    staffSubscribeToPlan: cmd("staffSubscribeToPlan", async (uow, actor, a) => {
      requirePermission(actor, "canManagePlans", "canManageSystems");
      return subscribeToPlan(uow, actor, a);
    }),
    renewSubscription: cmd("renewSubscription", (uow, actor, a) => renewSubscription(uow, actor, a)),
    cancelSubscription: cmd("cancelSubscription", (uow, actor, a) => cancelSubscription(uow, actor, a)),
    savePurchaseOrder: cmd("savePurchaseOrder", (uow, actor, a) => savePurchaseOrder(uow, actor, a.input ?? {})),
    transitionPurchaseOrder: cmd("transitionPurchaseOrder", (uow, actor, a) => transitionPurchaseOrder(uow, actor, a)),
    receivePurchaseOrder: cmd("receivePurchaseOrder", (uow, actor, a) => receivePurchaseOrder(uow, actor, { ...a, lines: Array.isArray(a.lines) ? a.lines : [] })),
    adjustStock: cmd("adjustStock", (uow, actor, a) => adjustStock(uow, actor, a)),
    transferStock: cmd("transferStock", (uow, actor, a) => transferStock(uow, actor, a)),
    moveSerial: cmd("moveSerial", (uow, actor, a) => moveSerial(uow, actor, a)),
    openIncentiveApplication: cmd("openIncentiveApplication", (uow, actor, a) => openIncentiveApplication(uow, actor, a)),
    transitionIncentiveApplication: cmd("transitionIncentiveApplication", (uow, actor, a) => transitionIncentiveApplication(uow, actor, a)),
    approveCommission: cmd("approveCommission", (uow, actor, a) => approveCommission(uow, actor, a)),
    grantReferralReward: cmd("grantReferralReward", (uow, actor, a) => grantReferralReward(uow, actor, a))
  }
};

// features/keystone/mutations/onboarding.ts
init_actor();

// features/keystone/services/onboarding.ts
var import_bcryptjs2 = __toESM(require("bcryptjs"));
init_errors();
init_cas();
init_actor();
init_sequence();

// features/platform/onboarding/lib/presets.ts
var PARTS = (k, stock = 1) => [
  { sku: "STV-1", name: "Single-burner biogas stove", price: 45 * k, category: "stoves", warranty: 12, stock: 40 * stock },
  { sku: "STV-2", name: "Double-burner biogas stove", price: 85 * k, category: "stoves", warranty: 12, stock: 30 * stock },
  { sku: "FLT-H2S", name: "H\u2082S filter housing", price: 38 * k, category: "filters", warranty: 12, stock: 25 * stock },
  { sku: "FLT-MED", name: "H\u2082S filter refill media (1 kg)", price: 12 * k, category: "filters", warranty: 0, stock: 120 * stock },
  { sku: "PMP-BST", name: "Gas booster pump", price: 165 * k, category: "appliances", warranty: 12, stock: 10 * stock },
  { sku: "GAU-PRS", name: "Gas pressure gauge", price: 18 * k, category: "gas-line", warranty: 12, stock: 40 * stock },
  { sku: "PIPE-M", name: "Gas pipe (per metre)", price: 2 * k, category: "gas-line", warranty: 12, stock: 600 * stock },
  { sku: "TRAP-W", name: "Water trap", price: 14 * k, category: "gas-line", warranty: 12, stock: 35 * stock },
  { sku: "LMP-1", name: "Biogas lamp", price: 32 * k, category: "appliances", warranty: 12, stock: 20 * stock },
  { sku: "HTR-W", name: "Biogas water heater", price: 240 * k, category: "appliances", warranty: 24, stock: 8 * stock },
  { sku: "INL-F", name: "Feed inlet funnel", price: 28 * k, category: "spares", warranty: 12, stock: 20 * stock },
  { sku: "VLV-SL", name: "Slurry outlet valve", price: 22 * k, category: "spares", warranty: 12, stock: 25 * stock },
  { sku: "VLV-GAS", name: "Gas ball valve", price: 9 * k, category: "gas-line", warranty: 12, stock: 60 * stock },
  { sku: "KIT-RPR", name: "Bag repair kit", price: 26 * k, category: "spares", warranty: 0, stock: 30 * stock },
  { sku: "HOSE-ST", name: "Stove connector hose (1.5 m)", price: 7 * k, category: "gas-line", warranty: 12, stock: 80 * stock },
  { sku: "TEE-20", name: "Pipe tee and elbow set", price: 6 * k, category: "gas-line", warranty: 12, stock: 90 * stock },
  { sku: "BRN-RNG", name: "Replacement burner ring", price: 11 * k, category: "spares", warranty: 6, stock: 50 * stock },
  { sku: "MTR-GAS", name: "Biogas flow meter", price: 75 * k, category: "appliances", warranty: 12, stock: 12 * stock },
  { sku: "SLR-BAG", name: "Slurry collection bag", price: 34 * k, category: "spares", warranty: 6, stock: 15 * stock },
  { sku: "TAPE-PT", name: "Gas-rated thread tape", price: 3 * k, category: "spares", warranty: 0, stock: 150 * stock }
];
var kits = (k, install) => [
  { sku: "HB-2", name: "HomeBag 2", m3: 2, tech: "prefab_bag", price: 1290 * k, install, gas: 0.6, hours: 2, people: 4, feedMin: 10, feedMax: 20, cattle: 1, reactorWarranty: 60, surveyKind: "survey_farm", requiresSurvey: false, sellOnline: true },
  { sku: "HB-4", name: "HomeBag 4", m3: 4, tech: "prefab_bag", price: 1890 * k, install, gas: 1.2, hours: 4, people: 6, feedMin: 20, feedMax: 40, cattle: 2, reactorWarranty: 60, surveyKind: "survey_farm", requiresSurvey: true, sellOnline: false },
  { sku: "FT-8", name: "FarmTube 8", m3: 8, tech: "prefab_tube", price: 3490 * k, install: Math.round(install * 1.6), gas: 2.4, hours: 7, people: 10, feedMin: 40, feedMax: 80, cattle: 4, reactorWarranty: 84, surveyKind: "survey_farm", requiresSurvey: true, sellOnline: false },
  { sku: "FT-15", name: "FarmTube 15", m3: 15, tech: "prefab_tube", price: 5990 * k, install: Math.round(install * 2.4), gas: 4.5, hours: 12, people: 18, feedMin: 75, feedMax: 150, cattle: 8, reactorWarranty: 84, surveyKind: "survey_farm", requiresSurvey: true, sellOnline: false },
  { sku: "FD-40", name: "FixedDome 40", m3: 40, tech: "fixed_dome", price: 14900 * k, install: Math.round(install * 6), gas: 12, hours: 30, people: 45, feedMin: 200, feedMax: 400, cattle: 20, reactorWarranty: 120, surveyKind: "survey_farm", requiresSurvey: true, sellOnline: false }
];
var inst = (k, install) => ({ sku: "KC-20", name: "KitchenCycle 20 (institutional)", m3: 20, tech: "container", price: 18900 * k, install: Math.round(install * 5), gas: 6, hours: 16, people: 300, feedMin: 100, feedMax: 200, cattle: 0, reactorWarranty: 120, surveyKind: "survey_kitchen", requiresSurvey: true, sellOnline: false });
var SERVICE = (k) => [
  { slug: "care", name: "Care", price: 89 * k, visits: 1, discount: "10", priority: false, items: ["One maintenance visit a year", "10% off parts", "Gas-line leak check"] },
  { slug: "care-plus", name: "Care Plus", price: 169 * k, visits: 2, discount: "15", priority: true, items: ["Two maintenance visits a year", "Priority response", "15% off parts", "Free H\u2082S filter media"] }
];
var PLANS = [
  { label: "Pay in full", depositPercent: "100", count: 0, feePercent: "0" },
  { label: "20% deposit + 8 monthly", depositPercent: "20", count: 8, feePercent: "4" },
  { label: "10% deposit + 24 monthly", depositPercent: "10", count: 24, feePercent: "22" }
];
var PRESETS = {
  US: {
    country: "US",
    company: { name: "Juniper Biogas", legalName: "Juniper Biogas LLC", currencyCode: "USD", timezone: "America/Chicago", units: "imperial", phone: "+1 (512) 555-0142", whatsappNumber: "+15125550142", email: "hello@juniperbiogas.com", address: "2180 Farm to Market Rd 1626, Buda, TX 78610", taxRatePercent: "8.25", taxLabel: "Sales tax", taxInclusive: false, surveyFeeAmount: 0, referralRewardAmount: 1e4, heroText: "Cook on gas from your own farm and kitchen waste. Home kits from $1,290, or from $59 a month.", about: "Juniper Biogas sells, installs and services small biodigesters for homesteads, farms and institutional kitchens across Central Texas. Every system is surveyed, installed and commissioned by our own crews, and we come back to check it keeps working." },
    branches: [
      { code: "BUD", name: "Buda (Hays County)", address: "2180 FM 1626, Buda, TX 78610", phone: "+1 (512) 555-0142", lat: "30.0852", lng: "-97.8403", areas: [{ name: "Hays & Travis", region: "Texas", postcodes: ["786", "787"], deliveryFeeAmount: 4900, installSurchargeAmount: 0 }] },
      { code: "WAC", name: "Waco (McLennan County)", address: "901 Franklin Ave, Waco, TX 76701", phone: "+1 (254) 555-0177", lat: "31.5530", lng: "-97.1386", areas: [{ name: "McLennan & Bell", region: "Texas", postcodes: ["765", "766", "767"], deliveryFeeAmount: 5900, installSurchargeAmount: 15e3 }] }
    ],
    kits: kits(100, 39e3),
    institutional: inst(100, 39e3),
    parts: PARTS(100),
    planFromMonthly: PLANS,
    servicePlans: SERVICE(100),
    incentives: [{ name: "USDA REAP grant", kind: "grant", amountType: "percent", amountValue: "25", capAmount: 5e7, treatment: "paid_to_customer_later", infoUrl: "https://www.rd.usda.gov/programs-services/energy-programs/rural-energy-america-program-renewable-energy-systems-energy-efficiency-improvement-guaranteed-loans", requiredDocuments: ["Signed quote", "Proof of agricultural producer status"] }],
    paymentInstructions: { mobile_money: "Zelle or Venmo to hello@juniperbiogas.com, with your order number as the note.", bank_transfer: "ACH or wire to Juniper Biogas LLC, First Hays Community Bank, routing 114 000 093, account 3301 2284 61. Put your order number in the memo.", cash: "Pay our crew in person; you get a printed receipt." },
    people: { first: ["Maria", "James", "Linda", "Robert", "Ana", "David", "Grace", "Luis", "Karen", "Tom", "Rosa", "Ben", "Hannah", "Carlos", "Ellen", "Marcus"], last: ["Alvarez", "Whitfield", "Nguyen", "Kowalski", "Hernandez", "Brooks", "Delgado", "Fischer", "Okafor", "Reyes", "Lindqvist", "Carter"], towns: ["Buda", "Kyle", "Dripping Springs", "Wimberley", "Lockhart", "Waco", "McGregor", "Temple"], region: "Texas", phonePrefix: "+1512555", emailDomain: "example.net", postcodes: ["78610", "78640", "78620", "78676", "78644", "76701", "76657", "76501"] },
    commissionPercent: "3"
  },
  // Kenya: shillings → cents. The Gikomba-style home kit is about KSh 85,000.
  KE: {
    country: "KE",
    company: { name: "Mlima Biogas", legalName: "Mlima Biogas Solutions Ltd", currencyCode: "KES", timezone: "Africa/Nairobi", units: "metric", phone: "+254 711 555 210", whatsappNumber: "+254711555210", email: "karibu@mlimabiogas.co.ke", address: "Kiambu Road, Ruaka, Kiambu County", taxRatePercent: "16", taxLabel: "VAT", taxInclusive: true, surveyFeeAmount: 1e5, referralRewardAmount: 25e4, heroText: "Cook with gas from your cows. Home kits from KSh 85,000, or a deposit and small monthly payments.", about: "Mlima Biogas installs and services prefab biodigesters for dairy farmers and schools in Central Kenya and the Rift Valley." },
    branches: [
      { code: "RUA", name: "Ruaka (Kiambu)", address: "Kiambu Road, Ruaka", phone: "+254 711 555 210", lat: "-1.2049", lng: "36.7736", areas: [{ name: "Kiambu", region: "Kiambu", postcodes: ["00"], deliveryFeeAmount: 15e4, installSurchargeAmount: 0 }] },
      { code: "NKR", name: "Nakuru", address: "Kenyatta Avenue, Nakuru", phone: "+254 722 555 318", lat: "-0.3031", lng: "36.0800", areas: [{ name: "Nakuru", region: "Nakuru", postcodes: ["20"], deliveryFeeAmount: 25e4, installSurchargeAmount: 5e5 }] }
    ],
    kits: kits(6600, 12e5),
    institutional: inst(6600, 12e5),
    parts: PARTS(13e3),
    planFromMonthly: PLANS,
    servicePlans: SERVICE(6e3),
    incentives: [{ name: "Carbon-finance discount", kind: "carbon_discount", amountType: "fixed", amountValue: "1500000", treatment: "off_price_now", infoUrl: "", requiredDocuments: [] }],
    paymentInstructions: { mobile_money: "M-Pesa Paybill 522 533, account = your order number. Enter the M-Pesa confirmation code below.", bank_transfer: "KCB Ruaka, Mlima Biogas Solutions Ltd, account 1234 5678 90.", cash: "Pay our technician; you get a receipt on the spot." },
    people: { first: ["Wanjiru", "Kamau", "Achieng", "Otieno", "Njeri", "Mwangi", "Chebet", "Kiprop", "Atieno", "Mutua", "Wambui", "Njoroge"], last: ["Kariuki", "Odhiambo", "Wekesa", "Kiptoo", "Muthoni", "Gitau", "Ruto", "Omondi"], towns: ["Ruaka", "Limuru", "Githunguri", "Nakuru", "Molo", "Njoro"], region: "Kiambu", phonePrefix: "+254711", emailDomain: "example.co.ke", postcodes: ["00217", "00216", "00216", "20100", "20106", "20107"] },
    commissionPercent: "2.5"
  },
  // India: rupees → paise. A 2 m³ deenbandhu-sized kit is about ₹38,000 before subsidy.
  IN: {
    country: "IN",
    company: { name: "Gaurav Gas Grameen", legalName: "Gaurav Gas Grameen Pvt Ltd", currencyCode: "INR", timezone: "Asia/Kolkata", units: "metric", phone: "+91 98450 55210", whatsappNumber: "+919845055210", email: "namaste@gauravgas.in", address: "Hosur Road, Anekal, Bengaluru Rural 562106", taxRatePercent: "12", taxLabel: "GST", taxInclusive: true, surveyFeeAmount: 5e4, referralRewardAmount: 1e5, heroText: "Biogas for your home and dairy, with the central subsidy taken off the price.", about: "Gaurav Gas Grameen supplies, installs and maintains family and dairy biogas plants in Karnataka and Tamil Nadu." },
    branches: [
      { code: "ANK", name: "Anekal", address: "Hosur Road, Anekal", phone: "+91 98450 55210", lat: "12.7111", lng: "77.6956", areas: [{ name: "Bengaluru Rural", region: "Karnataka", postcodes: ["562", "560"], deliveryFeeAmount: 5e4, installSurchargeAmount: 0 }] },
      { code: "KRG", name: "Krishnagiri", address: "Bengaluru Road, Krishnagiri", phone: "+91 94430 55120", lat: "12.5186", lng: "78.2137", areas: [{ name: "Krishnagiri", region: "Tamil Nadu", postcodes: ["635"], deliveryFeeAmount: 8e4, installSurchargeAmount: 15e4 }] }
    ],
    kits: kits(2950, 6e5),
    institutional: inst(2950, 6e5),
    parts: PARTS(6e3),
    planFromMonthly: PLANS,
    servicePlans: SERVICE(2500),
    incentives: [{ name: "Central biogas subsidy (by plant size)", kind: "subsidy", amountType: "by_capacity", amountValue: "0", capacityTable: [{ maxM3: 2, amount: 96e4 }, { maxM3: 4, amount: 144e4 }, { maxM3: 10, amount: 224e4 }, { maxM3: 25, amount: 35e5 }], capAmount: null, treatment: "off_price_now", infoUrl: "https://biogas.mnre.gov.in/", requiredDocuments: ["Aadhaar card", "Land record or ownership proof", "Photo of the plant site"] }],
    paymentInstructions: { mobile_money: "UPI to gauravgas@okaxis. Enter the 12-digit UPI reference below.", bank_transfer: "NEFT to Gaurav Gas Grameen Pvt Ltd, Canara Bank Anekal, A/c 0412 2010 0055 31, IFSC CNRB0000412.", cash: "Pay our field engineer; you get a receipt." },
    people: { first: ["Lakshmi", "Ravi", "Priya", "Suresh", "Anitha", "Manjunath", "Kavya", "Gowda", "Deepa", "Murugan", "Shanthi", "Venkatesh"], last: ["Reddy", "Naik", "Hegde", "Rao", "Kumar", "Shetty", "Iyer", "Pillai"], towns: ["Anekal", "Attibele", "Hosur", "Krishnagiri", "Denkanikottai", "Jigani"], region: "Karnataka", phonePrefix: "+9198450", emailDomain: "example.in", postcodes: ["562106", "562107", "635109", "635001", "635107", "560105"] },
    commissionPercent: "2"
  },
  // Pakistan: rupees → paisa. A 2 m³ home kit is about Rs 120,000.
  PK: {
    country: "PK",
    company: { name: "Sabz Urja", legalName: "Sabz Urja (Pvt) Ltd", currencyCode: "PKR", timezone: "Asia/Karachi", units: "metric", phone: "+92 300 555 4120", whatsappNumber: "+923005554120", email: "salaam@sabzurja.pk", address: "Jhang Road, Faisalabad", taxRatePercent: "17", taxLabel: "Sales tax", taxInclusive: true, surveyFeeAmount: 2e5, referralRewardAmount: 5e5, heroText: "Cook with gas from your buffaloes. Home kits from Rs 120,000, in instalments.", about: "Sabz Urja installs and services biogas plants for dairy farms and madrassa kitchens in Punjab." },
    branches: [
      { code: "FSD", name: "Faisalabad", address: "Jhang Road, Faisalabad", phone: "+92 300 555 4120", lat: "31.4180", lng: "73.0790", areas: [{ name: "Faisalabad", region: "Punjab", postcodes: ["38"], deliveryFeeAmount: 3e5, installSurchargeAmount: 0 }] },
      { code: "SHW", name: "Sahiwal", address: "GT Road, Sahiwal", phone: "+92 321 555 7781", lat: "30.6682", lng: "73.1114", areas: [{ name: "Sahiwal & Okara", region: "Punjab", postcodes: ["57", "56"], deliveryFeeAmount: 45e4, installSurchargeAmount: 1e6 }] }
    ],
    kits: kits(9300, 25e5),
    institutional: inst(9300, 25e5),
    parts: PARTS(2e4),
    planFromMonthly: PLANS,
    servicePlans: SERVICE(9e3),
    incentives: [],
    paymentInstructions: { mobile_money: "JazzCash or Easypaisa to 0300 555 4120 (Sabz Urja). Enter the transaction ID below.", bank_transfer: "Meezan Bank Jhang Road, Sabz Urja (Pvt) Ltd, IBAN PK36 MEZN 0001 2345 6789 0123.", cash: "Pay our technician; you get a receipt." },
    people: { first: ["Ayesha", "Imran", "Fatima", "Bilal", "Nadia", "Usman", "Sana", "Tariq", "Rabia", "Hamza", "Zainab", "Asif"], last: ["Khan", "Malik", "Butt", "Chaudhry", "Awan", "Bhatti", "Qureshi", "Rana"], towns: ["Faisalabad", "Jaranwala", "Samundri", "Sahiwal", "Okara", "Chichawatni"], region: "Punjab", phonePrefix: "+92300", emailDomain: "example.pk", postcodes: ["38000", "37250", "37300", "57000", "56300", "57200"] },
    commissionPercent: "2"
  }
};

// features/platform/onboarding/lib/content.ts
var CHECKLISTS = [
  { kind: "survey_farm", name: "Farm and home site survey", items: [
    { prompt: "Animals kept at night where dung can be collected", inputType: "number", unit: "head" },
    { prompt: "Dung available each day", inputType: "number", unit: "kg" },
    { prompt: "Water within 50 m of the digester site", inputType: "yes_no" },
    { prompt: "Flat space for the digester (length \xD7 width)", inputType: "text", unit: "m" },
    { prompt: "Soil type", inputType: "choice", choices: ["Clay", "Loam", "Sand", "Rock"] },
    { prompt: "Distance from digester to kitchen", inputType: "number", unit: "m" },
    { prompt: "Flood risk at the site", inputType: "choice", choices: ["None", "Low", "High"] },
    { prompt: "Who will feed the digester each day", inputType: "text" },
    { prompt: "Photo of the proposed site", inputType: "photo", isRequired: false }
  ] },
  { kind: "survey_kitchen", name: "Institutional kitchen survey", items: [
    { prompt: "Kitchen and food waste each day", inputType: "number", unit: "kg" },
    { prompt: "Waste is separated from plastics and bones", inputType: "yes_no" },
    { prompt: "Meals served each day", inputType: "number" },
    { prompt: "Space for the unit (length \xD7 width)", inputType: "text", unit: "m" },
    { prompt: "Gas use point (stoves, boiler)", inputType: "text" },
    { prompt: "Distance from unit to gas use point", inputType: "number", unit: "m" },
    { prompt: "Photo of the proposed site", inputType: "photo", isRequired: false }
  ] },
  { kind: "pre_install", name: "Get ready for your installation", items: [
    { prompt: "Dig the pit to the size on your quote", helpText: "Our surveyor marked the corners. Keep the sides straight and the floor level." },
    { prompt: "Set posts for the gas line from the digester to the kitchen" },
    { prompt: "Fence the slurry outlet so children and animals stay out" },
    { prompt: "Have water and the first load of dung ready", helpText: "About two wheelbarrows of fresh dung and the same of water." },
    { prompt: "Clear the work area of rocks and roots", isRequired: false }
  ] },
  { kind: "install", name: "Installation", items: [
    { prompt: "Pit size and level checked", inputType: "yes_no" },
    { prompt: "Reactor placed and inlet/outlet fitted", inputType: "yes_no" },
    { prompt: "Gas line leak-checked under pressure, no drop over 10 minutes", inputType: "yes_no" },
    { prompt: "H\u2082S filter and water trap fitted", inputType: "yes_no" },
    { prompt: "Stove fitted and connected", inputType: "yes_no" },
    { prompt: "First feed done (kg)", inputType: "number", unit: "kg" },
    { prompt: "Photo of the finished install", inputType: "photo", isRequired: false }
  ] },
  { kind: "commissioning", name: "Commissioning", items: [
    { prompt: "Stove lit with a steady blue flame", inputType: "yes_no" },
    { prompt: "Gas pressure at the stove", inputType: "number", unit: "kPa" },
    { prompt: "Leak check on every joint", inputType: "yes_no" },
    { prompt: "Feeding routine explained (amount and water ratio)", inputType: "yes_no" }
  ] },
  { kind: "follow_up", name: "Follow-up check", items: [
    { prompt: "System working", inputType: "yes_no" },
    { prompt: "Hours of cooking a day", inputType: "number", unit: "h" },
    { prompt: "Feeding amount a day", inputType: "number", unit: "kg" },
    { prompt: "Problems reported", inputType: "text", isRequired: false }
  ] },
  { kind: "service", name: "Service visit", items: [
    { prompt: "Fault found", inputType: "text" },
    { prompt: "Work done", inputType: "text" },
    { prompt: "Customer saw it working", inputType: "yes_no" }
  ] },
  { kind: "maintenance", name: "Maintenance visit", items: [
    { prompt: "Filter media checked or replaced", inputType: "yes_no" },
    { prompt: "Gas line leak-checked under pressure", inputType: "yes_no" },
    { prompt: "Stove burners cleaned", inputType: "yes_no" },
    { prompt: "Gas pressure at the stove", inputType: "number", unit: "kPa" }
  ] },
  { kind: "delivery", name: "Delivery", items: [
    { prompt: "Items checked against the order with the customer", inputType: "yes_no" },
    { prompt: "Customer name on receipt", inputType: "text" }
  ] }
];
var GUIDES = [
  { slug: "no-gas", title: "No gas at the stove", category: "no_gas", steps: ["Check the main gas valve at the digester is open.", "Look at the bag or dome: is it full? If it is flat, feeding may have stopped or the slurry outlet is blocked.", "Drain the water trap on the gas line.", "Check the stove valve and hose for kinks.", "If the bag is full but no gas reaches the stove, call us: the line may be blocked."] },
  { slug: "low-pressure", title: "Weak flame or low pressure", category: "low_pressure", steps: ["Drain the water trap; water in the line is the most common cause.", "Check the feed: the same amount of fresh dung and water every day.", "In cold weather gas production drops; insulate the digester if you can.", "Check the H\u2082S filter media; replace it if it is black and hard."] },
  { slug: "gas-smell", title: "Gas smell near the line or stove", category: "smell", steps: ["Turn off the stove and the main gas valve.", "Do not light a flame or switch on lights near the smell.", "Brush soapy water on joints; bubbles show the leak.", "Call us at once; we treat leaks as urgent."] },
  { slug: "slurry-overflow", title: "Slurry overflowing at the outlet", category: "slurry_overflow", steps: ["Feed less water for a few days; the mix should be about one part dung to one part water.", "Clear the outlet channel of dried slurry.", "Use the slurry on your fields; it is a good fertiliser."] },
  { slug: "stove-will-not-light", title: "Stove will not light", category: "stove_fault", steps: ["Check that gas reaches the stove: open the valve and listen.", "Clean the burner holes with a pin.", "Check the air ring is not fully closed.", "If the flame is yellow and sooty, open the air ring a little."] },
  { slug: "feeding-routine", title: "Daily feeding routine", category: "other", steps: ["Mix fresh dung with the same amount of water.", "Remove straw, stones and plastic.", "Pour it in through the inlet once a day, at the same time.", "Never add soap, detergent or chemicals; they kill the bacteria."] }
];
var FAQS = [
  { category: "Buying", question: "How many animals do I need?", answer: "About one cow, three pigs or 40 chickens for each cubic metre of digester gives a family enough gas to cook. Our calculator works it out for your farm." },
  { category: "Buying", question: "Can I pay over time?", answer: "Yes. Pay a deposit and the rest in monthly instalments, by card, mobile money, bank transfer or cash to our staff." },
  { category: "Installation", question: "How long does installation take?", answer: "A home kit is installed in one day once the pit is dug. Gas comes in one to three weeks as the digester starts working." },
  { category: "Installation", question: "Do I need a site survey?", answer: "For farm and institutional systems, yes: we check feed, water, space and soil so the system works. Small home kits can be bought without one." },
  { category: "Using it", question: "Is biogas safe?", answer: "Yes, when the line is fitted and checked properly. We leak-check every gas line under pressure and train your family before we leave." },
  { category: "Service", question: "What does the warranty cover?", answer: "The reactor, the gas line, the appliances and our workmanship, each for the period on your receipt. Report a problem any time on our support page." }
];
var STORIES = [
  { slug: "dairy-family-cooks-on-gas", title: "A dairy family stops buying cooking fuel", customerName: "The Alvarez family", location: "Dripping Springs", body: "With four cows and a FarmTube 8 the family cooks every meal on biogas and uses the slurry on their vegetable beds.", savingsText: "Saves about 70 a month on fuel" },
  { slug: "school-kitchen-waste-to-gas", title: "A school kitchen turns food waste into gas", customerName: "Hill Country Academy", location: "Wimberley", body: "The KitchenCycle 20 takes the day\u2019s food waste and supplies the gas for the lunch stoves.", savingsText: "Cuts kitchen gas bills by half" },
  { slug: "homestead-small-kit", title: "A homestead starts small", customerName: "Grace and Tom", location: "Kyle", body: "Two goats, a few chickens and kitchen scraps run a HomeBag 2 that covers their morning and evening cooking.", savingsText: "Paid back in under three years" }
];
var P = (...names) => Object.fromEntries(names.map((n2) => [n2, true]));
var ROLES = [
  { name: "Owner", discount: "100", perms: {} },
  { name: "Sales agent", discount: "5", perms: P("canAccessDashboard", "canManageLeads", "canManageQuotes", "canManageOrders") },
  { name: "Technician", discount: "0", perms: P("canAccessDashboard", "canDoFieldWork") },
  { name: "Dispatcher", discount: "0", perms: P("canAccessDashboard", "canManageVisits", "canManageSystems", "canSeeAllLeads", "canManageLeads") },
  { name: "Customer care", discount: "0", perms: P("canAccessDashboard", "canManageTickets", "canManageSystems", "canManageLeads", "canSeeAllLeads") },
  { name: "Storekeeper", discount: "0", perms: P("canAccessDashboard", "canManageInventory", "canManageOrders") },
  { name: "Finance", discount: "15", perms: P("canAccessDashboard", "canReadPayments", "canManagePayments", "canIssueRefunds", "canManagePlans", "canManageIncentives", "canManageCommissions", "canReadReports", "canApproveDiscounts") },
  { name: "Sales manager", discount: "20", perms: P("canAccessDashboard", "canManageLeads", "canSeeAllLeads", "canManageQuotes", "canApproveDiscounts", "canManageOrders", "canReadReports") }
];
var STAFF = [
  { role: "Sales manager", title: "Sales manager" },
  { role: "Sales agent", title: "Sales agent" },
  { role: "Sales agent", title: "Field sales agent" },
  { role: "Dispatcher", title: "Dispatcher" },
  { role: "Technician", title: "Lead installer" },
  { role: "Technician", title: "Installer" },
  { role: "Technician", title: "Service technician" },
  { role: "Customer care", title: "Customer care" },
  { role: "Storekeeper", title: "Storekeeper" },
  { role: "Finance", title: "Finance" }
];

// features/keystone/services/onboarding.ts
init_access();
init_util();
var counter = () => {
  const created = {};
  return { created, add: (k, n2 = 1) => created[k] = (created[k] ?? 0) + n2 };
};
var slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
var prefixedEmail = (first, last, domain) => `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, "") + `@${domain}`;
async function seedReference(uow, actor, answers) {
  requirePermission(actor, "canManageOnboarding");
  const preset = PRESETS[answers.country];
  if (!preset) throw new DomainError(Codes.INVALID_INPUT, "Pick a country.");
  const tx2 = uow.tx;
  const c = counter();
  const sells = new Set(answers.sells?.length ? answers.sells : ["home", "farm", "institution", "parts"]);
  const company = { ...preset.company, name: str(answers.companyName, 120) || preset.company.name };
  const existing = await tx2.companySettings.findFirst();
  const instructions = Object.fromEntries(Object.entries(preset.paymentInstructions));
  const settingsData = {
    name: company.name,
    legalName: company.legalName,
    country: preset.country,
    currencyCode: company.currencyCode,
    timezone: company.timezone,
    units: company.units,
    phone: company.phone,
    whatsappNumber: company.whatsappNumber,
    email: company.email,
    address: company.address,
    taxRatePercent: company.taxRatePercent,
    taxLabel: company.taxLabel,
    taxInclusive: company.taxInclusive,
    surveyFeeAmount: company.surveyFeeAmount,
    referralRewardAmount: company.referralRewardAmount,
    heroText: company.heroText,
    about: company.about,
    offlinePaymentInstructions: instructions,
    impactNumbers: [{ label: "Systems installed", value: "480+" }, { label: "Still working at 12 months", value: "94%" }, { label: "Tonnes of CO\u2082 avoided a year", value: "1,900" }],
    onboardingAnswers: answers,
    onboardedAt: uow.now
  };
  if (existing) await tx2.companySettings.update({ where: { id: existing.id }, data: settingsData });
  else {
    await tx2.companySettings.create({ data: { id: 1, ...settingsData } });
    c.add("companySettings");
  }
  const enabled = new Set(answers.paymentMethods?.length ? answers.paymentMethods : ["stripe", "mobile_money", "bank_transfer", "cash"]);
  const methods = [["stripe", "Card", true, ""], ["mobile_money", preset.country === "US" ? "Zelle or Venmo" : preset.country === "IN" ? "UPI" : "Mobile money", false, preset.paymentInstructions.mobile_money], ["bank_transfer", "Bank transfer", false, preset.paymentInstructions.bank_transfer], ["cash", "Cash to our staff", false, preset.paymentInstructions.cash]];
  for (const [i, [code, name, online, text10]] of methods.entries()) {
    const row = await tx2.paymentProvider.findUnique({ where: { code } });
    if (row) await tx2.paymentProvider.update({ where: { code }, data: { isEnabled: enabled.has(code), instructions: text10, name } });
    else {
      await tx2.paymentProvider.create({ data: { code, name, isOnline: online, isEnabled: enabled.has(code), instructions: text10, sortOrder: i, credentialEnv: code === "stripe" ? { secret: "STRIPE_SECRET_KEY", publishable: "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", webhook: "STRIPE_WEBHOOK_SECRET" } : {} } });
      c.add("paymentMethods");
    }
  }
  const branchIds = [];
  for (const b of preset.branches) {
    let branch = await tx2.branch.findUnique({ where: { code: b.code } });
    if (!branch) {
      branch = await tx2.branch.create({ data: { code: b.code, name: b.name, address: b.address, phone: b.phone, lat: b.lat, lng: b.lng } });
      c.add("branches");
    }
    branchIds.push(branch.id);
    for (const a of b.areas) {
      const area = await tx2.serviceArea.findFirst({ where: { name: a.name } });
      if (!area) {
        await tx2.serviceArea.create({ data: { name: a.name, country: preset.country, region: a.region, postcodes: a.postcodes, deliveryFeeAmount: a.deliveryFeeAmount, installSurchargeAmount: a.installSurchargeAmount, branchId: branch.id } });
        c.add("serviceAreas");
      }
    }
    if (!await tx2.stockLocation.findFirst({ where: { name: `${b.name} store` } })) {
      await tx2.stockLocation.create({ data: { name: `${b.name} store`, type: "branch", branchId: branch.id } });
      c.add("stockLocations");
    }
  }
  let warehouse = await tx2.stockLocation.findFirst({ where: { type: "warehouse" } });
  if (!warehouse) {
    warehouse = await tx2.stockLocation.create({ data: { name: "Main warehouse", type: "warehouse", branchId: branchIds[0] } });
    c.add("stockLocations");
  }
  const templateIds = {};
  for (const t of CHECKLISTS) {
    let row = await tx2.checklistTemplate.findFirst({ where: { kind: t.kind, name: t.name } });
    if (!row) {
      row = await tx2.checklistTemplate.create({ data: { kind: t.kind, name: t.name, isActive: true, items: { create: t.items.map((it, i) => ({ prompt: it.prompt, helpText: it.helpText ?? "", inputType: it.inputType ?? "yes_no", unit: it.unit ?? "", choices: it.choices ?? [], isRequired: it.isRequired ?? true, sortOrder: i })) } } });
      c.add("checklists");
    }
    templateIds[t.kind] = row.id;
  }
  const cat = async (s, name, sortOrder) => {
    const row = await tx2.productCategory.findUnique({ where: { slug: s } });
    if (row) return row.id;
    c.add("categories");
    return (await tx2.productCategory.create({ data: { slug: s, name, sortOrder, isPublished: true } })).id;
  };
  const catIds = {
    systems: await cat("digester-systems", "Digester systems", 0),
    stoves: await cat("stoves", "Stoves", 1),
    "gas-line": await cat("gas-line", "Gas line and fittings", 2),
    filters: await cat("filters", "Filters and media", 3),
    appliances: await cat("appliances", "Appliances", 4),
    spares: await cat("spares", "Spares and repair", 5)
  };
  const upsertProduct = async (sku, data) => {
    const row = await tx2.product.findUnique({ where: { sku } });
    if (row) return row;
    c.add("products");
    return tx2.product.create({ data: { sku, slug: slug(String(data.name)), currencyCode: company.currencyCode, ...data } });
  };
  const partIds = {};
  for (const p of preset.parts) {
    if (!sells.has("parts") && !["STV-1", "STV-2", "FLT-H2S", "PIPE-M", "TRAP-W", "GAU-PRS", "VLV-GAS", "HOSE-ST"].includes(p.sku)) continue;
    const row = await upsertProduct(p.sku, { name: p.name, type: p.category === "appliances" || p.category === "stoves" ? "appliance" : p.sku === "FLT-MED" || p.sku === "TAPE-PT" ? "consumable" : "part", description: `${p.name}. Fits all our systems.`, priceAmount: p.price, unitCostAmount: Math.round(p.price * 0.55), taxable: true, isPublished: true, sellOnline: true, warrantyMonths: p.warranty, categoryId: catIds[p.category] });
    partIds[p.sku] = row.id;
  }
  const kits2 = [...preset.kits.filter((k) => k.m3 <= 4 ? sells.has("home") : sells.has("farm")), ...sells.has("institution") ? [preset.institutional] : []];
  const kitIds = [];
  for (const k of kits2) {
    const row = await upsertProduct(k.sku, {
      name: k.name,
      type: "digester_kit",
      description: `${k.name}: a ${k.m3} m\xB3 ${k.tech.replace("_", " ")} digester. About ${k.gas} m\xB3 of gas a day, ${k.hours} hours of cooking, for up to ${k.people} people.`,
      priceAmount: k.price,
      installFeeAmount: k.install,
      taxable: true,
      isPublished: true,
      isSerialized: true,
      sellOnline: k.sellOnline,
      requiresInstallation: true,
      requiresSurvey: k.requiresSurvey,
      warrantyMonths: k.reactorWarranty,
      categoryId: catIds.systems,
      unitCostAmount: Math.round(k.price * 0.6)
    });
    kitIds.push(row.id);
    if (!await tx2.digesterSpec.findUnique({ where: { productId: row.id } })) {
      await tx2.digesterSpec.create({ data: { productId: row.id, isPublished: true, capacityM3: String(k.m3), technology: k.tech, feedstockTypes: k.cattle ? ["cattle", "pig", "poultry", "kitchen"] : ["kitchen"], minDailyFeedKg: String(k.feedMin), maxDailyFeedKg: String(k.feedMax), dailyGasM3: String(k.gas), cookingHoursPerDay: String(k.hours), servesPeople: k.people, minAnimals: k.cattle ? { cattle: k.cattle, pigs: k.cattle * 3, poultry: k.cattle * 40 } : {}, footprintLengthM: String(Math.round(Math.sqrt(k.m3) * 20) / 10 + 1), footprintWidthM: String(Math.round(Math.sqrt(k.m3) * 10) / 10 + 0.5), waterPerDayL: String(k.feedMin), reactorWarrantyMonths: k.reactorWarranty, partsWarrantyMonths: 12, installHours: String(Math.max(6, k.m3)), surveyKind: k.surveyKind, preInstallTemplateId: templateIds.pre_install, installTemplateId: templateIds.install } });
      const bom = [[k.m3 >= 8 ? "STV-2" : "STV-1", 1], ["FLT-H2S", 1], ["TRAP-W", 1], ["VLV-GAS", 1], ["PIPE-M", k.m3 >= 15 ? 30 : 10], ["GAU-PRS", 1]];
      for (const [sku, q] of bom) if (partIds[sku]) await tx2.kitComponent.create({ data: { kitId: row.id, componentId: partIds[sku], quantity: q, isPublished: true } });
      await tx2.product.update({ where: { id: row.id }, data: { fitsParts: { connect: Object.values(partIds).map((id) => ({ id })) } } });
      const reactor = await upsertProduct(`${k.sku}-R`, { name: `${k.name} reactor`, type: "part", description: "Reactor body, supplied as part of the kit.", priceAmount: Math.round(k.price * 0.6), taxable: true, isPublished: false, sellOnline: false, isSerialized: false, categoryId: catIds.systems });
      await tx2.kitComponent.create({ data: { kitId: row.id, componentId: reactor.id, quantity: 1, isPublished: true } });
      partIds[`${k.sku}-R`] = reactor.id;
    }
  }
  const locations = await tx2.stockLocation.findMany({ where: { type: { in: ["warehouse", "branch"] } } });
  for (const [sku, id] of Object.entries(partIds)) {
    const part = preset.parts.find((p) => p.sku === sku);
    const qty2 = part ? part.stock : 12;
    for (const loc of locations) {
      const lvl = await tx2.stockLevel.findUnique({ where: { productId_locationId: { productId: id, locationId: loc.id } } });
      if (lvl) continue;
      const onHand = loc.type === "warehouse" ? qty2 : Math.ceil(qty2 / 4);
      await tx2.stockLevel.create({ data: { productId: id, locationId: loc.id, onHand, reserved: 0, reorderPoint: Math.ceil(onHand / 5) } });
      await tx2.stockMovement.create({ data: { type: "receipt", quantity: onHand, productId: id, locationId: loc.id, refType: "Onboarding", refId: "opening", reason: "Opening stock" } });
      c.add("stockLevels");
    }
  }
  for (const [i, id] of kitIds.entries()) {
    const have = await tx2.serializedUnit.count({ where: { productId: id } });
    const rows = Array.from({ length: Math.max(0, 6 - have) }, (_, k) => ({ serialNumber: `${kits2[i].sku}-${String(2600 + have + k + 1).padStart(5, "0")}`, status: "in_stock", productId: id, locationId: warehouse.id }));
    if (rows.length) {
      await tx2.serializedUnit.createMany({ data: rows, skipDuplicates: true });
      c.add("serials", rows.length);
    }
  }
  const plans = answers.instalments === false ? preset.planFromMonthly.slice(0, 1) : preset.planFromMonthly;
  for (const [i, p] of plans.entries()) {
    if (await tx2.paymentPlanTemplate.findFirst({ where: { name: p.label } })) continue;
    await tx2.paymentPlanTemplate.create({ data: { name: p.label, kind: p.count ? "instalments" : "full", depositPercent: p.depositPercent, instalmentCount: p.count, frequency: "monthly", planFeePercent: p.feePercent, minOrderAmount: 0, isActive: true, sortOrder: i } });
    c.add("planTemplates");
  }
  if (sells.has("institution") && !await tx2.paymentPlanTemplate.findFirst({ where: { kind: "milestones" } })) {
    await tx2.paymentPlanTemplate.create({ data: { name: "Institutional 40 / 40 / 20", kind: "milestones", depositPercent: "40", instalmentCount: 0, frequency: "monthly", planFeePercent: "0", milestones: [{ label: "On order", percent: "40", trigger: "on_order" }, { label: "On delivery", percent: "40", trigger: "on_delivery" }, { label: "On commissioning", percent: "20", trigger: "on_commissioning" }], sortOrder: 9 } });
    c.add("planTemplates");
  }
  for (const s of preset.servicePlans) {
    if (await tx2.servicePlan.findUnique({ where: { slug: s.slug } })) continue;
    await tx2.servicePlan.create({ data: { slug: s.slug, name: s.name, description: s.items.join(". ") + ".", priceAmount: s.price, currencyCode: company.currencyCode, billing: "yearly", visitsPerYear: s.visits, partsDiscountPercent: s.discount, priorityResponse: s.priority, includedItems: s.items, isPublished: true } });
    c.add("servicePlans");
  }
  for (const p of preset.incentives) {
    if (await tx2.incentiveProgram.findFirst({ where: { name: p.name } })) continue;
    await tx2.incentiveProgram.create({ data: { name: p.name, country: preset.country, kind: p.kind, amountType: p.amountType, amountValue: p.amountValue, capacityTable: p.capacityTable ?? [], capAmount: p.capAmount ?? null, treatment: p.treatment, requiredDocuments: p.requiredDocuments, isActive: true, infoUrl: p.infoUrl } });
    c.add("incentives");
  }
  if (!await tx2.commissionRule.findFirst()) {
    await tx2.commissionRule.create({ data: { name: `${preset.commissionPercent}% of order value at commissioning`, type: "percent_of_order", value: preset.commissionPercent, isActive: true } });
    c.add("commissionRules");
  }
  if (!await tx2.supplier.findFirst()) {
    await tx2.supplier.create({ data: { name: "Prairie Digester Works", contact: "Order desk", phone: company.phone, email: "orders@example.com", country: preset.country, leadTimeDays: 21 } });
    await tx2.supplier.create({ data: { name: "Gasline Fittings Co.", contact: "Sales", phone: company.phone, email: "sales@example.com", country: preset.country, leadTimeDays: 7 } });
    c.add("suppliers", 2);
  }
  for (const g of GUIDES) {
    if (await tx2.troubleshootingGuide.findUnique({ where: { slug: g.slug } })) continue;
    await tx2.troubleshootingGuide.create({ data: { slug: g.slug, title: g.title, symptomCategory: g.category, steps: [{ type: "ordered-list", children: g.steps.map((t) => ({ type: "list-item", children: [{ type: "list-item-content", children: [{ text: t }] }] })) }], stepsText: g.steps.map((t, i) => `${i + 1}. ${t}`).join("\n"), language: "en", isPublished: true } });
    c.add("guides");
  }
  for (const [i, f] of FAQS.entries()) {
    if (await tx2.faq.findFirst({ where: { question: f.question } })) continue;
    await tx2.faq.create({ data: { ...f, sortOrder: i, isPublished: true } });
    c.add("faqs");
  }
  for (const s of STORIES) {
    if (await tx2.story.findUnique({ where: { slug: s.slug } })) continue;
    await tx2.story.create({ data: { ...s, isPublished: true } });
    c.add("stories");
  }
  for (const k of kits2) {
    const title = `${k.name} owner's manual`;
    if (await tx2.resource.findFirst({ where: { title } })) continue;
    const product = await tx2.product.findUnique({ where: { sku: k.sku } });
    await tx2.resource.create({ data: { title, kind: "manual", url: `/manuals/${slug(k.name)}`, language: "en", isPublished: true, products: product ? { connect: [{ id: product.id }] } : void 0 } });
    c.add("manuals");
  }
  const roleIds = {};
  for (const r of ROLES) {
    const perms = r.name === "Owner" ? Object.fromEntries(permissionNames.map((n2) => [n2, true])) : Object.fromEntries(permissionNames.map((n2) => [n2, Boolean(r.perms[n2])]));
    const row = await tx2.role.findUnique({ where: { name: r.name } });
    roleIds[r.name] = row ? row.id : (await tx2.role.create({ data: { name: r.name, discountLimitPercent: r.discount, ...perms } })).id;
    if (!row) c.add("roles");
  }
  const people = preset.people;
  const staffDomain = company.email.split("@")[1] ?? "example.com";
  const staffPassword = `${slug(company.name).split("-")[0]}-${randomToken2(6)}`;
  let staffCreated = 0;
  for (const [i, s] of STAFF.entries()) {
    const first = people.first[i * 3 % people.first.length];
    const last = people.last[(i * 5 + 2) % people.last.length];
    const email = prefixedEmail(first, last, staffDomain);
    if (await tx2.user.findUnique({ where: { email } })) continue;
    const user = await tx2.user.create({ data: { name: `${first} ${last}`, email, phone: `${people.phonePrefix}${String(1e3 + i).slice(-4)}`, password: await import_bcryptjs2.default.hash(staffPassword, 10), roleId: roleIds[s.role], branchId: branchIds[i % branchIds.length], onboardingStatus: "completed" } });
    staffCreated += 1;
    if (s.role === "Technician") await tx2.stockLocation.create({ data: { name: `${first}'s van`, type: "van", technicianId: user.id, branchId: branchIds[i % branchIds.length] } });
  }
  if (staffCreated) c.add("staff", staffCreated);
  auditChange(uow, actor, "CompanySettings", "1", "onboarding.reference", { country: preset.country, created: c.created });
  return { created: c.created, staffPassword: staffCreated ? staffPassword : null };
}

// features/keystone/services/activity.ts
init_unitOfWork();
init_actor();
init_time();
init_visits();
init_scheduling();
init_systems();
init_payments();
init_orders();
init_tickets();
init_settings();
init_sequence();
var import_bcryptjs3 = __toESM(require("bcryptjs"));
var ACT = systemActor("onboarding");
async function seedActivity(db, country) {
  if (await db.lead.count() > 0) return { created: {}, customerLogin: null };
  const preset = PRESETS[country];
  const p = preset.people;
  const step = (work) => runInTransaction(db, work, { timeoutMs: 3e5 }).then((r) => r.value);
  const created = {};
  const add = (k, n2 = 1) => created[k] = (created[k] ?? 0) + n2;
  const settings = await getSettings(db);
  const kits2 = await db.product.findMany({ where: { type: "digester_kit" }, orderBy: { priceAmount: "asc" }, include: { digesterSpec: true } });
  const templates = await db.paymentPlanTemplate.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  const instalmentTemplates = templates.filter((t) => t.kind === "instalments").map((t) => t.id);
  const fullTemplate = templates.find((t) => t.kind === "full")?.id;
  const stove = await db.product.findUnique({ where: { sku: "STV-2" } });
  const incentive = await db.incentiveProgram.findFirst({ where: { isActive: true, treatment: "off_price_now" } });
  const leads = [];
  for (let i = 0; i < 14; i++) {
    const first = p.first[(i + 1) % p.first.length];
    const last = p.last[(i * 7 + 3) % p.last.length];
    const town = p.towns[i % p.towns.length];
    const postcode = p.postcodes[i % p.postcodes.length];
    const cattle = [2, 4, 8, 1, 3, 6, 12, 2, 5, 3, 1, 4, 10, 2][i];
    const out = await step((uow) => createLeadCore(uow, ACT, {
      contact: { name: `${first} ${last}`, phone: `${p.phonePrefix}${String(2e3 + i * 37).slice(-4)}`, email: `${first}.${last}${i}@${p.emailDomain}`.toLowerCase(), type: i === 6 ? "institution" : cattle >= 6 ? "farm" : "household", organisationName: i === 6 ? `${town} Secondary School` : "", contactConsent: true },
      site: { addressLine: `${120 + i * 11} ${["Ranch Rd", "County Rd", "Mill St", "Oak Ln"][i % 4]}`, city: town, region: p.region, country: preset.country, postcode, siteType: i === 6 ? "school" : cattle >= 6 ? "farm" : "home", animals: { cattle, pigs: i % 3, poultry: i % 4 * 10 }, peopleServed: i === 6 ? 300 : 4 + i % 5, monthlyFuelSpendAmount: Math.round(kits2[0].priceAmount / 20) },
      source: ["website", "phone", "field_agent", "website", "referral", "walk_in", "event", "website", "dealer", "phone", "website", "website", "field_agent", "phone"][i],
      interest: i === 6 ? "institution" : cattle >= 6 ? "farm" : "home",
      message: i % 3 === 0 ? "We would like to stop buying cooking fuel." : ""
    }));
    leads.push({ id: out.lead.id, customerId: out.customer.id, i });
  }
  add("leads", 14);
  await step((uow) => transitionLead(uow, ACT, { leadId: leads[12].id, to: "lost", reason: "Chose LPG for now" }));
  await step((uow) => transitionLead(uow, ACT, { leadId: leads[13].id, to: "unqualified", reason: "No animals and no kitchen waste" }));
  for (const l of leads.slice(0, 11)) await step((uow) => logContact(uow, ACT, { channel: "call", purpose: "follow_up", note: "First call: interested, explained the survey.", relatedType: "Lead", relatedId: l.id }));
  add("contacts", 11);
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const slots = await openSlots(db, { from: today, days: 14 });
  const surveyVisits = [];
  for (let k = 0; k < 5 && k < slots.length; k++) {
    const slot = slots[k * 2] ?? slots[k];
    const v = await step((uow) => scheduleVisit(uow, ACT, { type: "survey", date: slot.date, slotIndex: slot.slotIndex, technicianIds: [slot.technicianIds[0]], leadId: leads[k].id }));
    surveyVisits.push(v.id);
  }
  add("surveyVisits", surveyVisits.length);
  const recommended = (k) => kits2[Math.min(kits2.length - 1, [0, 1, 2, 0, 1, 3][k] ?? 0)];
  for (let k = 0; k < 4 && k < surveyVisits.length; k++) {
    await step((uow) => checkInVisit(uow, ACT, { visitId: surveyVisits[k] }));
    const template = await db.checklistTemplate.findFirst({ where: { kind: "survey_farm" }, include: { items: true } });
    const answers = (template?.items ?? []).filter((i) => i.isRequired).map((i) => ({ itemId: i.id, value: i.inputType === "number" ? 4 : i.inputType === "yes_no" ? true : i.inputType === "choice" ? "Loam" : "Family" }));
    await step((uow) => completeVisit(uow, ACT, { visitId: surveyVisits[k], answers, notes: "Good site, water close by.", survey: { feasibility: k === 2 ? "feasible_with_work" : "feasible", waterOk: true, spaceOk: true, soilType: "Loam", floodRisk: "None", pipeRunM: String(12 + k * 4), pumpNeeded: false, extraWork: k === 2 ? ["Long pipe run"] : [], recommendedProductId: recommended(k).id } }));
  }
  const quoteIds = [];
  for (let k = 0; k < 6; k++) {
    const kit = recommended(k);
    const bigger = kits2[Math.min(kits2.length - 1, kits2.indexOf(kit) + 1)];
    const options2 = [
      { label: kit.name, isRecommended: true, lines: [{ kind: "product", productId: kit.id, quantity: 1 }, ...incentive && k % 2 === 0 ? [{ kind: "incentive", incentiveProgramId: incentive.id }] : []], planTemplateIds: [fullTemplate, ...instalmentTemplates].filter(Boolean) },
      { label: `${bigger.name} with double stove`, lines: [{ kind: "product", productId: bigger.id, quantity: 1 }, ...stove ? [{ kind: "product", productId: stove.id, quantity: 1 }] : []], planTemplateIds: [fullTemplate, ...instalmentTemplates].filter(Boolean) }
    ];
    const q = await step((uow) => saveQuoteDraft(uow, ACT, { leadId: leads[k].id, kind: "sale", options: options2, terms: "Price includes delivery within our service area, installation and commissioning. Warranty as listed per item." }));
    await step((uow) => sendQuote(uow, ACT, { quoteId: q.id }));
    quoteIds.push(q.id);
  }
  add("quotes", quoteIds.length);
  const orders = [];
  for (let k = 0; k < 4; k++) {
    const q = await db.quote.findUnique({ where: { id: quoteIds[k] }, include: { options: { include: { planOffers: true }, orderBy: { sortOrder: "asc" } } } });
    const option2 = q.options[0];
    const offer = option2.planOffers.find((o) => (o.instalmentCount ?? 0) === 8) ?? option2.planOffers.find((o) => (o.instalmentCount ?? 0) > 0) ?? option2.planOffers[0];
    const r = await step((uow) => acceptQuote(uow, { kind: "guest", key: `quote:${q.publicCode}` }, { code: q.publicCode, optionId: option2.id, planOfferId: offer?.id ?? null, signedName: q.signedName || "Signed in person", ip: "onboarding" }));
    orders.push({ id: r.orderId, sessionCode: r.sessionCode });
  }
  for (let k = 0; k < orders.length; k++) {
    const s = orders[k].sessionCode ? await db.paymentSession.findUnique({ where: { publicCode: orders[k].sessionCode } }) : null;
    if (!s) continue;
    const code = k === 3 ? "mobile_money" : "bank_transfer";
    const sub = await step((uow) => submitOffline(uow, { kind: "guest", key: `session:${s.publicCode}` }, { sessionId: s.id, code, reference: `${code === "mobile_money" ? "MM" : "BT"}${String(904211 + k * 7919)}` }));
    if (k < 3) await step((uow) => verifyOffline(uow, ACT, sub.paymentId));
  }
  add("orders", orders.length);
  add("paymentsVerified", 3);
  add("paymentsToVerify", 1);
  const installs = await db.installation.findMany({ where: { orderId: { in: orders.slice(0, 3).map((o) => o.id) } }, include: { prepTasks: true } });
  const byOrder = new Map(installs.map((i) => [i.orderId, i]));
  for (const k of [0, 1]) {
    const inst2 = byOrder.get(orders[k].id);
    if (!inst2) continue;
    for (const t of inst2.prepTasks) await step((uow) => setPrepTask(uow, ACT, { taskId: t.id, status: "done", by: "staff", note: "Confirmed by phone" }));
  }
  const o0 = byOrder.get(orders[0].id);
  if (o0) {
    const serial = await db.serializedUnit.findFirst({ where: { productId: o0.productId ?? void 0, status: "in_stock" } });
    await step((uow) => fulfilOrder(uow, ACT, { orderId: orders[0].id, step: "pick", serialNumbers: serial ? [serial.serialNumber] : [] }));
    await step((uow) => fulfilOrder(uow, ACT, { orderId: orders[0].id, step: "pack" }));
    await step((uow) => fulfilOrder(uow, ACT, { orderId: orders[0].id, step: "out_for_install" }));
    const slot = (await openSlots(db, { from: today, days: 14 }))[0];
    const v = await step((uow) => scheduleVisit(uow, ACT, { type: "install", date: slot.date, slotIndex: slot.slotIndex, technicianIds: [slot.technicianIds[0]], installationId: o0.id }));
    await step((uow) => checkInVisit(uow, ACT, { visitId: v.id }));
    const commissioning = await db.checklistTemplate.findFirst({ where: { kind: "commissioning" }, include: { items: true } });
    await step((uow) => commissionSystem(uow, ACT, {
      visitId: v.id,
      signedName: "Customer",
      signature: `data:image/png;base64,${Buffer.from("signature captured on the technician phone").toString("base64")}`,
      training: [{ traineeName: "Household head", relationToOwner: "Owner", topics: ["Daily feeding", "Lighting the stove", "Draining the water trap", "What to do if you smell gas"], language: "en" }],
      answers: (commissioning?.items ?? []).map((i) => ({ itemId: i.id, value: i.inputType === "number" ? 1.2 : true })),
      reading: { working: true, pressureKpa: "1.2", cookingHours: "3" }
    }));
    add("commissionedSystems");
  }
  if (byOrder.get(orders[1].id)) add("installationsReady");
  const systems = [];
  const firstSys = await db.installedSystem.findFirst({ orderBy: { createdAt: "asc" } });
  if (firstSys) systems.push(firstSys.id);
  for (let k = 0; k < 3; k++) {
    const l = leads[7 + k];
    const kit = kits2[k % kits2.length];
    const months = [3, 7, 11][k];
    const at = addDays(/* @__PURE__ */ new Date(), -months * 30);
    const sys2 = await step(async (uow) => {
      const site = await uow.tx.site.findFirst({ where: { customerId: l.customerId } });
      const s = await uow.tx.installedSystem.create({ data: { number: `SYS-${String(9e3 + k).padStart(6, "0")}`, publicCode: publicCode("S"), status: k === 2 ? "underperforming" : "active", installedAt: at, commissionedAt: at, lastCheckedAt: addDays(at, 30), lastCheckResult: k === 2 ? "underperforming" : "active", customerId: l.customerId, siteId: site?.id ?? null, productId: kit.id } });
      for (const [component, m] of [["reactor", kit.digesterSpec?.reactorWarrantyMonths ?? 60], ["gas_line", 12], ["appliances", 12], ["workmanship", 12]]) await uow.tx.warrantyCoverage.create({ data: { component, startsAt: at, endsAt: addDays(at, m * 30), terms: `${m} months from commissioning`, systemId: s.id } });
      for (const d of settings.followUpScheduleDays) {
        const due = addDays(at, d);
        await uow.tx.visit.create({ data: { number: `V-H${k}${d}`, type: "follow_up", status: due < /* @__PURE__ */ new Date() && d < 90 ? "completed" : "requested", dueAt: due, publicCode: publicCode("V"), customerId: l.customerId, siteId: site?.id ?? null, systemId: s.id, notes: d <= 7 ? "Check-up call" : `Day ${d} check` } });
      }
      await uow.tx.trainingRecord.create({ data: { traineeName: "Household head", relationToOwner: "Owner", topics: ["Daily feeding", "Lighting the stove"], language: "en", at, systemId: s.id } });
      return s;
    });
    systems.push(sys2.id);
    await step((uow) => recordReading(uow, ACT, { systemId: sys2.id, source: "call", working: true, cookingHours: k === 2 ? "0.5" : "3", pressureKpa: k === 2 ? "0.4" : "1.1", problem: k === 2 ? "Weak flame in the evenings" : "" }));
  }
  add("commissionedSystems", 3);
  const sysRows = await db.installedSystem.findMany({ where: { id: { in: systems } } });
  if (sysRows.length >= 3) {
    await step((uow) => openTicket(uow, ACT, { systemId: sysRows[1].id, channel: "phone", category: "low_pressure", description: "Flame is weak in the evening.", callbackPhone: "" }));
    const t2 = await step((uow) => openTicket(uow, ACT, { systemId: sysRows[2].id, channel: "portal", category: "stove_fault", description: "The stove valve is cracked after it was dropped." }));
    await step((uow) => transitionTicket(uow, ACT, { ticketId: t2.id, action: "triage" }));
    await step((uow) => transitionTicket(uow, ACT, { ticketId: t2.id, action: "warranty", warrantyDecision: "not_covered", reason: "Accidental damage" }));
    const valve = await db.product.findUnique({ where: { sku: "STV-1" } });
    const sq = await step((uow) => saveQuoteDraft(uow, ACT, { ticketId: t2.id, kind: "service", options: [{ label: "Replace stove", lines: [...valve ? [{ kind: "product", productId: valve.id, quantity: 1 }] : [], { kind: "labour", description: "Service call and fitting", unitAmount: Math.round(kits2[0].priceAmount / 20), quantity: 1 }] }] }));
    await step((uow) => sendQuote(uow, ACT, { quoteId: sq.id }));
    const t3 = await step((uow) => openTicket(uow, ACT, { systemId: sysRows[3]?.id ?? sysRows[0].id, channel: "phone", category: "no_gas", description: "No gas this morning." }));
    await step((uow) => transitionTicket(uow, ACT, { ticketId: t3.id, action: "warranty", warrantyDecision: "covered", reason: "Inside reactor warranty" }));
    await step((uow) => transitionTicket(uow, ACT, { ticketId: t3.id, action: "phone_resolved", reason: "Water trap was full; drained it with the customer on the phone.", customerConfirmed: true }));
    add("tickets", 3);
  }
  const plans = await db.paymentPlan.findMany({ where: { order: { id: { in: orders.slice(0, 3).map((o) => o.id) } } }, include: { installments: { orderBy: { sequence: "asc" } } } });
  if (plans[1]) {
    const rows = plans[1].installments.filter((r) => r.sequence > 0);
    if (rows[0]) await db.installment.update({ where: { id: rows[0].id }, data: { dueDate: addDays(/* @__PURE__ */ new Date(), -12), status: "due" } });
    if (rows[1]) await db.installment.update({ where: { id: rows[1].id }, data: { dueDate: addDays(/* @__PURE__ */ new Date(), 4) } });
    for (const [n2, r] of rows.slice(2).entries()) await db.installment.update({ where: { id: r.id }, data: { dueDate: addDays(/* @__PURE__ */ new Date(), 34 + n2 * 30) } });
  }
  if (plans[0]) {
    const rows = plans[0].installments.filter((r) => r.sequence > 0);
    for (const [n2, r] of rows.entries()) await db.installment.update({ where: { id: r.id }, data: { dueDate: addMonths(addDays(/* @__PURE__ */ new Date(), 2), n2) } });
  }
  add("activePlans", plans.length);
  if (plans[1]) await step((uow) => installmentSession(uow, ACT, { planId: plans[1].id }));
  const app = await db.incentiveApplication.findFirst({ where: { status: "draft" } });
  if (app) {
    await db.incentiveApplication.update({ where: { id: app.id }, data: { status: "submitted", submittedAt: /* @__PURE__ */ new Date(), reference: "APP-2026-0417", version: { increment: 1 } } });
    add("incentiveApplications");
  }
  const referrer = sysRows[1] ? await db.customer.findUnique({ where: { id: sysRows[1].customerId } }) : null;
  if (referrer) {
    const r = await db.referral.create({ data: { code: referrer.referralCode ?? "R", status: "qualified", qualifiedAt: /* @__PURE__ */ new Date(), referrerId: referrer.id, currencyCode: settings.currencyCode, rewardAmount: settings.referralRewardAmount } });
    await db.lead.update({ where: { id: leads[4].id }, data: { referralId: r.id } });
    add("referrals");
  }
  const o0row = await db.order.findUnique({ where: { id: orders[0].id } });
  let customerLogin = null;
  if (o0row?.customerId) {
    const cu = await db.customer.findUnique({ where: { id: o0row.customerId } });
    if (cu && !cu.userId) {
      const password2 = `${cu.name.split(" ")[0].toLowerCase()}-${Math.random().toString(36).slice(2, 8)}`;
      await db.user.create({ data: { name: cu.name, email: cu.email, phone: cu.phone, password: await import_bcryptjs3.default.hash(password2, 10), customer: { connect: { id: cu.id } }, onboardingStatus: "completed" } });
      const sys2 = await db.installedSystem.findFirst({ where: { customerId: cu.id } });
      if (sys2) await step((uow) => openTicket(uow, ACT, { systemId: sys2.id, channel: "portal", category: "other", description: "How often should I replace the filter media?" }));
      const heater = await db.product.findUnique({ where: { sku: "HTR-W" } });
      if (heater) {
        const q = await step((uow) => saveQuoteDraft(uow, ACT, { customerId: cu.id, kind: "sale", options: [{ label: "Biogas water heater", lines: [{ kind: "product", productId: heater.id, quantity: 1 }, { kind: "labour", description: "Fitting", unitAmount: Math.round(heater.priceAmount / 4), quantity: 1 }], planTemplateIds: fullTemplate ? [fullTemplate] : [] }] }));
        await step((uow) => sendQuote(uow, ACT, { quoteId: q.id }));
      }
      customerLogin = { email: cu.email, password: password2 };
      add("customerLogins");
    }
  }
  return { created, customerLogin };
}

// features/keystone/mutations/onboarding.ts
init_errors();
var graphql6 = String.raw;
var onboardingTypeDefs = graphql6`
  input UserUpdateProfileInput { name: String, email: String, password: String, onboardingStatus: String }
  type Mutation {
    runBiogasOnboarding(answers: JSON!, idempotencyKey: String!): JSON
    updateActiveUser(data: UserUpdateProfileInput!): User
  }
`;
var onboardingResolvers = {
  Mutation: {
    /**
     * Five answers → a working company (section 9). The reference data is one idempotent command; the
     * first month of work runs once, after it, through the normal services.
     */
    runBiogasOnboarding: op(async (_r, a, c) => {
      const actor = staff(c);
      requirePermission(actor, "canManageOnboarding");
      const answers = a.answers ?? {};
      if (!["US", "KE", "IN", "PK"].includes(answers.country)) throw new DomainError(Codes.INVALID_INPUT, "Pick a country: United States, Kenya, India or Pakistan.");
      const reference = await run(c, "runBiogasOnboarding", actor, a, (uow) => seedReference(uow, actor, answers), void 0, 3e5);
      const activity = answers.withActivity === false ? { created: {}, customerLogin: null } : await seedActivity(c.prisma, answers.country);
      await c.prisma.user.update({ where: { id: c.session.itemId }, data: { onboardingStatus: "completed" } });
      return { created: { ...reference.created, ...activity.created }, staffPassword: reference.staffPassword, customerLogin: activity.customerLogin };
    }),
    /** The signed-in user's own name, password and onboarding status (starter parity). */
    updateActiveUser: async (_r, a, c) => {
      if (!c.session?.itemId) throw new DomainError(Codes.NOT_AUTHORIZED, "Sign in to continue.");
      return c.db.User.updateOne({ where: { id: c.session.itemId }, data: a.data });
    }
  }
};

// features/keystone/mutations/index.ts
var graphql7 = String.raw;
function extendGraphqlSchema(baseSchema) {
  const core = (0, import_schema.mergeSchemas)({
    schemas: [baseSchema],
    typeDefs: graphql7`
      scalar JSON
      type Query {
        redirectToInit: Boolean
      }
    `,
    resolvers: { Query: { redirectToInit: redirectToInit_default } }
  });
  return (0, import_schema.mergeSchemas)({
    schemas: [core],
    typeDefs: [storefrontTypeDefs, staffTypeDefs, onboardingTypeDefs],
    resolvers: [storefrontResolvers, staffResolvers, onboardingResolvers]
  });
}

// features/keystone/lib/mail.ts
var import_nodemailer = require("nodemailer");
function getBaseUrlForEmails() {
  if (process.env.SMTP_STORE_LINK) {
    return process.env.SMTP_STORE_LINK;
  }
  console.warn("SMTP_STORE_LINK not set. Please add SMTP_STORE_LINK to your environment variables for email links to work properly.");
  return "";
}
var transport = (0, import_nodemailer.createTransport)({
  // @ts-ignore
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD
  }
});
function passwordResetEmail({ url }) {
  const backgroundColor = "#f9f9f9";
  const textColor = "#444444";
  const mainBackgroundColor = "#ffffff";
  const buttonBackgroundColor = "#346df1";
  const buttonBorderColor = "#346df1";
  const buttonTextColor = "#ffffff";
  return `
    <body style="background: ${backgroundColor};">
      <table width="100%" border="0" cellspacing="20" cellpadding="0" style="background: ${mainBackgroundColor}; max-width: 600px; margin: auto; border-radius: 10px;">
        <tr>
          <td align="center" style="padding: 10px 0px 0px 0px; font-size: 18px; font-family: Helvetica, Arial, sans-serif; color: ${textColor};">
            Please click below to reset your password
          </td>
        </tr>
        <tr>
          <td align="center" style="padding: 20px 0;">
            <table border="0" cellspacing="0" cellpadding="0">
              <tr>
                <td align="center" style="border-radius: 5px;" bgcolor="${buttonBackgroundColor}"><a href="${url}" target="_blank" style="font-size: 18px; font-family: Helvetica, Arial, sans-serif; color: ${buttonTextColor}; text-decoration: none; border-radius: 5px; padding: 10px 20px; border: 1px solid ${buttonBorderColor}; display: inline-block; font-weight: bold;">Reset Password</a></td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding: 0px 0px 10px 0px; font-size: 16px; line-height: 22px; font-family: Helvetica, Arial, sans-serif; color: ${textColor};">
            If you did not request this email you can safely ignore it.
          </td>
        </tr>
      </table>
    </body>
  `;
}
async function sendPasswordResetEmail(resetToken, to, baseUrl) {
  const frontendUrl = baseUrl || getBaseUrlForEmails();
  const info = await transport.sendMail({
    to,
    from: process.env.SMTP_FROM,
    subject: "Your password reset token!",
    html: passwordResetEmail({
      url: `${frontendUrl}/dashboard/reset?token=${resetToken}`
    })
  });
  if (process.env.MAIL_USER?.includes("ethereal.email")) {
    console.log(`\u{1F4E7} Message Sent!  Preview it at ${(0, import_nodemailer.getTestMessageUrl)(info)}`);
  }
}

// features/keystone/mcp-oauth/session.ts
async function resolveMcpAccessToken(context, token, listKey = "User") {
  try {
    const sudo = context.sudo();
    const record = await sudo.db.OAuthToken.findOne({ where: { token: digestToken(token) } });
    if (!record || record.tokenType !== "access_token" || record.isRevoked !== "false" || !record.userId || !record.expiresAt || new Date(record.expiresAt).getTime() <= Date.now()) {
      return void 0;
    }
    const app = await sudo.db.OAuthApp.findOne({ where: { clientId: record.clientId } });
    if (!app || app.status !== "active") return void 0;
    const mcp = {
      clientId: record.clientId,
      scopes: storedScopes(record.scopes),
      tokenId: String(record.id)
    };
    return { itemId: String(record.userId), listKey, mcp };
  } catch {
    return void 0;
  }
}
function withMcpBearerSessions(strategy, listKey = "User") {
  return {
    ...strategy,
    async get({ context }) {
      const token = bearerToken(context?.req?.headers?.authorization);
      if (isMcpAccessToken(token)) return resolveMcpAccessToken(context, token, listKey);
      return strategy.get({ context });
    }
  };
}

// features/keystone/index.ts
init_access();

// features/keystone/lib/keystonePrismaErrors.ts
var RAW_METHOD = /^\$(queryRaw|executeRaw|queryRawUnsafe|executeRawUnsafe|queryRawTyped|runCommandRaw)$/;
var clients = /* @__PURE__ */ new WeakMap();
var delegates = /* @__PURE__ */ new WeakMap();
function isKeystonePrismaError(value) {
  return value instanceof Error && value.extensions?.code === "KS_PRISMA_ERROR";
}
function rethrowKeystonePrismaError(value) {
  if (!isKeystonePrismaError(value)) return value;
  const prisma = value.extensions.prisma ?? {};
  throw Object.assign(value, { code: prisma.code, meta: prisma.meta, clientVersion: prisma.clientVersion });
}
function throwing(result) {
  if (!result || typeof result.then !== "function") return rethrowKeystonePrismaError(result);
  const settled = () => result.then(rethrowKeystonePrismaError);
  return new Proxy(result, {
    get(target, key) {
      if (key === "then") return (ok, fail) => settled().then(ok, fail);
      if (key === "catch") return (fail) => settled().catch(fail);
      if (key === "finally") return (done) => settled().finally(done);
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    }
  });
}
function throwingDelegate(delegate) {
  const cached = delegates.get(delegate);
  if (cached) return cached;
  const wrapped = new Proxy(delegate, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? (...args) => throwing(value.apply(target, args)) : value;
    }
  });
  delegates.set(delegate, wrapped);
  return wrapped;
}
function throwKeystonePrismaErrors(client) {
  const cached = clients.get(client);
  if (cached) return cached;
  const wrapped = new Proxy(client, {
    get(target, key) {
      const value = Reflect.get(target, key, target);
      if (key === "$transaction" && typeof value === "function") {
        return (work, ...options2) => {
          if (typeof work === "function") return value.call(target, (tx2) => work(throwKeystonePrismaErrors(tx2)), ...options2);
          return Promise.resolve(value.call(target, work, ...options2)).then((results) => Array.isArray(results) ? results.map(rethrowKeystonePrismaError) : results);
        };
      }
      if (key === "$extends" && typeof value === "function") return (...args) => throwKeystonePrismaErrors(value.apply(target, args));
      if (typeof key === "string" && RAW_METHOD.test(key) && typeof value === "function") return (...args) => throwing(value.apply(target, args));
      if (typeof value === "function") return value.bind(target);
      if (typeof key === "string" && !key.startsWith("$") && value && typeof value === "object" && typeof value.findFirst === "function") return throwingDelegate(value);
      return value;
    }
  });
  clients.set(client, wrapped);
  return wrapped;
}

// features/keystone/lib/storage.ts
var import_node_fs = require("node:fs");
var import_node_path = __toESM(require("node:path"));
var LOCAL_UPLOAD_ROOT = import_node_path.default.resolve(process.env.UPLOAD_DIR || import_node_path.default.join(process.cwd(), ".runtime", "uploads"));
function s3Configured(env = process.env) {
  return Boolean(env.S3_BUCKET_NAME && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY);
}
function forcePathStyle(endpoint) {
  let hostname = "";
  try {
    hostname = endpoint ? new URL(endpoint).hostname : "";
  } catch {
  }
  return !(hostname === "storageapi.dev" || hostname.endsWith(".storageapi.dev"));
}
function s3(type, folder, expiry) {
  const endpoint = process.env.S3_ENDPOINT || void 0;
  return {
    kind: "s3",
    type,
    bucketName: process.env.S3_BUCKET_NAME,
    region: process.env.S3_REGION || "auto",
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    ...endpoint ? { endpoint, forcePathStyle: forcePathStyle(endpoint) } : {},
    pathPrefix: `${folder}/`,
    signed: { expiry }
  };
}
function local(type, folder) {
  const storagePath = import_node_path.default.join(LOCAL_UPLOAD_ROOT, folder);
  (0, import_node_fs.mkdirSync)(storagePath, { recursive: true });
  return { kind: "local", type, storagePath, serverRoute: null, generateUrl: (file3) => `/api/uploads/${folder}${file3}` };
}
function storageConfig() {
  const make = (type, folder, expiry) => s3Configured() ? s3(type, folder, expiry) : local(type, folder);
  return {
    biogas_images: make("image", "images", 3600),
    biogas_files: make("file", "files", 3600),
    biogas_private_images: make("image", "private-images", 300),
    biogas_private_files: make("file", "private-files", 300)
  };
}

// features/keystone/index.ts
var databaseURL = process.env.DATABASE_URL || "postgres://localhost:5432/openfront_biogas";
var sessionConfig = {
  maxAge: 60 * 60 * 24 * 30,
  secret: process.env.SESSION_SECRET || "this secret should only be used in development"
};
var roleFields = ["id", "name", "discountLimitPercent", ...permissionNames].join("\n      ");
var { withAuth } = (0, import_auth.createAuth)({
  listKey: "User",
  identityField: "email",
  secretField: "password",
  initFirstItem: {
    fields: ["name", "email", "password"],
    itemData: {
      role: {
        create: {
          name: "Owner",
          discountLimitPercent: "100",
          ...Object.fromEntries(permissionNames.map((name) => [name, true]))
        }
      }
    }
  },
  passwordResetLink: {
    async sendToken(args) {
      await sendPasswordResetEmail(args.token, args.identity);
    }
  },
  sessionData: `
    name
    email
    isActive
    customer { id }
    role {
      ${roleFields}
    }
  `
});
var keystone_default = withAuth(
  (0, import_core13.config)({
    db: { provider: "postgresql", url: databaseURL, extendPrismaClient: throwKeystonePrismaErrors },
    lists: models,
    storage: storageConfig(),
    ui: {
      isAccessAllowed: ({ session }) => session?.data?.isActive !== false && session?.data.role?.canAccessDashboard === true
    },
    session: withMcpBearerSessions((0, import_session.statelessSessions)(sessionConfig)),
    graphql: { extendGraphqlSchema }
  })
);

// keystone.ts
var keystone_default2 = keystone_default;
//# sourceMappingURL=config.js.map
