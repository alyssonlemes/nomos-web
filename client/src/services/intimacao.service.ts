import { AuthService } from './auth.service';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const BASE = `${API_BASE_URL}/api/v1/intimacoes`;

export interface OabAdvogado {
  id: number;
  numero: string;
  uf: string;
  buscado_ate: string | null;
  created_at: string | null;
}

export interface Intimacao {
  id: number;
  user_id: number | null;
  legal_action_id: number | null;
  numero_processo: string;
  numero_processo_mascara: string | null;
  sigla_tribunal: string | null;
  tipo_comunicacao: string | null;
  tipo_documento: string | null;
  nome_orgao: string | null;
  nome_classe: string | null;
  data_disponibilizacao: string;
  texto: string;
  link: string | null;
  dias_prazo: number | null;
  data_vencimento: string | null;
  prazo_status: 'aberto' | 'conferir' | 'nenhum' | string;
  descartada_em: string | null;
  created_at: string | null;
}

export type SituacaoIntimacao = 'a_vincular' | 'vinculadas' | 'descartadas' | 'todas';

export interface IntimacaoLista {
  total: number;
  a_vincular: number;
  intimacoes: Intimacao[];
}

export const UFS_OAB = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA',
  'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO',
];

async function lerResposta<T>(response: Response, padrao: string): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || error.message || padrao);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export function numeroDaIntimacao(item: Intimacao): string {
  return item.numero_processo_mascara || item.numero_processo;
}

export class IntimacaoService {
  static async listarOabs(): Promise<OabAdvogado[]> {
    const response = await AuthService.authenticatedFetch(`${BASE}/oabs`, { method: 'GET' });
    return lerResposta(response, 'Erro ao carregar as OABs');
  }

  static async cadastrarOab(numero: string, uf: string): Promise<OabAdvogado> {
    const response = await AuthService.authenticatedFetch(`${BASE}/oabs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ numero, uf }),
    });
    return lerResposta(response, 'Erro ao cadastrar a OAB');
  }

  static async removerOab(id: number): Promise<void> {
    const response = await AuthService.authenticatedFetch(`${BASE}/oabs/${id}`, { method: 'DELETE' });
    return lerResposta(response, 'Erro ao remover a OAB');
  }

  static async buscarAgora(): Promise<{ novas: number; oabs: number }> {
    const response = await AuthService.authenticatedFetch(`${BASE}/buscar`, { method: 'POST' });
    return lerResposta(response, 'Erro ao buscar as intimações');
  }

  static async listar(
    situacao: SituacaoIntimacao,
    skip = 0,
    limit = 10,
    search?: string,
  ): Promise<IntimacaoLista> {
    const params = new URLSearchParams({ situacao, skip: String(skip), limit: String(limit) });
    if (search) params.set('search', search);
    const response = await AuthService.authenticatedFetch(`${BASE}?${params.toString()}`, { method: 'GET' });
    return lerResposta(response, 'Erro ao carregar as intimações');
  }

  static async vincular(id: number): Promise<Intimacao> {
    const response = await AuthService.authenticatedFetch(`${BASE}/${id}/vincular`, { method: 'POST' });
    return lerResposta(response, 'Erro ao vincular a intimação');
  }

  static async descartar(id: number): Promise<Intimacao> {
    const response = await AuthService.authenticatedFetch(`${BASE}/${id}/descartar`, { method: 'POST' });
    return lerResposta(response, 'Erro ao descartar a intimação');
  }

  static async restaurar(id: number): Promise<Intimacao> {
    const response = await AuthService.authenticatedFetch(`${BASE}/${id}/restaurar`, { method: 'POST' });
    return lerResposta(response, 'Erro ao restaurar a intimação');
  }
}
