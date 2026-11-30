import { StyleSheet, Text, View } from 'react-native';
import { LoadingState } from '@/components/ui/LoadingState';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { colors } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import type { ContactMessageItem } from '@/interfaces/contact';
import { formatDateTimeBR } from '@/lib/formatters';

interface MessageHistoryCardProps {
  messages: ContactMessageItem[];
  isLoading?: boolean;
}

const SUBJECT_LABELS: Record<string, string> = {
  duvida: 'Dúvida',
  pedido: 'Sugestão',
  sugestao: 'Sugestão',
  reclamacao: 'Reclamação',
  parceria: 'Parcerias',
};

export function MessageHistoryCard({ messages, isLoading }: MessageHistoryCardProps) {
  return (
    <View style={[surfaces.card, styles.card]}>
      <SectionTitle title="Histórico de mensagens" />

      {isLoading ? (
        <LoadingState variant="messages" message="Carregando histórico..." />
      ) : messages.length === 0 ? (
        <Text style={typography.body}>
          Nenhuma mensagem enviada ainda. Envie uma mensagem no formulário acima!
        </Text>
      ) : (
        <View style={styles.list}>
          {messages.map((item) => {
            const sentAt = formatDateTimeBR(item.data_criacao);
            const answeredAt = item.data_resposta ? formatDateTimeBR(item.data_resposta) : null;
            const subjectLabel =
              SUBJECT_LABELS[item.assunto.toLowerCase()] ?? item.assunto.toUpperCase();

            return (
              <View key={String(item.id_contato)} style={styles.item}>
                <View style={styles.itemHeader}>
                  <Text style={styles.subject}>{subjectLabel.toUpperCase()}</Text>
                  <Text style={[styles.status, item.respondido && styles.statusDone]}>
                    {item.respondido ? 'Respondido' : 'Enviado'}
                  </Text>
                </View>

                <Text style={styles.timestamp}>Enviado em {sentAt.full}</Text>

                <Text style={typography.body}>{item.mensagem}</Text>

                {item.resposta ? (
                  <View style={styles.replyBox}>
                    <Text style={styles.replyTitle}>Resposta Suki Doces</Text>
                    <Text style={styles.replyText}>{item.resposta}</Text>
                    {answeredAt ? (
                      <Text style={styles.replyTime}>Respondido em {answeredAt.full}</Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 16,
    marginHorizontal: 16,
    gap: 12,
  },
  list: {
    gap: 10,
  },
  item: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderPink,
    gap: 6,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subject: {
    fontWeight: '700',
    color: colors.pink,
    fontSize: 12,
  },
  status: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: '700',
  },
  statusDone: {
    color: colors.greenDark,
  },
  timestamp: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.muted,
  },
  replyBox: {
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderPink,
    gap: 3,
  },
  replyTitle: {
    color: colors.brandBrown,
    fontSize: 12,
    fontWeight: '800',
  },
  replyText: {
    color: colors.greenDark,
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '600',
  },
  replyTime: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
});
