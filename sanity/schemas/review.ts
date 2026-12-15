import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'review',
  title: 'Review',
  type: 'document',
  fields: [
    defineField({
      name: 'approved',
      title: 'Show on website',
      description: 'New reviews stay hidden until you switch this on and publish.',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({ name: 'product', type: 'reference', to: [{ type: 'product' }], validation: (R) => R.required() }),
    defineField({ name: 'rating', type: 'number', validation: (R) => R.required().integer().min(1).max(5) }),
    defineField({ name: 'reviewerName', title: 'Customer name', type: 'string', validation: (R) => R.required() }),
    defineField({ name: 'email', title: 'Customer email (not shown)', type: 'string' }),
    defineField({ name: 'title', type: 'string' }),
    defineField({ name: 'comment', title: 'Review', type: 'text', rows: 4, validation: (R) => R.required() }),
    defineField({ name: 'verified', title: 'Verified buyer', type: 'boolean', readOnly: true }),
    defineField({ name: 'createdAt', type: 'datetime', readOnly: true }),
  ],
  orderings: [{ title: 'Newest first', name: 'createdDesc', by: [{ field: 'createdAt', direction: 'desc' }] }],
  preview: {
    select: { name: 'reviewerName', rating: 'rating', product: 'product.name', approved: 'approved' },
    prepare: ({ name, rating, product, approved }) => ({
      title: `${'★'.repeat(rating ?? 0)}${'☆'.repeat(5 - (rating ?? 0))} ${name}`,
      subtitle: `${product ?? ''}${approved ? '' : ' · awaiting approval'}`,
    }),
  },
})
