export function normalizeCnic(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, char => String(char.charCodeAt(0) - (char.charCodeAt(0) >= 0x06f0 ? 0x06f0 : 0x0660))).replace(/[\s-]/g, '');
  return /^\d{13}$/.test(normalized) ? normalized : null;
}
