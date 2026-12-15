export const ORDER_STATUS_LABELS: Record<string, string> = {
  awaiting_payment: 'Awaiting payment',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  needs_attention: 'Processing',
}

export const ORDER_STEPS = ['confirmed', 'shipped', 'delivered'] as const
