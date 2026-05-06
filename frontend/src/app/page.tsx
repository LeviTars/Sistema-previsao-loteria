'use client';

import { useEffect, useState } from 'react';
import { getLotteries, getDraws, syncDraws } from '@/lib/api';
import { TrendingUp, Dices, History, RefreshCw, Trophy, AlertCircle, CheckCircle2, Search } from 'lucide-react';
import Link from 'next/link';

export default function Dashboard() {
  const [lotteries, setLotteries] = useState<any[]>([]);
  const [results, setResults] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState({ text: '', type: '' });
  const [searchTerm, setSearchTerm] = useState('');

  const loadData = async () => {
    try {
      const { data: lots } = await getLotteries();
      setLotteries(lots);

      const resMap: any = {};
      for (const lot of lots) {
        const { data: draws } = await getDraws(lot.name);
        if (draws.length > 0) {
          resMap[lot.name] = draws[0];
        }
      }
      setResults(resMap);
    } catch (err) {
      console.error('Failed to load dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage({ text: 'Sincronizando com a Caixa...', type: 'info' });
    try {
      await syncDraws();
      await loadData();
      setSyncMessage({ text: 'Resultados atualizados com sucesso!', type: 'success' });
      setTimeout(() => setSyncMessage({ text: '', type: '' }), 3000);
    } catch (err) {
      setSyncMessage({ text: 'Erro ao sincronizar. Tente novamente mais tarde.', type: 'error' });
    } finally {
      setSyncing(false);
    }
  };

  const MONTHS: Record<number, string> = {
    1: 'Janeiro', 2: 'Fevereiro', 3: 'Março', 4: 'Abril',
    5: 'Maio', 6: 'Junho', 7: 'Julho', 8: 'Agosto',
    9: 'Setembro', 10: 'Outubro', 11: 'Novembro', 12: 'Dezembro'
  };

  const renderExtraInfo = (name: string, details: any) => {
    if (!details) return null;
    const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '');

    if (slug === 'maismilionaria' && (details.listaTrevos || details.trevosSorteados)) {
      const trevos = details.listaTrevos || details.trevosSorteados;
      return (
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginLeft: '0.25rem' }}>
          {trevos.map((t: any, i: number) => (
            <div key={`trevo-${i}`} className="trevo" style={{ width: '32px', height: '32px', fontSize: '0.8rem' }}>{t}</div>
          ))}
        </div>
      );
    }

    if (slug === 'diadesorte' && (details.nomeTimeCoracaoMesSorte || details.nomeMesSorte)) {
      const monthLabel = details.nomeTimeCoracaoMesSorte || details.nomeMesSorte; 
      return (
        <span style={{ 
          fontSize: '0.75rem', 
          background: 'var(--accent)', 
          color: 'black', 
          padding: '0.2rem 0.6rem', 
          borderRadius: '10px', 
          fontWeight: '900',
          marginLeft: '0.5rem',
          textTransform: 'uppercase'
        }}>
          {monthLabel}
        </span>
      );
    }

    if (slug === 'timemania' && (details.nomeTimeCoracaoMesSorte || details.nomeTimeCoracao)) {
      const teamLabel = details.nomeTimeCoracaoMesSorte || details.nomeTimeCoracao;
      return (
        <span style={{ 
          fontSize: '0.75rem', 
          background: 'var(--primary)', 
          color: 'white', 
          padding: '0.2rem 0.6rem', 
          borderRadius: '10px', 
          fontWeight: '900',
          marginLeft: '0.5rem',
          textTransform: 'uppercase',
          boxShadow: '0 0 10px rgba(99, 102, 241, 0.3)'
        }}>
          {teamLabel}
        </span>
      );
    }

    return null;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const filteredLotteries = lotteries.filter(lot => 
    lot.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <main className="container animate-slide-up">
      <header style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
        <h1 className="title">Analise Loterias</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 'clamp(0.9rem, 2vw, 1.1rem)' }}>Estatísticas reais e geração de jogos otimizados</p>
      </header>

      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '1.5rem', 
        flexWrap: 'wrap', 
        gap: '1.5rem' 
      }}>
        <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: '800' }}>Últimos Resultados</h2>
        <div style={{ 
          display: 'flex', 
          gap: '1rem', 
          alignItems: 'center', 
          flex: '1 1 500px', 
          justifyContent: 'flex-end',
          flexWrap: 'wrap'
        }}>
          <div className="search-container" style={{ flex: '1 1 200px' }}>
            <Search className="search-icon" size={18} />
            <input 
              type="text" 
              placeholder="Buscar jogo..." 
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            onClick={handleSync} 
            className="btn btn-secondary" 
            disabled={syncing}
            style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', height: '52px' }}
          >
            <RefreshCw size={18} className={syncing ? 'animate-spin' : ''} />
            <span className="sync-text">{syncing ? 'Sincronizando...' : 'Atualizar'}</span>
            <style dangerouslySetInnerHTML={{ __html: `
              @media (max-width: 480px) { .sync-text { display: none; } }
            `}} />
          </button>
        </div>
      </div>

      {syncMessage.text && (
        <div className={`alert alert-${syncMessage.type} animate-pulse`} style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', borderRadius: '12px', background: 'rgba(255, 255, 255, 0.05)', border: `1px solid var(--${syncMessage.type})` }}>
          {syncMessage.type === 'error' ? <AlertCircle size={20} color="var(--error)" /> : <CheckCircle2 size={20} color="var(--success)" />}
          <span style={{ color: `var(--${syncMessage.type})`, fontWeight: '700' }}>{syncMessage.text}</span>
        </div>
      )}

      <div className="lottery-grid">
        {filteredLotteries.map((lot: any) => {
          const draw = results[lot.name];
          const formattedSlug = lot.name.toLowerCase().replace(/[^a-z0-9]/g, '');
          return (
            <div key={lot.id} className="glass-card lottery-card shadow-premium animate-fade-in">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 className="lottery-name">{lot.name.toUpperCase()}</h3>
                {draw?.isAccumulated && (
                  <span className="badge-accumulated">ACUMULOU!</span>
                )}
              </div>
              
              <div className="contest-info">
                {draw ? (
                  <>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      Concurso <strong>{draw.contestNumber}</strong>
                      <span style={{ opacity: 0.3 }}>|</span>
                      <span>{new Date(draw.drawDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</span>
                    </span>
                  </>
                ) : (
                  <>
                    <div className="skeleton skeleton-text" style={{ width: '40%' }}></div>
                    <div className="skeleton skeleton-text" style={{ width: '30%' }}></div>
                  </>
                )}
              </div>
 
              <div className="numbers-display">
                {draw ? (
                  (() => {
                    const slug = formattedSlug;
                    const len = draw.numbers.length;
                    console.log(`Rendering ${slug} with ${len} numbers:`, draw.numbers);
                    if (slug === 'duplasena' && len === 12) {
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%' }}>
                          <div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.4rem', fontWeight: 'bold' }}>1º SORTEIO</div>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                              {draw.numbers.slice(0, 6).map((n: number, idx: number) => (
                                <div key={`draw1-${n}-${idx}`} className={`ball ${formattedSlug}`}>{n.toString().padStart(2, '0')}</div>
                              ))}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '0.4rem', fontWeight: 'bold' }}>2º SORTEIO</div>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                              {draw.numbers.slice(6, 12).map((n: number, idx: number) => (
                                <div key={`draw2-${n}-${idx}`} className={`ball ${formattedSlug}`}>{n.toString().padStart(2, '0')}</div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <>
                        {draw.numbers.map((n: number, idx: number) => (
                          <div key={`${draw.id}-${n}-${idx}`} className={`ball ${formattedSlug}`}>{n.toString().padStart(2, '0')}</div>
                        ))}
                        {renderExtraInfo(lot.name, draw.details)}
                      </>
                    );
                  })()
                ) : (
                  Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="skeleton skeleton-circle"></div>
                  ))
                )}
              </div>
 
              <div className="card-footer">
                {draw ? (
                  draw.prizeValue > 0 && (
                    <div className="prize-box">
                      <Trophy size={20} color="var(--success)" />
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', opacity: 0.6 }}>Estimativa Próximo Concurso</span>
                        <span className="prize-amount">{formatCurrency(draw.prizeValue)}</span>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="prize-box skeleton" style={{ border: 'none', background: 'transparent' }}>
                    <div className="skeleton-circle" style={{ width: '20px', height: '20px' }}></div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
                      <div className="skeleton-text" style={{ width: '40%' }}></div>
                      <div className="skeleton-text" style={{ width: '70%' }}></div>
                    </div>
                  </div>
                )}
 
                <Link href={`/stats/${lot.name}`} className="btn btn-primary" style={{ width: '100%', padding: '1rem' }}>
                  Ver Análise Completa
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
