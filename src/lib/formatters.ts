/** Máscaras e formatadores alinhados ao ngx-mask do sukidoces-website (Angular). */

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** Equivalente ao mask="(00) 0000-0000||(00) 0 0000-0000" do Angular. */
export function formatPhone(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 3)} ${digits.slice(3, 7)}-${digits.slice(7, 11)}`;
}

/** Equivalente ao mask="000.000.000-00" do Angular. */
export function formatCpf(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

/** Equivalente ao mask="00000-000" do Angular. */
export function formatCep(value: string): string {
  const digits = onlyDigits(value).slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
}

/** Máscara de data brasileira DD/MM/AAAA. */
export function formatBirthDate(value: string): string {
  const digits = onlyDigits(value).slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

/** Converte data ISO (YYYY-MM-DD...) para DD/MM/AAAA. */
export function isoToBrDate(iso?: string | null): string {
  if (!iso) return '';
  const datePart = String(iso).split('T')[0];
  const parts = datePart.split('-');
  if (parts.length !== 3) return '';
  const [year, month, day] = parts;
  if (!year || !month || !day) return '';
  return `${day.padStart(2, '0')}/${month.padStart(2, '0')}/${year}`;
}

/** Converte DD/MM/AAAA validada para ISO (YYYY-MM-DDT00:00:00.000Z), ou null se inválida. */
export function brDateToIso(br: string): string | null {
  const digits = onlyDigits(br);
  if (digits.length !== 8) return null;
  const day = Number(digits.slice(0, 2));
  const month = Number(digits.slice(2, 4));
  const year = Number(digits.slice(4, 8));
  if (year < 1900 || year > new Date().getFullYear()) return null;
  if (month < 1 || month > 12) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date.toISOString();
}

/** Mantém apenas letras, acentos, espaços, hífen e apóstrofo no campo de nome. */
export function formatNameInput(value: string): string {
  return value.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\s'-]/g, '');
}

/** Normaliza e-mail enquanto digita (sem espaços e em minúsculas). */
export function formatEmailInput(value: string): string {
  return value.replace(/\s+/g, '').toLowerCase();
}

/** Mantém apenas 2 letras maiúsculas para UF (ex.: SP). */
export function formatUfInput(value: string): string {
  return value.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 2);
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

/** Validação oficial de dígitos verificadores de CPF (espelha o IsCpf do NestJS). */
export function isValidCpf(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
  let check = (sum * 10) % 11;
  if (check === 10) check = 0;
  if (check !== Number(digits[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
  check = (sum * 10) % 11;
  if (check === 10) check = 0;
  return check === Number(digits[10]);
}

export function formatDateTimeBR(iso?: string | null): {
  date: string;
  time: string;
  full: string;
} {
  if (!iso) return { date: '—', time: '—', full: '—' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: '—', time: '—', full: '—' };
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return { date, time, full: `${date} às ${time}` };
}
