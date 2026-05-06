import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3001', // Update this based on your backend port
});

export const getLotteries = () => api.get('/lotteries');
export const getDraws = (lottery: string) => api.get(`/draws/${lottery}`);
export const getStats = (lottery: string) => api.get(`/stats/${lottery}`);
export const getAIPicks = (lottery: string) => api.get(`/stats/${lottery}/ai-picks`);
export const generateBet = (lottery: string, quantity?: number, strategyId?: string) => 
  api.post('/generator/generate', { lottery, quantity, strategyId });
export const syncDraws = () => api.post('/draws/sync-all');
export const getHistory = (params?: any) => api.get('/generator/history', { params });
export const clearHistory = () => api.delete('/generator/history');

export default api;
