'use client';

import { useEffect, useState } from 'react';
import { getLotteries, getStats, getAIPicks } from '@/lib/api';
import { TrendingUp, Clock, Info, Brain, Zap, Target } from 'lucide-react';

export default function StatsPage() {
  const [lotteries, setLotteries] = useState<any[]>([]);
  const [selectedLottery, setSelectedLottery] = useState('');
  const [stats, setStats] = useState<any[]>([]);
  const [aiPicks, setAiPicks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getLotteries().then(res => setLotteries(res.data));
  }, []);

  const handleFetchStats = async (name: string) => {
    setSelectedLottery(name);
    setLoading(true);
    try {
      const statsRes = await getStats(name);
      const aiRes = await getAIPicks(name);
      setStats(statsRes.data);
      setAiPicks(aiRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container">
      <h1 className="title">Motor de Análise Avançada</h1>
      
      <div className="glass-card shadow-premium" style={{ maxWidth: '500px', margin: '0 auto 2.5rem' }}>
        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Loteria para Análise</label>
        <select 
          className="glass-card" 
          style={{ width: '100%', padding: '0.9rem 1rem', background: 'var(--surface)', color: 'white', borderRadius: 'var(--radius-md)', border: '1px solid var(--glass-border)' }}
          value={selectedLottery}
          onChange={(e) => handleFetchStats(e.target.value)}
        >
          <option value="" disabled>Selecione uma loteria...</option>
          {lotteries.map(lot => (
            <option key={lot.id} value={lot.name}>{lot.name.toUpperCase()}</option>
          ))}
        </select>
      </div>

      {!selectedLottery ? (
        <div className="glass-card" style={{ textAlign: 'center' }}>
          <p>Selecione uma loteria para carregar o motor estatístico e de IA.</p>
        </div>
      ) : loading ? (
        <div style={{ textAlign: 'center', padding: '3rem' }}>
          <div className="loading-spinner"></div>
          <p style={{ marginTop: '1rem' }}>Sincronizando modelos matemáticos e de IA...</p>
        </div>
      ) : (
        <>
          {/* AI SUGGESTIONS SECTION */}
          {aiPicks.length > 0 && (
            <div className="glass-card" style={{ marginBottom: '2rem', border: '1px solid var(--primary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: 'var(--primary)' }}>
                <Brain />
                <h3>Sugestões do Motor de Previsão IA</h3>
              </div>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                {aiPicks.slice(0, 6).map((pick) => (
                  <div key={pick.id} className="glass-card" style={{ padding: '1rem', textAlign: 'center', minWidth: '100px', background: 'rgba(var(--primary-rgb), 0.1)' }}>
                    <div className={`ball ${selectedLottery}`} style={{ margin: '0 auto 0.5rem' }}>
                      {pick.number}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Confidence</div>
                    <div style={{ fontWeight: 'bold', color: 'var(--primary)' }}>{pick.advancedData?.aiScore}%</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
            <div className="glass-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: 'var(--secondary)' }}>
                <Target />
                <h3>Top 20 Probabilidade (Poisson)</h3>
              </div>
              
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                      <th style={{ padding: '0.8rem' }}>#</th>
                      <th style={{ padding: '0.8rem' }}>Prob. Próximo</th>
                      <th style={{ padding: '0.8rem' }}>Ciclo Médio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.slice(0, 15).map((stat) => (
                      <tr key={stat.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                        <td style={{ padding: '0.8rem' }}>
                          <div className={`ball ${selectedLottery}`} style={{ width: '28px', height: '28px', fontSize: '0.7rem' }}>
                            {stat.number}
                          </div>
                        </td>
                        <td style={{ padding: '0.8rem' }}>
                           <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                             <Zap size={14} color="var(--warning)" />
                             {stat.advancedData?.poissonProb || 0}%
                           </div>
                        </td>
                        <td style={{ padding: '0.8rem', color: 'var(--text-muted)' }}>
                          {stat.advancedData?.avgCycle || 0} draws
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="glass-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: 'var(--primary)' }}>
                <Clock />
                <h3>Atraso vs Volatilidade</h3>
              </div>
              
              {/* This section focus on numbers that are "due" based on their cycles */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                      <th style={{ padding: '0.8rem' }}>#</th>
                      <th style={{ padding: '0.8rem' }}>Atraso Atual</th>
                      <th style={{ padding: '0.8rem' }}>Est. Desvio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats
                      .sort((a, b) => (b.delay || 0) - (a.delay || 0))
                      .slice(0, 15)
                      .map((stat) => (
                      <tr key={stat.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                        <td style={{ padding: '0.8rem' }}>
                          <div className={`ball ${selectedLottery}`} style={{ width: '28px', height: '28px', fontSize: '0.7rem' }}>
                            {stat.number}
                          </div>
                        </td>
                        <td style={{ padding: '0.8rem' }}>
                          <span style={{ color: stat.delay > (stat.advancedData?.avgCycle || 0) ? 'var(--error)' : 'inherit' }}>
                            {stat.delay}
                          </span>
                        </td>
                        <td style={{ padding: '0.8rem', color: 'var(--text-muted)' }}>
                          ±{stat.advancedData?.cycleVolatility || 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
