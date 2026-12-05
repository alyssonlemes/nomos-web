import { AuthService } from './auth.service';

export interface Organization {
  id: number;
  name: string;
  document: string;
  legal_representative_name?: string | null;
  legal_representative_document?: string | null;
  plano?: string;
  plano_nome?: string;
  limite_usuarios?: number;
  limite_processos?: number;
  usuarios_em_uso?: number;
  processos_em_uso?: number;
  limite_acompanhamentos?: number;
  acompanhamentos_em_uso?: number;
  created_at: string;
  updated_at: string | null;
}

interface CreateOrganizationRequest {
  name: string;
  document: string;
  legal_representative_name?: string;
  legal_representative_document?: string;
}

interface ErrorResponse {
  detail: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export class OrganizationService {
  /**
   * Criar nova organização
   */
  static async createOrganization(
    payload: CreateOrganizationRequest
  ): Promise<Organization> {
    try {
      const response = await AuthService.authenticatedFetch(
        `${API_BASE_URL}/api/v1/organizations`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const error: ErrorResponse = await response.json();
        throw new Error(error.detail || 'Erro ao criar organização');
      }

      const data = await response.json();
      
      // Atualizar dados do usuário no localStorage
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      user.organization_id = data.id;
      localStorage.setItem('user', JSON.stringify(user));

      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Erro de conexão com o servidor');
    }
  }

  /**
   * Buscar organização do usuário logado
   */
  static async getUserOrganization(): Promise<Organization> {
    try {
      const response = await AuthService.authenticatedFetch(
        `${API_BASE_URL}/api/v1/organizations`,
        { method: 'GET' }
      );

      if (!response.ok) {
        const error: ErrorResponse = await response.json();
        throw new Error(error.detail || 'Erro ao buscar organização');
      }

      return response.json() as Promise<Organization>;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Erro de conexão com o servidor');
    }
  }}
