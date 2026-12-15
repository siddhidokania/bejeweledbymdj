/** Turns what the customer typed into GROQ prefix-match terms. */
export function searchTerm(q: string) {
  const words = q.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 5)
  return words.map((w) => `${w}*`)
}
