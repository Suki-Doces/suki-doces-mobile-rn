import type { ContactFormValues } from '@/interfaces/contact';
import { isValidEmail, onlyDigits } from '@/lib/formatters';

/** Retorna a mensagem do primeiro erro encontrado, ou `null` se estiver tudo certo. */
export function validateContactForm({
  name,
  email,
  phone,
  message,
}: ContactFormValues): string | null {
  if (name.trim().length < 3) {
    return 'Informe seu nome completo (mínimo de 3 caracteres).';
  }
  const phoneDigits = onlyDigits(phone);
  if (phoneDigits.length < 10 || phoneDigits.length > 11) {
    return 'Informe um telefone válido com DDD (10 ou 11 dígitos).';
  }
  if (!isValidEmail(email)) {
    return 'Informe um e-mail válido.';
  }
  if (message.trim().length < 10) {
    return 'A mensagem precisa ter pelo menos 10 caracteres.';
  }
  return null;
}
