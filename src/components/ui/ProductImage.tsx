import React, { useEffect, useState } from 'react';
import {
  Image,
  type ImageResizeMode,
  type ImageStyle,
  type StyleProp,
} from 'react-native';
import { CandyPlaceholderIcon } from '@/components/home/CandyPlaceholderIcon';
import { getRawImageUrl, isValidImageUri, normalizeImageUrl } from '@/lib/image';

interface ProductImageProps {
  uri?: string | null;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  placeholderSize?: number;
  placeholderColor?: string;
}

/**
 * Renderiza a imagem do produto tentando primeiro a URL otimizada (compatível com Android/iOS)
 * e, se falhar, tenta a URL original antes de exibir o ícone de rosquinha.
 */
export function ProductImage({
  uri,
  style,
  resizeMode = 'cover',
  placeholderSize = 44,
  placeholderColor = '#7c7074',
}: ProductImageProps) {
  const normalized = normalizeImageUrl(uri);
  const raw = getRawImageUrl(uri);

  const [stage, setStage] = useState<'primary' | 'fallback' | 'failed'>('primary');

  useEffect(() => {
    setStage('primary');
  }, [uri]);

  const activeUri = stage === 'primary' ? normalized : stage === 'fallback' ? raw : '';

  if (stage === 'failed' || !isValidImageUri(activeUri)) {
    return <CandyPlaceholderIcon size={placeholderSize} color={placeholderColor} />;
  }

  return (
    <Image
      source={{ uri: activeUri }}
      style={style}
      resizeMode={resizeMode}
      onError={() => {
        if (stage === 'primary' && raw && raw !== normalized) {
          setStage('fallback');
        } else {
          setStage('failed');
        }
      }}
    />
  );
}
