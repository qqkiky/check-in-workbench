export const AMOUNT_KEYS = ['1','2','3','+','4','5','6','-','7','8','9','del','.','0','C','=']

export function calculateAmount(expression: string): number | null {
  if (!/^-?\d+(?:\.\d{0,2})?(?:[+-]\d+(?:\.\d{0,2})?)*$/.test(expression)) return null
  const terms = expression.match(/[+-]?\d+(?:\.\d{0,2})?/g)!
  let cents = 0
  for (const term of terms) {
    const [whole, fraction=''] = term.replace(/^[+-]/,'').split('.')
    const value = Number(whole)*100 + Number(fraction.padEnd(2,'0'))
    if (!Number.isSafeInteger(value)) return null
    cents += term.startsWith('-') ? -value : value
    if (!Number.isSafeInteger(cents)) return null
  }
  return cents/100
}

export function pressAmountKey(expression: string, key: string): string {
  if (key === 'C') return ''
  if (key === 'del') return expression.slice(0,-1)
  if (key === '=') {
    const result = calculateAmount(expression)
    return result === null ? expression : String(result)
  }
  if (key === '+' || key === '-') {
    if (!expression) return expression
    return /[+-]$/.test(expression) ? expression.slice(0,-1)+key : expression+key
  }
  const current = expression.split(/[+-]/).pop() || ''
  if (key === '.') return current.includes('.') ? expression : expression+(current ? '.' : '0.')
  if (!/^\d$/.test(key) || (current.includes('.') && current.split('.')[1].length>=2)) return expression
  return current === '0' ? expression.slice(0,-1)+key : expression+key
}
