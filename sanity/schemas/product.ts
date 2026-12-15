import { defineArrayMember, defineField, defineType } from 'sanity'

export default defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Product Name',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Web address (slug)',
      description: 'Click "Generate" after typing the name.',
      type: 'slug',
      options: { source: 'name', maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'price',
      title: 'Price (₹)',
      type: 'number',
      validation: (Rule) => Rule.required().positive().precision(2),
    }),
    defineField({
      name: 'originalPrice',
      title: 'Original price / MRP (₹), optional',
      description: 'Fill this only for a sale. It is shown crossed out next to the price.',
      type: 'number',
      validation: (Rule) =>
        Rule.positive().custom((value, ctx) => {
          const price = (ctx.document as { price?: number } | undefined)?.price
          if (value && price && value <= price) return 'Original price must be higher than the price'
          return true
        }),
    }),
    defineField({
      name: 'stock',
      title: 'Stock (pieces available)',
      description:
        'Goes down automatically when a customer orders. To restock, type the new total and publish. At 0 the product shows as Sold Out. If you add sizes below, stock is set per size instead.',
      type: 'number',
      initialValue: 1,
      hidden: ({ document }) => Array.isArray(document?.sizes) && document.sizes.length > 0,
      validation: (Rule) =>
        Rule.custom((value, ctx) => {
          const sizes = (ctx.document as { sizes?: unknown[] } | undefined)?.sizes
          if (Array.isArray(sizes) && sizes.length > 0) return true
          if (typeof value !== 'number') return 'Enter how many pieces are available'
          if (value < 0 || !Number.isInteger(value)) return 'Stock must be a whole number, 0 or more'
          return true
        }),
    }),
    defineField({
      name: 'sizes',
      title: 'Sizes (optional)',
      description: 'For rings, bangles, chains etc. Add each size with its own stock. Leave empty for free-size pieces.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'sizeOption',
          fields: [
            defineField({ name: 'size', title: 'Size', description: 'e.g. 12, 2.6, 18 inch', type: 'string', validation: (R) => R.required() }),
            defineField({ name: 'stock', title: 'Stock', type: 'number', initialValue: 1, validation: (R) => R.required().integer().min(0) }),
          ],
          preview: {
            select: { size: 'size', stock: 'stock' },
            prepare: ({ size, stock }) => ({ title: `Size ${size}`, subtitle: stock > 0 ? `${stock} in stock` : 'SOLD OUT' }),
          },
        }),
      ],
    }),
    defineField({
      name: 'weight',
      title: 'Weight (grams)',
      type: 'number',
      validation: (Rule) => Rule.required().positive(),
    }),
    defineField({
      name: 'gender',
      title: 'Collection',
      type: 'string',
      options: {
        list: [
          { title: "Women's", value: 'women' },
          { title: "Men's", value: 'men' },
          { title: 'Unisex', value: 'unisex' },
        ],
        layout: 'radio',
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'subcategory',
      title: 'Category',
      type: 'string',
      options: {
        list: [
          { title: 'Rings', value: 'rings' },
          { title: 'Necklaces', value: 'necklaces' },
          { title: 'Earrings', value: 'earrings' },
          { title: 'Bracelets', value: 'bracelets' },
          { title: 'Pendants', value: 'pendants' },
          { title: 'Anklets', value: 'anklets' },
          { title: 'Bangles', value: 'bangles' },
          { title: 'Chains', value: 'chains' },
          { title: 'Cufflinks', value: 'cufflinks' },
        ],
        layout: 'radio',
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'images',
      title: 'Product Images',
      description: 'The first image is used on the shop page.',
      type: 'array',
      of: [{ type: 'image', options: { hotspot: true } }],
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'care',
      title: 'Care instructions (optional)',
      description: 'Leave empty to use the standard silver care text.',
      type: 'text',
      rows: 3,
    }),
    // Old yes/no field, replaced by the Stock number. Kept hidden so older products don't show a warning.
    defineField({ name: 'inStock', type: 'boolean', hidden: true }),
    defineField({
      name: 'badge',
      title: 'Product badge (optional)',
      type: 'string',
      options: {
        list: [
          { title: 'New Arrival', value: 'new' },
          { title: 'Bestseller', value: 'bestseller' },
          { title: 'Limited Edition', value: 'limited' },
          { title: 'Staff Pick', value: 'staffpick' },
        ],
        layout: 'radio',
      },
    }),
    defineField({
      name: 'featured',
      title: 'Featured on Homepage',
      type: 'boolean',
      initialValue: false,
    }),
  ],
  orderings: [
    { title: 'Newest first', name: 'createdDesc', by: [{ field: '_createdAt', direction: 'desc' }] },
    { title: 'Stock, lowest first', name: 'stockAsc', by: [{ field: 'stock', direction: 'asc' }] },
  ],
  preview: {
    select: { title: 'name', price: 'price', stock: 'stock', sizes: 'sizes', media: 'images.0' },
    prepare({ title, price, stock, sizes, media }) {
      const total = Array.isArray(sizes) && sizes.length ? sizes.reduce((n: number, s: { stock?: number }) => n + (s.stock ?? 0), 0) : stock
      const stockText = typeof total === 'number' ? (total > 0 ? `${total} in stock` : 'SOLD OUT') : 'stock not set'
      return { title, subtitle: `₹${price ?? '?'} · ${stockText}`, media }
    },
  },
})
