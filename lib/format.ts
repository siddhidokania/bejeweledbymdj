export function formatINR(amount: number) {
  return '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })
}

export const CATEGORY_LABELS: Record<string, string> = {
  rings: 'Rings',
  necklaces: 'Necklaces',
  earrings: 'Earrings',
  bracelets: 'Bracelets',
  pendants: 'Pendants',
  anklets: 'Anklets',
  bangles: 'Bangles',
  chains: 'Chains',
  cufflinks: 'Cufflinks',
}

export const MAX_PER_ITEM = 10
