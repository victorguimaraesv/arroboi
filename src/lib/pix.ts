import { PRICING_PLANS, type PricePlan } from '../data/sponsors';
import { supabase } from './supabase';

export type PixMode = 'production' | 'sandbox';
export type PixStatus = 'pending' | 'paid' | 'expired' | 'failed';

export interface PixCharge {
  id: string;
  planId: string;
  amountBrl: number;
  status: PixStatus;
  mode: PixMode;
  qrCode?: string;
  qrCodeBase64?: string;
  ticketUrl?: string;
  message?: string;
  expiresAt?: string;
}

export interface PixCheckoutInput {
  planId: string;
  lotId?: string;
  buyerName?: string;
  email?: string;
}

const localChargeId = () => `sandbox_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

function sandboxCharge(plan: PricePlan): PixCharge {
  return {
    id: localChargeId(),
    planId: plan.id,
    amountBrl: plan.amountBrl ?? 0,
    status: 'pending',
    mode: 'sandbox',
    qrCode: `ARROBOI-SANDBOX-${plan.id}-${Date.now()}`,
    message:
      'Modo sandbox/simulação: nenhuma cobrança real será feita. Configure Supabase + Mercado Pago para ativar o Pix de produção.',
  };
}

export async function createPixCharge(input: PixCheckoutInput): Promise<PixCharge> {
  const plan = PRICING_PLANS.find((item) => item.id === input.planId);
  if (!plan) throw new Error('Plano não encontrado.');
  if (plan.mode !== 'pix' || plan.amountBrl === null) {
    throw new Error('Este plano não usa checkout Pix.');
  }

  if (supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('pix-checkout', {
        body: {
          planId: plan.id,
          lotId: input.lotId ?? null,
          buyerName: input.buyerName ?? '',
          email: input.email ?? '',
        },
      });
      if (error) throw error;
      const result = data as Partial<PixCharge> | null;
      if (result?.id && result.mode === 'production') return result as PixCharge;
      if (result?.id && result.mode === 'sandbox') return result as PixCharge;
    } catch {
      /* sem função configurada: segue no sandbox explícito */
    }
  }

  return sandboxCharge(plan);
}

export async function getPixChargeStatus(id: string): Promise<PixStatus> {
  if (!supabase || id.startsWith('sandbox_')) return 'pending';
  try {
    const { data, error } = await supabase
      .from('pix_charges')
      .select('status')
      .eq('id', id)
      .single();
    if (error || !data) return 'pending';
    return data.status as PixStatus;
  } catch {
    return 'pending';
  }
}

export function planForPix(planId: string): PricePlan | undefined {
  return PRICING_PLANS.find((plan) => plan.id === planId);
}
