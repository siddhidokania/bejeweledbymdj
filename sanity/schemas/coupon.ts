import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'coupon',
  title: 'Coupon',
  type: 'document',
  fields: [
    defineField({
      name: 'code',
      title: 'Code',
      description: 'What customers type at checkout, e.g. WELCOME10. Letters and numbers only.',
      type: 'string',
      validation: (R) =>
        R.required()
          .regex(/^[A-Z0-9]{3,20}$/, { name: 'capital letters and numbers, 3–20 characters' })
          .custom(async (value, ctx) => {
            if (!value) return true
            const id = ctx.document?._id.replace(/^drafts\./, '')
            const client = ctx.getClient({ apiVersion: '2024-01-01' })
            const clash = await client.fetch(
              'count(*[_type == "coupon" && code == $code && !(_id in [$id, "drafts." + $id])])',
              { code: value, id },
            )
            return clash > 0 ? 'Another coupon already uses this code' : true
          }),
    }),
    defineField({ name: 'active', title: 'Active', type: 'boolean', initialValue: true }),
    defineField({
      name: 'type',
      title: 'Discount type',
      type: 'string',
      options: { list: [{ title: 'Percentage off', value: 'percent' }, { title: 'Fixed amount off (₹)', value: 'flat' }], layout: 'radio' },
      initialValue: 'percent',
      validation: (R) => R.required(),
    }),
    defineField({
      name: 'value',
      title: 'Discount value',
      description: 'For percentage, 10 means 10% off. For fixed, 200 means ₹200 off.',
      type: 'number',
      validation: (R) =>
        R.required()
          .positive()
          .custom((v, ctx) => ((ctx.document as { type?: string })?.type === 'percent' && (v ?? 0) > 90 ? 'Max 90%' : true)),
    }),
    defineField({ name: 'maxDiscount', title: 'Maximum discount (₹), optional', description: 'Caps percentage discounts.', type: 'number', validation: (R) => R.min(0) }),
    defineField({ name: 'minOrder', title: 'Minimum order value (₹), optional', type: 'number', validation: (R) => R.min(0) }),
    defineField({ name: 'startsAt', title: 'Starts (optional)', type: 'datetime' }),
    defineField({ name: 'expiresAt', title: 'Expires (optional)', type: 'datetime' }),
    defineField({ name: 'usageLimit', title: 'Total uses allowed (optional)', type: 'number', validation: (R) => R.integer().min(1) }),
    defineField({ name: 'onePerCustomer', title: 'Once per customer (by email)', type: 'boolean', initialValue: false }),
    defineField({ name: 'timesUsed', title: 'Times used', type: 'number', readOnly: true, initialValue: 0 }),
    defineField({ name: 'showOnSite', title: 'Show in the announcement bar', type: 'boolean', initialValue: false }),
  ],
  preview: {
    select: { code: 'code', type: 'type', value: 'value', active: 'active', used: 'timesUsed' },
    prepare: ({ code, type, value, active, used }) => ({
      title: code,
      subtitle: `${type === 'percent' ? `${value}% off` : `₹${value} off`} · used ${used ?? 0}× ${active === false ? '· INACTIVE' : ''}`,
    }),
  },
})
