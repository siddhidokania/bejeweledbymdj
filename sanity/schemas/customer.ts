import { defineArrayMember, defineField, defineType } from 'sanity'

export default defineType({
  name: 'customer',
  title: 'Customer',
  type: 'document',
  readOnly: true,
  fields: [
    defineField({ name: 'email', type: 'string' }),
    defineField({ name: 'name', type: 'string' }),
    defineField({ name: 'phone', type: 'string' }),
    defineField({
      name: 'addresses',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'address',
          fields: ['name', 'phone', 'line1', 'line2', 'city', 'state', 'pincode'].map((n) => defineField({ name: n, type: 'string' })),
          preview: { select: { title: 'line1', subtitle: 'city' } },
        }),
      ],
    }),
    defineField({ name: 'createdAt', title: 'Joined', type: 'datetime' }),
  ],
  preview: { select: { title: 'email', subtitle: 'name' } },
})
