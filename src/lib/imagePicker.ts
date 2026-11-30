import { Platform } from 'react-native';

export interface PickedImage {
  uri: string;
  mimeType: string;
  fileName: string;
  webFile?: File;
}

function pickImageOnWeb(): Promise<PickedImage | null> {
  return new Promise((resolve) => {
    const doc = (globalThis as { document?: Document }).document;
    if (!doc) {
      resolve(null);
      return;
    }

    const input = doc.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';

    const cleanup = () => {
      if (input.parentNode) input.parentNode.removeChild(input);
    };

    input.onchange = () => {
      const file = input.files?.[0];
      cleanup();
      if (!file) {
        resolve(null);
        return;
      }
      const uri = URL.createObjectURL(file);
      resolve({
        uri,
        mimeType: file.type || 'image/jpeg',
        fileName: file.name || `perfil-${Date.now()}.jpg`,
        webFile: file,
      });
    };

    input.oncancel = () => {
      cleanup();
      resolve(null);
    };

    doc.body.appendChild(input);
    input.click();
  });
}

export async function pickProfileImage(
  source: 'library' | 'camera',
): Promise<PickedImage | null> {
  if (Platform.OS === 'web') {
    return pickImageOnWeb();
  }

  let ImagePicker: typeof import('expo-image-picker');
  try {
    ImagePicker = await import('expo-image-picker');
  } catch {
    throw new Error(
      'Instale o módulo de imagens executando "npx expo install expo-image-picker" e reinicie o app.',
    );
  }

  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Permita o acesso à câmera nas configurações para tirar uma foto.');
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.82,
    });
    if (result.canceled || !result.assets?.[0]) return null;
    const asset = result.assets[0];
    return {
      uri: asset.uri,
      mimeType: asset.mimeType || 'image/jpeg',
      fileName: asset.fileName || `perfil-${Date.now()}.jpg`,
    };
  }

  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Permita o acesso à galeria de fotos para escolher sua foto de perfil.');
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.82,
  });
  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  return {
    uri: asset.uri,
    mimeType: asset.mimeType || 'image/jpeg',
    fileName: asset.fileName || `perfil-${Date.now()}.jpg`,
  };
}
