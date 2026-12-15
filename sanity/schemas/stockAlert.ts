import { defineField, defineType } from 'sanity'

export default defineType({
  name: 'stockAlert',
  title: 'Back-in-stock request',
  type: 'document',
  readOnly: true,
  fields: [
    defineField({ name: 'product', type: 'reference', to: [{ type: 'product' }], weak: true }),
    defineField({ name: 'sizeKey', type: 'string', hidden: true }),
    defineField({ name: 'size', type: 'string' }),
    defineField({ name: 'email', type: 'string' }),
    defineField({ name: 'notified', title: 'Email sent', type: 'boolean' }),
    defineField({ name: 'createdAt', type: 'datetime' }),
  ],
  preview: {
    select: { email: 'email', product: 'product.name', size: 'size', notified: 'notified' },
    prepare: ({ email, product, size, notified }) => ({
      title: `${product ?? 'Deleted product'}${size ? ` (size ${size})` : ''}`,
      subtitle: `${email}${notified ? ' · notified' : ' · waiting'}`,
    }),
  },
})
