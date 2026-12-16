import test from 'node:test'
import assert from 'node:assert/strict'
import { setCartFulfilment } from './features/keystone/services/carts'
import { Codes } from './features/keystone/lib/errors'

function fixture() {
  const row = { id: 'cart', status: 'active', pickupBranchId: 'original' }
  const tx = {
    branch: { findUnique: async () => {
      // Checkout commits between token validation and the delayed save.
      row.status = 'converted'
      return { id: 'other', isActive: true }
    } },
    serviceArea: { findMany: async () => [{ id: 'area', postcodes: ['123'] }] },
    cart: {
      update: async ({ data }: any) => Object.assign(row, data),
      updateMany: async ({ where, data }: any) => {
        assert.deepEqual(where, { id: row.id, status: 'active' })
        if (row.status !== where.status) return { count: 0 }
        Object.assign(row, data)
        return { count: 1 }
      }
    }
  }
  return { row, save: (input: Parameters<typeof setCartFulfilment>[2]) =>
    setCartFulfilment(tx as never, row.id, input) }
}

test('converted cart rejects delayed pickup change', async () => {
  const { row, save } = fixture()
  await assert.rejects(save({ fulfilment: 'pickup', pickupBranchId: 'other' }), { code: Codes.STALE_STATE })
  assert.equal(row.status, 'converted')
  assert.equal(row.pickupBranchId, 'original')
})
test('postcode alone cannot route a delivery', async () => {
  const { row, save } = fixture()
  await assert.rejects(save({ fulfilment: 'delivery', address: { postcode: '123', addressLine: ' ', directions: ' ' } }), { code: Codes.INVALID_INPUT })
  assert.equal(row.pickupBranchId, 'original')
})
for (const field of ['addressLine', 'directions']) {
  test('active delivery accepts ' + field, async () => {
    const { row, save } = fixture()
    await save({ fulfilment: 'delivery', address: { postcode: '123', [field]: 'North gate' } })
    assert.equal(Reflect.get(row, 'serviceAreaId'), 'area')
    assert.equal(row.pickupBranchId, null)
  })
}
