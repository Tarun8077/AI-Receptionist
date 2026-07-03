import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Per-request tenant context, carried via AsyncLocalStorage so it flows
 * through awaits without threading `salonId` through every function call.
 *
 * Writers:
 *  - HTTP: auth middleware (Phase 4) wraps each request in runWithTenant()
 *    using the salonId from the verified JWT.
 *  - Voice: the call gateway (Phase 7) wraps each call session after
 *    resolving the dialled number to a salon.
 *
 * Reader: the tenant-scope Mongoose plugin (see plugins/tenant-scope.plugin.ts).
 */
export interface TenantContext {
  /** The Business._id this request/call is allowed to see. */
  salonId: string;
}

const storage = new AsyncLocalStorage<TenantContext>();

export function runWithTenant<T>(context: TenantContext, fn: () => T): T {
  return storage.run(context, fn);
}

export function getTenantContext(): TenantContext | undefined {
  return storage.getStore();
}

/** Use when tenant context is mandatory — throws instead of silently leaking cross-tenant data. */
export function requireTenantContext(): TenantContext {
  const ctx = storage.getStore();
  if (!ctx) {
    throw new Error(
      'Tenant context missing. Wrap this code path in runWithTenant(), or use withoutTenantScope() for platform-level queries.',
    );
  }
  return ctx;
}
