import { AsyncLocalStorage } from 'node:async_hooks';
import type { Schema, Query } from 'mongoose';
import { getTenantContext } from '../tenant-context';

/**
 * Tenant isolation by construction (ARCHITECTURE.md D2).
 *
 * Applied to every tenant-owned schema. It:
 *  1. adds an indexed, required `salonId` field,
 *  2. injects `salonId` into every query's filter from the active tenant
 *     context (find/update/delete/count/exists/distinct/findOneAnd*),
 *  3. stamps `salonId` onto new documents at save time,
 *  4. prepends a `$match: { salonId }` stage to aggregations.
 *
 * A route handler that forgets to filter by tenant is therefore still safe —
 * the filter is applied below it. Platform-level code (superadmin, cron)
 * escapes explicitly via `withoutTenantScope()`, never implicitly.
 */

const bypass = new AsyncLocalStorage<boolean>();

/** Explicit escape hatch for superadmin/cron code paths. Loud in the code, greppable. */
export function withoutTenantScope<T>(fn: () => T): T {
  return bypass.run(true, fn);
}

/**
 * FAIL CLOSED: a tenant-scoped model touched with no tenant context and no
 * explicit bypass is a bug — we throw rather than silently return (or
 * modify!) every tenant's data. NOTE: queries must be EXECUTED (awaited)
 * inside runWithTenant(); returning an unexecuted Query out of the context
 * and awaiting it later loses the store — this throw is what catches that.
 */
function resolveSalonId(): string | undefined {
  if (bypass.getStore()) return undefined;
  const ctx = getTenantContext();
  if (!ctx) {
    throw new Error(
      'Tenant-scoped model used outside a tenant context. Await the query inside runWithTenant(), or use withoutTenantScope() for platform-level access.',
    );
  }
  return ctx.salonId;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function scopeQuery(this: Query<any, any>) {
  const salonId = resolveSalonId();
  if (salonId) {
    const filter = this.getFilter();
    if ('salonId' in filter && filter.salonId !== salonId) {
      // Caller supplied their own salonId condition. where() would OVERWRITE
      // a same-key condition, so combine with $and instead: both the caller's
      // condition and the context tenant must hold — a spoofed foreign id
      // yields the empty set rather than redirecting the query.
      this.setQuery({ $and: [filter, { salonId }] });
    } else {
      this.where({ salonId });
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function tenantScopePlugin(schema: Schema<any>) {
  schema.add({
    salonId: {
      type: String,
      required: true,
      index: true,
      immutable: true, // a document can never migrate between tenants
    },
  });

  schema.pre(
    ['find', 'findOne', 'countDocuments', 'distinct', 'updateOne', 'updateMany', 'deleteOne', 'deleteMany', 'findOneAndUpdate', 'findOneAndDelete', 'replaceOne'],
    scopeQuery,
  );

  // pre('validate'), not pre('save'): validation runs before save hooks, and
  // salonId is `required` — stamping it any later fails validation.
  schema.pre('validate', function () {
    if (!this.get('salonId')) {
      const salonId = resolveSalonId();
      if (salonId) this.set('salonId', salonId);
    }
  });

  schema.pre('insertMany', function (docs: Array<Record<string, unknown>>) {
    const salonId = resolveSalonId();
    if (salonId) {
      for (const doc of docs) {
        if (!doc.salonId) doc.salonId = salonId;
      }
    }
  });

  schema.pre('aggregate', function () {
    const salonId = resolveSalonId();
    if (salonId) {
      this.pipeline().unshift({ $match: { salonId } });
    }
  });
}
