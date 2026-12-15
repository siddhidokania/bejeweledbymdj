import { defineArrayMember, defineField, defineType } from 'sanity'

export const ORDER_STATUSES = [
  { title: 'Awaiting payment', value: 'awaiting_payment' },
  { title: 'Confirmed (to pack)', value: 'confirmed' },
  { title: 'Shipped', value: 'shipped' },
  { title: 'Delivered', value: 'delivered' },
  { title: 'Cancelled', value: 'cancelled' },
  { title: 'Needs attention', value: 'needs_attention' },
]

export default defineType({
  name: 'order',
  title: 'Order',
  type: 'document',
  fields: [
    defineField({ name: 'orderNumber', title: 'Order number', type: 'string', readOnly: true }),
    defineField({
      name: 'status',
      title: 'Status',
      description: 'Change to Shipped once the parcel is sent, and add the tracking details below.',
      type: 'string',
      options: { list: ORDER_STATUSES, layout: 'radio' },
    }),
    defineField({
      name: 'paymentMethod',
      title: 'Payment method',
      type: 'string',
      readOnly: true,
      options: {
        list: [
          { title: 'Online (Razorpay)', value: 'razorpay' },
          { title: 'Cash on Delivery', value: 'cod' },
        ],
      },
    }),
    defineField({
      name: 'paymentStatus',
      title: 'Payment status',
      type: 'string',
      options: {
        list: [
          { title: 'Pending', value: 'pending' },
          { title: 'Paid online', value: 'paid' },
          { title: 'Collect cash on delivery', value: 'cod' },
          { title: 'Cash collected', value: 'cod_collected' },
          { title: 'Failed / abandoned', value: 'failed' },
          { title: 'Refunded', value: 'refunded' },
        ],
      },
    }),
    defineField({ name: 'courier', title: 'Courier name', description: 'e.g. Delhivery, Blue Dart, India Post', type: 'string' }),
    defineField({ name: 'trackingNumber', title: 'Tracking number', type: 'string' }),
    defineField({ name: 'trackingUrl', title: 'Tracking link (optional)', type: 'url' }),
    defineField({ name: 'notes', title: 'Internal notes', type: 'text', rows: 3 }),
    defineField({
      name: 'customer',
      title: 'Customer',
      type: 'object',
      readOnly: true,
      fields: [
        defineField({ name: 'name', type: 'string' }),
        defineField({ name: 'email', type: 'string' }),
        defineField({ name: 'phone', type: 'string' }),
      ],
    }),
    defineField({
      name: 'shippingAddress',
      title: 'Shipping address',
      type: 'object',
      readOnly: true,
      fields: [
        defineField({ name: 'line1', title: 'Address line 1', type: 'string' }),
        defineField({ name: 'line2', title: 'Address line 2', type: 'string' }),
        defineField({ name: 'city', type: 'string' }),
        defineField({ name: 'state', type: 'string' }),
        defineField({ name: 'pincode', type: 'string' }),
      ],
    }),
    defineField({
      name: 'items',
      title: 'Items',
      type: 'array',
      readOnly: true,
      of: [
        defineArrayMember({
          type: 'object',
          name: 'orderItem',
          fields: [
            defineField({ name: 'product', type: 'reference', to: [{ type: 'product' }], weak: true }),
            defineField({ name: 'name', type: 'string' }),
            defineField({ name: 'size', type: 'string' }),
            defineField({ name: 'sizeKey', type: 'string', hidden: true }),
            defineField({ name: 'slug', type: 'string' }),
            defineField({ name: 'price', title: 'Unit price (₹)', type: 'number' }),
            defineField({ name: 'quantity', type: 'number' }),
            defineField({ name: 'productName', type: 'string', hidden: ({ parent }) => !(parent as { productName?: string })?.productName }),
            defineField({ name: 'priceAtOrder', type: 'number', hidden: ({ parent }) => (parent as { priceAtOrder?: number })?.priceAtOrder == null }),
          ],
          preview: {
            select: { name: 'name', quantity: 'quantity', price: 'price', size: 'size' },
            prepare: ({ name, quantity, price, size }) => ({ title: `${quantity} × ${name}${size ? ` (size ${size})` : ''}`, subtitle: `₹${price} each` }),
          },
        }),
      ],
    }),
    defineField({ name: 'subtotal', title: 'Subtotal (₹)', type: 'number', readOnly: true }),
    defineField({ name: 'shippingFee', title: 'Shipping (₹)', type: 'number', readOnly: true }),
    defineField({ name: 'codFee', title: 'COD fee (₹)', type: 'number', readOnly: true }),
    defineField({ name: 'couponCode', title: 'Coupon used', type: 'string', readOnly: true }),
    defineField({ name: 'couponId', type: 'string', hidden: true }),
    defineField({ name: 'discount', title: 'Discount (₹)', type: 'number', readOnly: true }),
    defineField({ name: 'giftWrap', title: 'Gift wrap', type: 'boolean', readOnly: true }),
    defineField({ name: 'giftWrapFee', title: 'Gift wrap fee (₹)', type: 'number', readOnly: true }),
    defineField({ name: 'giftMessage', title: 'Gift message (print on card)', type: 'text', rows: 3, readOnly: true }),
    defineField({ name: 'total', title: 'Total (₹)', type: 'number', readOnly: true }),
    defineField({ name: 'stockReserved', title: 'Stock taken from inventory', type: 'boolean', readOnly: true }),
    defineField({ name: 'emailSent', title: 'Confirmation email sent', type: 'boolean', readOnly: true }),
    defineField({ name: 'shippedEmailSent', title: 'Shipped email sent', type: 'boolean', readOnly: true }),
    defineField({ name: 'deliveredEmailSent', title: 'Delivered email sent', type: 'boolean', readOnly: true }),
    defineField({ name: 'razorpayOrderId', type: 'string', readOnly: true, hidden: ({ document }) => document?.paymentMethod !== 'razorpay' }),
    defineField({ name: 'razorpayPaymentId', type: 'string', readOnly: true, hidden: ({ document }) => document?.paymentMethod !== 'razorpay' }),
    defineField({ name: 'createdAt', title: 'Placed at', type: 'datetime', readOnly: true }),
    // Fields used by orders placed on the earlier version of the site.
    ...['orderStatus', 'courierName', 'internalNotes', 'deliveryNotes'].map((name) =>
      defineField({ name, type: 'string', readOnly: true, hidden: ({ document }) => !document?.[name] }),
    ),
    defineField({ name: 'totalAmount', title: 'Total (₹), earlier site', type: 'number', readOnly: true, hidden: ({ document }) => document?.totalAmount == null }),
  ],
  orderings: [{ title: 'Newest first', name: 'createdDesc', by: [{ field: 'createdAt', direction: 'desc' }] }],
  preview: {
    select: { orderNumber: 'orderNumber', name: 'customer.name', total: 'total', totalAmount: 'totalAmount', status: 'status', orderStatus: 'orderStatus', method: 'paymentMethod' },
    prepare({ orderNumber, name, total, totalAmount, status, orderStatus, method }) {
      const label = ORDER_STATUSES.find((s) => s.value === status)?.title ?? status ?? orderStatus
      return { title: `${orderNumber} · ${name ?? ''}`, subtitle: `₹${total ?? totalAmount} · ${method === 'cod' ? 'COD' : 'Online'} · ${label}` }
    },
  },
})
