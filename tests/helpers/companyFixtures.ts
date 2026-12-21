import bcrypt from 'bcryptjs'
import type { UnitOfWork } from '../../features/keystone/lib/unitOfWork'
import { randomToken } from '../../features/keystone/lib/sequence'
import { PRESETS } from '../../features/platform/onboarding/lib/presets'
import { STAFF } from '../../features/platform/onboarding/lib/content'

// Inventory and actors for the US state-machine suites only, never part of operational setup.
export async function prepareCompanyFixtures({ tx }: UnitOfWork) {
  const preset = PRESETS.US
  const company = preset.company
  const branchIds = await Promise.all(preset.branches.map(async b => (await tx.branch.findUniqueOrThrow({ where: { code: b.code } })).id))
  const warehouse = await tx.stockLocation.findFirstOrThrow({ where: { type: 'warehouse' } })
  const kits = [...preset.kits, preset.institutional]
  const productId = async (sku: string) => (await tx.product.findUniqueOrThrow({ where: { sku } })).id
  const kitIds = await Promise.all(kits.map(k => productId(k.sku)))
  const partIds: Record<string, string> = {}
  for (const sku of [...preset.parts.map(p => p.sku), ...kits.map(k => k.sku + '-R')]) partIds[sku] = await productId(sku)
  // Stock: warehouse and each branch.
  const locations = await tx.stockLocation.findMany({ where: { type: { in: ['warehouse', 'branch'] } } })
  for (const [sku, id] of Object.entries(partIds)) {
    const part = preset.parts.find(p => p.sku === sku)
    const qty = part ? part.stock : 12
    for (const loc of locations) {
      const lvl = await tx.stockLevel.findUnique({ where: { productId_locationId: { productId: id, locationId: loc.id } } })
      if (lvl) continue
      const onHand = loc.type === 'warehouse' ? qty : Math.ceil(qty / 4)
      await tx.stockLevel.create({ data: { productId: id, locationId: loc.id, onHand, reserved: 0, reorderPoint: Math.ceil(onHand / 5) } })
      await tx.stockMovement.create({ data: { type: 'receipt', quantity: onHand, productId: id, locationId: loc.id, refType: 'Onboarding', refId: 'opening', reason: 'Opening stock' } })
    }
  }
  // Serial numbers for kits in the warehouse.
  for (const [i, id] of kitIds.entries()) {
    const have = await tx.serializedUnit.count({ where: { productId: id } })
    const rows = Array.from({ length: Math.max(0, 6 - have) }, (_, k) => ({ serialNumber: `${kits[i].sku}-${String(2600 + have + k + 1).padStart(5, '0')}`, status: 'in_stock', productId: id, locationId: warehouse!.id }))
    if (rows.length) await tx.serializedUnit.createMany({ data: rows, skipDuplicates: true })
  }

  const prefixedEmail = (first: string, last: string, domain: string) => `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, '') + `@${domain}`
  const people = preset.people
  const staffDomain = company.email.split('@')[1] ?? 'example.com'
  for (const [i, s] of STAFF.entries()) {
    const first = people.first[(i * 3) % people.first.length]
    const last = people.last[(i * 5 + 2) % people.last.length]
    const email = prefixedEmail(first, last, staffDomain)
    if (await tx.user.findUnique({ where: { email } })) continue
    const user = await tx.user.create({ data: { name: `${first} ${last}`, email, phone: `${people.phonePrefix}${String(1000 + i).slice(-4)}`, password: await bcrypt.hash(randomToken(24), 10), roleId: (await tx.role.findUniqueOrThrow({ where: { name: s.role } })).id, branchId: branchIds[i % branchIds.length], onboardingStatus: 'completed' } })
    if (s.role === 'Technician') await tx.stockLocation.create({ data: { name: `${first}'s van`, type: 'van', technicianId: user.id, branchId: branchIds[i % branchIds.length] } })
  }
}
