import axios, { AxiosInstance } from 'axios';
import { Injectable, Logger } from '@nestjs/common';

export interface CaixaResponse {
  acumulado: boolean;
  dataApuracao: string;
  dataProximoConcurso: string;
  dezenasSorteadasOrdemSorteio: string[];
  listaDezenas: string[];
  listaDezenasSegundoSorteio?: string[];
  numero: number;
  tipoJogo: string;
  valorEstimadoProximoConcurso: number;
  listaRateioPremio: Array<{
    descricaoFaixa: string;
    faixa: number;
    numeroDeGanhadores: number;
    valorPremio: number;
  }>;
}

@Injectable()
export class CaixaClient {
  private readonly client: AxiosInstance;
  private readonly logger = new Logger(CaixaClient.name);

  constructor() {
    this.client = axios.create({
      baseURL: 'https://servicebus2.caixa.gov.br/portaldeloterias/api',
      timeout: 15000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.31 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.31',
      },
    });
  }

  async getLatestDraw(lottery: string): Promise<CaixaResponse> {
    const formattedName = lottery.toLowerCase().replace(/[^a-z0-9]/g, '');
    try {
      this.logger.log(`Fetching latest draw for ${formattedName} (Caixa API)`);
      const response = await this.client.get<CaixaResponse>(
        `/${formattedName}`,
      );
      return response.data;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Error fetching latest draw for ${formattedName}: ${message}`,
      );
      throw error;
    }
  }

  async getDrawByNumber(
    lottery: string,
    contest: number,
  ): Promise<CaixaResponse> {
    const formattedName = lottery.toLowerCase().replace(/[^a-z0-9]/g, '');
    try {
      this.logger.log(
        `Fetching draw ${contest} for ${formattedName} (Caixa API)`,
      );
      const response = await this.client.get<CaixaResponse>(
        `/${formattedName}/${contest}`,
      );
      return response.data;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Error fetching draw ${contest} for ${formattedName}: ${message}`,
      );
      throw error;
    }
  }
}
