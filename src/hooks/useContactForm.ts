import { useState, useEffect, useCallback } from 'react';
import { defaultSubject } from '@/constants/contact';
import { useSession } from '@/hooks/useSession';
import type { ContactFormValues, ContactMessageItem } from '@/interfaces/contact';
import {
  formatEmailInput,
  formatNameInput,
  formatPhone,
  onlyDigits,
} from '@/lib/formatters';
import { validateContactForm } from '@/lib/validation';
import { sendContactMessage, getMyContactMessages } from '@/services/contactService';
import { userService } from '@/services/userService';

const initialValues: ContactFormValues = {
  name: '',
  phone: '',
  email: '',
  subject: defaultSubject,
  message: '',
};

export function useContactForm() {
  const { user, isLoggedIn } = useSession();
  const [values, setValues] = useState<ContactFormValues>(initialValues);
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Auto-preenchimento com dados do perfil (nome, e-mail e telefone formatado), como no Angular.
  useEffect(() => {
    if (!user) return;
    setValues((prev) => ({
      ...prev,
      name: prev.name || formatNameInput(user.nome || ''),
      email: prev.email || formatEmailInput(user.email || ''),
    }));

    if (user.nivel !== 'admin') {
      userService
        .getProfile()
        .then((profile) => {
          setValues((prev) => ({
            ...prev,
            name: prev.name || formatNameInput(profile.nome || ''),
            email: prev.email || formatEmailInput(profile.email || ''),
            phone: prev.phone || (profile.telefone ? formatPhone(profile.telefone) : ''),
          }));
        })
        .catch(() => undefined);
    }
  }, [user]);

  const loadMessages = useCallback(async () => {
    setIsLoading(true);
    const data = await getMyContactMessages();
    setMessages(data);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages, isLoggedIn]);

  function setField<K extends keyof ContactFormValues>(field: K, value: ContactFormValues[K]) {
    let formatted = value;
    if (typeof value === 'string') {
      if (field === 'name') formatted = formatNameInput(value) as ContactFormValues[K];
      else if (field === 'phone') formatted = formatPhone(value) as ContactFormValues[K];
      else if (field === 'email') formatted = formatEmailInput(value) as ContactFormValues[K];
    }

    setValues((current) => ({ ...current, [field]: formatted }));
    if (error) setError('');
    if (successMessage) setSuccessMessage('');
  }

  async function submit() {
    const validationError = validateContactForm(values);
    if (validationError) {
      setError(validationError);
      setSuccessMessage('');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      setSuccessMessage('');

      const payload: ContactFormValues = {
        ...values,
        name: values.name.trim(),
        email: formatEmailInput(values.email),
        phone: onlyDigits(values.phone),
        message: values.message.trim(),
      };

      const res = await sendContactMessage(payload);

      const novaMensagem: ContactMessageItem = {
        id_contato: res.id || Date.now(),
        nome: payload.name,
        telefone: values.phone,
        email: payload.email,
        assunto: payload.subject,
        mensagem: payload.message,
        data_criacao: new Date().toISOString(),
        data_resposta: null,
        respondido: false,
      };

      setMessages((prev) => [novaMensagem, ...prev]);
      setValues((prev) => ({
        ...initialValues,
        name: prev.name,
        email: prev.email,
        phone: prev.phone,
      }));
      setSuccessMessage(res.message || 'Mensagem recebida com sucesso!');
    } catch (err) {
      setError((err as Error).message || 'Erro ao enviar a mensagem. Verifique a conexão com a API.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    values,
    messages,
    isLoading,
    isSubmitting,
    error,
    successMessage,
    setField,
    submit,
  };
}
