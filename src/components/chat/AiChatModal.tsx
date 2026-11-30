import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { colors } from '@/constants/colors';
import { formatDateTimeBR } from '@/lib/formatters';
import { aiChatStore } from '@/services/aiChatStore';
import { chatService, type GeminiHistoryEntry } from '@/services/chatService';
import {
  sukibotHistoryStore,
  WELCOME_MESSAGE,
  type SukiBotMessage,
} from '@/services/sukibotHistoryStore';

const LINK_REGEX = /\[([^\]]+)\]\(\/produtos\/(\d+)\)/g;

function extractProductLinks(text: string): { label: string; productId: string }[] {
  const seen = new Set<string>();
  const links: { label: string; productId: string }[] = [];
  let match: RegExpExecArray | null;
  const regex = new RegExp(LINK_REGEX.source, 'g');
  while ((match = regex.exec(text)) !== null) {
    if (!seen.has(match[2])) {
      seen.add(match[2]);
      links.push({ label: match[1], productId: match[2] });
    }
  }
  return links;
}

function formatBotText(raw: string): string {
  return raw
    .replace(LINK_REGEX, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/^\s*\*\s+/gm, '• ')
    .trim();
}

export function AiChatModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const open = useSyncExternalStore(aiChatStore.subscribe, aiChatStore.get, aiChatStore.get);
  const historyState = useSyncExternalStore(
    sukibotHistoryStore.subscribe,
    sukibotHistoryStore.get,
    sukibotHistoryStore.get,
  );
  const listRef = useRef<FlatList<SukiBotMessage>>(null);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (open) {
      void sukibotHistoryStore.load();
    } else {
      setShowHistory(false);
    }
  }, [open]);

  const activeConversation = useMemo(
    () => historyState.conversations.find((c) => c.id === historyState.activeId) ?? null,
    [historyState.conversations, historyState.activeId],
  );

  const messages = useMemo<SukiBotMessage[]>(() => {
    const saved = activeConversation?.messages ?? [];
    return [WELCOME_MESSAGE, ...saved];
  }, [activeConversation]);

  const scrollToBottom = () => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || sending) return;

    const existingMessages = activeConversation?.messages ?? [];
    const geminiHistory: GeminiHistoryEntry[] = existingMessages.map((m) => ({
      role: m.sender === 'user' ? 'user' : 'model',
      parts: [{ text: m.text }],
    }));

    const now = new Date().toISOString();
    sukibotHistoryStore.appendMessage({
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
      createdAt: now,
    });
    setInput('');
    setSending(true);
    scrollToBottom();

    try {
      const reply = await chatService.sendMessage(text, geminiHistory);
      sukibotHistoryStore.appendMessage({
        id: `b-${Date.now()}`,
        sender: 'bot',
        text: reply,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      sukibotHistoryStore.appendMessage({
        id: `e-${Date.now()}`,
        sender: 'bot',
        text:
          (err as Error).message ||
          'Não consegui falar com a SukiBot agora. Tente novamente em instantes.',
        createdAt: new Date().toISOString(),
      });
    } finally {
      setSending(false);
      scrollToBottom();
    }
  };

  return (
    <Modal
      visible={open}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => aiChatStore.close()}
    >
      <KeyboardAvoidingView
        style={styles.modal}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header marrom Suki Doces com histórico, nova conversa e fechar */}
        <View style={[styles.modalHeader, { paddingTop: Math.max(insets.top, 14) }]}>
          <View style={styles.headerLeft}>
            <View style={styles.botAvatar}>
              <Icon name="sukiBot" size={24} color={colors.brandBrown} />
            </View>
            <View style={styles.headerTextCol}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                SukiBot
              </Text>
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {showHistory ? 'Conversas anteriores' : 'Assistente Suki Doces'}
              </Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Conversas anteriores"
              hitSlop={8}
              onPress={() => setShowHistory((prev) => !prev)}
              style={({ pressed }) => [
                styles.headerActionBtn,
                showHistory && styles.headerActionBtnActive,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Icon name="history" size={19} color={colors.white} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Nova conversa"
              hitSlop={8}
              onPress={() => {
                sukibotHistoryStore.startNewConversation();
                setShowHistory(false);
              }}
              style={({ pressed }) => [styles.headerActionBtn, pressed && { opacity: 0.75 }]}
            >
              <Icon name="plus" size={19} color={colors.white} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Sair do SukiBot"
              hitSlop={8}
              onPress={() => aiChatStore.close()}
              style={({ pressed }) => [styles.headerActionBtn, pressed && { opacity: 0.75 }]}
            >
              <Icon name="close" size={20} color={colors.white} />
            </Pressable>
          </View>
        </View>

        {showHistory ? (
          <View style={styles.historyContainer}>
            <View style={styles.historyTopRow}>
              <Text style={styles.historyHeading}>
                Conversas salvas ({historyState.conversations.length})
              </Text>
              <Button
                title="Nova conversa"
                icon="plus"
                variant="primary"
                size="xs"
                onPress={() => {
                  sukibotHistoryStore.startNewConversation();
                  setShowHistory(false);
                }}
              />
            </View>

            <FlatList
              data={historyState.conversations}
              keyExtractor={(c) => c.id}
              contentContainerStyle={styles.historyList}
              ListEmptyComponent={
                <View style={styles.historyEmpty}>
                  <Icon name="history" size={38} color={colors.muted} />
                  <Text style={styles.historyEmptyTitle}>Nenhuma conversa salva ainda</Text>
                  <Text style={styles.historyEmptyText}>
                    Suas conversas com a SukiBot ficam salvas automaticamente aqui.
                  </Text>
                </View>
              }
              renderItem={({ item }) => {
                const isCurrent = item.id === historyState.activeId;
                const dt = formatDateTimeBR(item.updatedAt);
                const lastMsg = item.messages[item.messages.length - 1];

                return (
                  <Pressable
                    onPress={() => {
                      sukibotHistoryStore.selectConversation(item.id);
                      setShowHistory(false);
                    }}
                    style={({ pressed }) => [
                      styles.historyCard,
                      isCurrent && styles.historyCardActive,
                      pressed && { opacity: 0.88 },
                    ]}
                  >
                    <View style={styles.historyCardInfo}>
                      <Text style={styles.historyCardTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      {lastMsg ? (
                        <Text style={styles.historyCardPreview} numberOfLines={1}>
                          {formatBotText(lastMsg.text)}
                        </Text>
                      ) : null}
                      <Text style={styles.historyCardMeta}>
                        {dt.full} · {item.messages.length} msg
                      </Text>
                    </View>

                    <Button
                      icon="trash"
                      variant="danger"
                      size="xs"
                      accessibilityLabel="Excluir conversa"
                      onPress={() => sukibotHistoryStore.deleteConversation(item.id)}
                    />
                  </Pressable>
                );
              }}
            />
          </View>
        ) : (
          <>
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(m) => m.id}
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={scrollToBottom}
              renderItem={({ item }) => {
                const links = item.sender === 'bot' ? extractProductLinks(item.text) : [];
                const displayText =
                  item.sender === 'bot' ? formatBotText(item.text) : item.text;

                return (
                  <View
                    style={[
                      styles.bubble,
                      item.sender === 'user' ? styles.userBubble : styles.botBubble,
                    ]}
                  >
                    <Text style={item.sender === 'user' ? styles.userText : styles.botText}>
                      {displayText}
                    </Text>

                    {links.length > 0 && (
                      <View style={styles.linkChips}>
                        {links.map((link) => (
                          <Pressable
                            key={`${item.id}-${link.productId}`}
                            style={({ pressed }) => [
                              styles.productChip,
                              pressed && styles.productChipPressed,
                            ]}
                            onPress={() => {
                              aiChatStore.close();
                              router.push(`/product/${link.productId}`);
                            }}
                          >
                            <Text style={styles.productChipText} numberOfLines={1}>
                              {link.label}
                            </Text>
                            <Icon name="chevronRight" size={14} color={colors.pinkDark} />
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>
                );
              }}
              ListFooterComponent={
                sending ? (
                  <View style={[styles.bubble, styles.botBubble, styles.typingRow]}>
                    <ActivityIndicator size="small" color={colors.pink} />
                    <Text style={styles.botText}>Pensando...</Text>
                  </View>
                ) : null
              }
            />

            <View style={[styles.inputRow, { paddingBottom: Math.max(insets.bottom, 14) }]}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder="Pergunte sobre doces ou cupons..."
                placeholderTextColor={colors.muted}
                style={styles.input}
                onSubmitEditing={sendMessage}
                returnKeyType="send"
              />
              <Button
                icon="send"
                variant="primary"
                size="md"
                loading={sending}
                disabled={!input.trim()}
                accessibilityLabel="Enviar mensagem"
                onPress={sendMessage}
              />
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 14,
    backgroundColor: colors.brandBrown,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  botAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headerTextCol: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.white,
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.78)',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  headerActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActionBtnActive: {
    backgroundColor: colors.pink,
    borderColor: colors.white,
  },
  historyContainer: {
    flex: 1,
    paddingTop: 14,
  },
  historyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  historyHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.brownDark,
  },
  historyList: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 10,
  },
  historyEmpty: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 8,
  },
  historyEmptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brownDark,
  },
  historyEmptyText: {
    fontSize: 13.5,
    color: colors.muted,
    textAlign: 'center',
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderPink,
  },
  historyCardActive: {
    borderColor: colors.pink,
    backgroundColor: colors.pinkSurface,
  },
  historyCardInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  historyCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brownDark,
  },
  historyCardPreview: {
    fontSize: 12.5,
    color: colors.text,
  },
  historyCardMeta: {
    fontSize: 11,
    color: colors.muted,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: 14,
    paddingVertical: 16,
    gap: 10,
  },
  bubble: {
    maxWidth: '86%',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 18,
    gap: 10,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: colors.pink,
    borderBottomRightRadius: 4,
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderPink,
    borderBottomLeftRadius: 4,
    shadowColor: colors.brownDark,
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  userText: {
    color: colors.white,
    fontSize: 14,
    lineHeight: 20,
  },
  botText: {
    color: colors.brownDark,
    fontSize: 14,
    lineHeight: 20,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  linkChips: {
    gap: 6,
    width: '100%',
  },
  productChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.pinkSoft,
    borderWidth: 1,
    borderColor: colors.borderPink,
  },
  productChipPressed: {
    backgroundColor: '#f9d4e6',
  },
  productChipText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.pinkDark,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderPink,
  },
  input: {
    flex: 1,
    height: 44,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderPink,
    borderRadius: 999,
    paddingHorizontal: 16,
    fontSize: 14,
    color: colors.brownDark,
  },
});
