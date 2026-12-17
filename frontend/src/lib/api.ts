import axios from 'axios';
import type { HistoryParams } from './types';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001',
  timeout: 15000,
});

export const getLotteries = () => api.get('/lotteries');
export const getDraws = (lottery: string) => api.get(`/draws/${lottery}`);
export const getStats = (lottery: string) => api.get(`/stats/${lottery}`);
export const getAIPicks = (lottery: string) => api.get(`/stats/${lottery}/ai-picks`);
export const generateBet = (lottery: string, quantity?: number, strategyId?: string) => 
  api.post('/generator/generate', { lottery, quantity, strategyId });
export const syncDraws = () => api.post('/draws/sync-all');
export const getHistory = (params?: HistoryParams) => api.get('/generator/history', { params });
export const clearHistory = () => api.delete('/generator/history');

export default api;
