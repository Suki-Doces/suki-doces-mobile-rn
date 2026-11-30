import { apiFetch } from './api';

export const BRAZILIAN_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export type BrazilianState = (typeof BRAZILIAN_STATES)[number];

export type ShippingZone =
  | 'DIADEMA'
  | 'SP_METRO'
  | 'SP_COUNTRYSIDE'
  | 'SOUTH_SOUTHEAST'
  | 'NORTH_NORTHEAST_MIDWEST';

export interface ShippingQuoteResponse {
  frete: number;
  frete_gratis: boolean;
  frete_padrao: number;
  frete_gratis_a_partir_de: number;
  zona: ShippingZone;
}

export interface ViaCepAddress {
  cep: string;
  logradouro: string;
  bairro: string;
  localidade: string;
  uf: string;
  erro?: boolean;
}

export const SHIPPING_ZONE_LABEL: Record<ShippingZone, string> = {
  DIADEMA: 'Diadema - SP',
  SP_METRO: 'São Paulo e ABC',
  SP_COUNTRYSIDE: 'Interior de SP',
  SOUTH_SOUTHEAST: 'Sul e Sudeste',
  NORTH_NORTHEAST_MIDWEST: 'Demais regiões',
};

export const shippingService = {
  async quote(
    subtotal: number,
    estado: string,
    cidade?: string,
  ): Promise<ShippingQuoteResponse> {
    return apiFetch<ShippingQuoteResponse>('/frete/calcular', {
      method: 'POST',
      anonymous: true,
      body: JSON.stringify({
        subtotal,
        estado: estado.trim().toUpperCase(),
        ...(cidade?.trim() ? { cidade: cidade.trim() } : {}),
      }),
    });
  },

  async lookupCep(rawCep: string): Promise<ViaCepAddress | null> {
    const digits = rawCep.replace(/\D/g, '');
    if (digits.length !== 8) return null;
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      if (!res.ok) return null;
      const data = (await res.json()) as ViaCepAddress;
      if (data.erro) return null;
      return data;
    } catch {
      return null;
    }
  },
};
