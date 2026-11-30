import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { LoadingState } from '@/components/ui/LoadingState';
import { PageHeader } from '@/components/ui/PageHeader';
import { colors } from '@/constants/colors';
import { surfaces, typography } from '@/constants/theme';
import { useSession } from '@/hooks/useSession';
import { getRawImageUrl, isValidImageUri, normalizeImageUrl } from '@/lib/image';
import { pickProfileImage } from '@/lib/imagePicker';
import { authService } from '@/services/authService';
import { userService } from '@/services/userService';
import type { IconName } from '@/types/icon';

interface ProfileMenuItem {
  label: string;
  icon: IconName;
  route: string;
  authOnly?: boolean;
}

const MENU_ITEMS: ProfileMenuItem[] = [
  { label: 'Meus dados', icon: 'address', route: '/profile-edit', authOnly: true },
  { label: 'Meus Pedidos', icon: 'orders', route: '/orders', authOnly: true },
  { label: 'Fale Conosco', icon: 'mail', route: '/contact' },
  { label: 'Nossa História', icon: 'userData', route: '/history' },
  { label: 'Verificar E-mail', icon: 'security', route: '/verify-email', authOnly: true },
];

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const { user, isLoggedIn, restored } = useSession();

  const [avatarStage, setAvatarStage] = useState<'primary' | 'fallback' | 'failed'>('primary');
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    setAvatarStage('primary');
  }, [user?.foto_perfil]);

  useFocusEffect(
    useCallback(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }, []),
  );

  const handleLogout = async () => {
    await authService.logout();
  };

  const handleSelectPhoto = async (source: 'library' | 'camera') => {
    setPhotoModalOpen(false);
    try {
      const picked = await pickProfileImage(source);
      if (!picked) return;

      setUploadingPhoto(true);
      await userService.uploadProfilePhoto(picked);
      setAvatarStage('primary');
    } catch (err) {
      Alert.alert(
        'Foto de perfil',
        (err as Error).message || 'Não foi possível atualizar a foto de perfil.',
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAvatarPress = () => {
    if (!isLoggedIn || uploadingPhoto) return;
    if (Platform.OS === 'web') {
      void handleSelectPhoto('library');
      return;
    }
    setPhotoModalOpen(true);
  };

  if (!restored) {
    return <LoadingState variant="profile" safeTop />;
  }

  const visibleItems = MENU_ITEMS.filter((item) => !item.authOnly || isLoggedIn);

  const normalizedAvatar = normalizeImageUrl(user?.foto_perfil);
  const rawAvatar = getRawImageUrl(user?.foto_perfil);
  const activeAvatarUri =
    avatarStage === 'primary' ? normalizedAvatar : avatarStage === 'fallback' ? rawAvatar : '';
  const hasAvatar = avatarStage !== 'failed' && isValidImageUri(activeAvatarUri);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader title="Perfil" />

        <View style={[surfaces.card, styles.userCardWrap]}>
          <View style={styles.userCardRow}>
            <Pressable
              accessibilityRole={isLoggedIn ? 'button' : undefined}
              accessibilityLabel={isLoggedIn ? 'Alterar foto de perfil' : 'Avatar de visitante'}
              disabled={!isLoggedIn || uploadingPhoto}
              onPress={handleAvatarPress}
              style={({ pressed }) => [
                styles.avatarWrap,
                isLoggedIn && pressed && { opacity: 0.84, transform: [{ scale: 0.97 }] },
              ]}
            >
              <View style={styles.avatar}>
                {hasAvatar ? (
                  <Image
                    source={{ uri: activeAvatarUri }}
                    style={styles.avatarImg}
                    onError={() => {
                      if (
                        avatarStage === 'primary' &&
                        rawAvatar &&
                        rawAvatar !== normalizedAvatar
                      ) {
                        setAvatarStage('fallback');
                      } else {
                        setAvatarStage('failed');
                      }
                    }}
                  />
                ) : (
                  <Icon name="profile" size={28} color={colors.pink} />
                )}

                {uploadingPhoto ? (
                  <View style={styles.avatarLoading}>
                    <ActivityIndicator size="small" color={colors.white} />
                  </View>
                ) : null}
              </View>

              {isLoggedIn && !uploadingPhoto ? (
                <View style={styles.cameraBadge}>
                  <Icon name="camera" size={13} color={colors.white} />
                </View>
              ) : null}
            </Pressable>

            <View style={styles.userInfo}>
              <Text style={typography.cardTitle}>{user?.nome || 'Visitante'}</Text>
              <Text style={typography.caption}>
                {user?.email || 'Entre para acompanhar seus pedidos e sincronizar seu carrinho'}
              </Text>
              {isLoggedIn ? (
                <Pressable
                  disabled={uploadingPhoto}
                  onPress={handleAvatarPress}
                  hitSlop={6}
                  style={styles.changePhotoLink}
                >
                  <Text style={styles.changePhotoText}>
                    {uploadingPhoto ? 'Enviando foto...' : 'Alterar foto de perfil'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {!isLoggedIn && (
            <Button
              title="Entrar ou Cadastrar"
              variant="primary"
              size="md"
              fullWidth
              onPress={() => router.push('/login')}
            />
          )}
        </View>

        <View style={[surfaces.card, styles.group]}>
          {visibleItems.map((item, idx) => (
            <Pressable
              key={item.route}
              style={({ pressed }) => [
                styles.row,
                idx === visibleItems.length - 1 && styles.rowLast,
                pressed && styles.rowPressed,
              ]}
              onPress={() => router.push(item.route as never)}
            >
              <View style={styles.iconCircle}>
                <Icon name={item.icon} size={18} color={colors.pink} />
              </View>
              <Text style={styles.rowLabel}>{item.label}</Text>
              <Icon name="chevronRight" size={18} color={colors.muted} />
            </Pressable>
          ))}
        </View>

        {isLoggedIn && (
          <Button
            title="Sair da conta"
            icon="userDanger"
            variant="danger"
            size="lg"
            fullWidth
            onPress={handleLogout}
          />
        )}
      </ScrollView>

      {/* Bottom sheet para escolha da foto de perfil */}
      <Modal
        visible={photoModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPhotoModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setPhotoModalOpen(false)}
          />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <Text style={typography.pageTitle}>Foto de perfil</Text>
              <Button
                icon="close"
                iconSize={20}
                variant="neutral"
                size="sm"
                accessibilityLabel="Fechar"
                onPress={() => setPhotoModalOpen(false)}
              />
            </View>

            <Text style={typography.body}>
              Escolha uma imagem da galeria ou tire uma foto agora para personalizar sua conta.
            </Text>

            <View style={styles.modalButtons}>
              <Button
                title="Escolher da galeria"
                icon="camera"
                variant="primary"
                size="lg"
                fullWidth
                onPress={() => void handleSelectPhoto('library')}
              />
              <Button
                title="Tirar foto"
                icon="camera"
                variant="brown"
                size="lg"
                fullWidth
                onPress={() => void handleSelectPhoto('camera')}
              />
              <Button
                title="Cancelar"
                variant="neutral"
                size="md"
                fullWidth
                onPress={() => setPhotoModalOpen(false)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 120, gap: 16 },
  userCardWrap: {
    gap: 14,
  },
  userCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  userInfo: {
    flex: 1,
    gap: 2,
  },
  avatarWrap: {
    position: 'relative',
    width: 60,
    height: 60,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.pinkSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.borderPink,
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarLoading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(32, 22, 19, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.pink,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhotoLink: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  changePhotoText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.pinkDark,
  },
  group: {
    padding: 0,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderPink,
  },
  rowLast: { borderBottomWidth: 0 },
  rowPressed: { backgroundColor: colors.pinkSurface },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 999,
    backgroundColor: colors.pinkSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.brownDark },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(32, 22, 19, 0.42)',
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 14,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalButtons: {
    gap: 10,
    marginTop: 4,
  },
});
