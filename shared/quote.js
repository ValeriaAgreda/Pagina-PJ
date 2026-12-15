export const incoterms = ['exw', 'fca', 'fas', 'fob', 'cfr', 'cif', 'cpt', 'cip', 'dap', 'dpu', 'ddp'];

export const todayInBolivia = () => new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/La_Paz',
}).format(new Date());

export function normalizeField(key, raw) {
  const numeric = key === 'volume' || key === 'weight';
  if (typeof raw !== 'string' && !(numeric && typeof raw === 'number')) return '';
  const value = String(raw).normalize().trim().replace(/ +/g, ' ').toLowerCase();
  return numeric ? value.replace(',', '.') : value;
}

export function fieldError(key, value) {
  if (!value) return 'Completa este campo.';
  if (value.length > 200) return 'Usa hasta 200 caracteres.';
  switch (key) {
    case 'name':
    case 'origin':
    case 'destination':
    case 'cargoType':
      if (!/^\p{L}+(?: \p{L}+)*$/u.test(value)) return 'Usa solo letras y espacios.';
      break;
    case 'company':
      if (!/\p{L}/u.test(value) || !/^[\p{L}\p{N} &.,'’()/-]+$/u.test(value))
        return 'Escribe una razón social válida, por ejemplo, PJ Services S.R.L.';
      break;
    case 'phone':
      if (!/^\+?\d{7,15}$/.test(value)) return 'Ingresa de 7 a 15 dígitos. Puedes incluir + al inicio.';
      break;
    case 'email':
      if (value.indexOf('@') > 64 || !/^[a-z0-9!#$%&'*+/=?^_{|}~\x60-]+(?:\.[a-z0-9!#$%&'*+/=?^_{|}~\x60-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value))
        return 'Ingresa un correo válido, por ejemplo, nombre@empresa.com.';
      break;
    case 'incoterm':
      if (!incoterms.includes(value))
        return 'Elige un Incoterm de la lista.';
      break;
    case 'weight':
    case 'volume':
      if (!/^\d+(?:\.\d+)?$/.test(value) || Number(value) < 0.01)
        return 'Ingresa un número de al menos 0,01, sin unidades.';
      break;
    case 'estimatedDeliveryDate': {
      const date = new Date(value);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || isNaN(date) ||
          date.toISOString().slice(0, 10) !== value || value < todayInBolivia())
        return 'Elige hoy o una fecha posterior.';
      break;
    }
  }
  return '';
}
