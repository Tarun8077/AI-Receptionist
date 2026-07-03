/**
 * Phase 3 smoke test: boots an in-memory MongoDB and proves the tenant-scope
 * plugin actually isolates tenants. Run with:  npx tsx scripts/smoke-db.ts
 * (Will become proper vitest suites in Phase 12.)
 */
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { runWithTenant } from '../src/db/tenant-context';
import { withoutTenantScope } from '../src/db/plugins/tenant-scope.plugin';
import { Business, Service, Customer } from '../src/db/models';

function assert(cond: boolean, label: string): void {
  if (!cond) {
    console.error(`✗ FAIL: ${label}`);
    process.exitCode = 1;
  } else {
    console.log(`✓ ${label}`);
  }
}

async function main() {
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());

  // Two tenants
  const [salonA, salonB] = await Business.create([
    { name: 'Salon A', ownerPhone: '+911111111111', email: 'a@test.in' },
    { name: 'Salon B', ownerPhone: '+912222222222', email: 'b@test.in' },
  ]);
  const idA = salonA._id.toString();
  const idB = salonB._id.toString();

  // 1. save() stamps salonId from context
  const svcA = await runWithTenant({ salonId: idA }, () =>
    Service.create({ name: 'Haircut', durationMinutes: 30, pricePaise: 29900 }),
  );
  assert(svcA.salonId === idA, 'save() auto-stamps salonId from tenant context');

  await runWithTenant({ salonId: idB }, () =>
    Service.create({ name: 'Facial', durationMinutes: 60, pricePaise: 99900 }),
  );

  // NOTE: queries must be EXECUTED inside runWithTenant() (the plugin fails
  // closed otherwise) — hence .exec() on every query below.

  // 2. find() is scoped — tenant A never sees tenant B's rows
  const seenByA = await runWithTenant({ salonId: idA }, () => Service.find().exec());
  assert(seenByA.length === 1 && seenByA[0].name === 'Haircut', 'find() scoped to tenant A');

  // 3. Spoofed cross-tenant filter cannot widen results
  const spoofed = await runWithTenant({ salonId: idA }, () => Service.find({ salonId: idB }).exec());
  assert(spoofed.length === 0, 'explicit foreign salonId in filter returns nothing');

  // 4. Queries without context fail-safe? No — they see everything ONLY inside
  //    withoutTenantScope; plain no-context find has no salonId to inject, so
  //    platform code must opt in explicitly. Verify the escape hatch works:
  const all = await withoutTenantScope(() => Service.find().exec());
  assert(all.length === 2, 'withoutTenantScope() sees all tenants');

  // 5. updates/deletes are scoped
  const del = await runWithTenant({ salonId: idA }, () => Service.deleteMany({}).exec());
  assert(del.deletedCount === 1, 'deleteMany() only deletes own tenant rows');
  const remaining = await withoutTenantScope(() => Service.countDocuments().exec());
  assert(remaining === 1, "tenant B's row survived tenant A's deleteMany");

  // 6. aggregate() is scoped
  const agg = await runWithTenant({ salonId: idB }, () =>
    Service.aggregate<{ _id: null; n: number }>([{ $group: { _id: null, n: { $sum: 1 } } }]).exec(),
  );
  assert(agg[0]?.n === 1, 'aggregate() gets $match prepended');

  // 7. unique-per-tenant index: same phone allowed across salons, not within.
  // Index builds are async — wait for them, or the duplicate insert races the build.
  await Customer.init();
  await runWithTenant({ salonId: idA }, () => Customer.create({ phone: '+919999999999' }));
  await runWithTenant({ salonId: idB }, () => Customer.create({ phone: '+919999999999' }));
  let dupRejected = false;
  try {
    await runWithTenant({ salonId: idA }, () => Customer.create({ phone: '+919999999999' }));
  } catch {
    dupRejected = true;
  }
  assert(dupRejected, 'customer phone unique per salon, shared across salons');

  await mongoose.disconnect();
  await mongod.stop();
  console.log(process.exitCode ? '\nSMOKE FAILED' : '\nAll smoke checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
