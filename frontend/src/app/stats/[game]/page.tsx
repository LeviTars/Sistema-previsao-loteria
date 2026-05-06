'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getStats, getDraws } from '@/lib/api';
import { TrendingUp, Clock, ArrowLeft, Dices, ChevronRight, Calculator, Calendar, Trophy, Users, MapPin } from 'lucide-react';
import Link from 'next/link';

export default function GameStatsPage() {
  const params = useParams();
  const router = useRouter();
  const game = params.game as string;
  
  const [stats, setStats] = useState<any[]>([]);
  const [draws, setDraws] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      if (!game) return;
      setLoading(true);
      try {
        const [statsRes, drawsRes] = await Promise.all([
          getStats(game),
          getDraws(game)
        ]);
        // Sort stats by frequency desc
        setStats(statsRes.data.sort((a: any, b: any) => b.frequency - a.frequency));
        setDraws(drawsRes.data);
      } catch (err) {
        console.error('Failed to load stats', err);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, [game]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  };

  const renderExtraInfo = (name: string, details: any) => {
    if (!details) return null;
    const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '');

    if (slug === 'maismilionaria' && (details.listaTrevos || details.trevosSorteados)) {
      const trevos = details.listaTrevos || details.trevosSorteados;
      return (
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginLeft: '0.25rem', marginTop: '1rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Trevos:</span>
          {trevos.map((t: any, i: number) => (
            <div key={`trevo-${i}`} className="trevo" style={{ width: '32px', height: '32px', fontSize: '0.8rem' }}>{t}</div>
          ))}
        </div>
      );
    }

    if (slug === 'diadesorte' && (details.nomeTimeCoracaoMesSorte || details.nomeMesSorte)) {
      const monthLabel = details.nomeTimeCoracaoMesSorte || details.nomeMesSorte; 
      return (
        <div style={{ marginTop: '1rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase', marginRight: '0.5rem' }}>Mês da Sorte:</span>
          <span style={{ 
            fontSize: '0.85rem', 
            background: 'var(--accent)', 
            color: 'black', 
            padding: '0.3rem 0.8rem', 
            borderRadius: '12px', 
            fontWeight: '900',
            textTransform: 'uppercase'
          }}>
            {monthLabel}
          </span>
        </div>
      );
    }

    if (slug === 'timemania' && (details.nomeTimeCoracaoMesSorte || details.nomeTimeCoracao)) {
      const teamLabel = details.nomeTimeCoracaoMesSorte || details.nomeTimeCoracao;
      return (
        <div style={{ marginTop: '1rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase', marginRight: '0.5rem' }}>Time do Coração:</span>
          <span style={{ 
            fontSize: '0.85rem', 
            background: 'var(--primary)', 
            color: 'white', 
            padding: '0.3rem 0.8rem', 
            borderRadius: '12px', 
            fontWeight: '900',
            textTransform: 'uppercase',
            boxShadow: '0 0 10px rgba(99, 102, 241, 0.3)'
          }}>
            {teamLabel}
          </span>
        </div>
      );
    }

    return null;
  };

  if (loading) {
    return (
      <main className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="ball" style={{ margin: '0 auto 1rem', animation: 'pulse 1.5s infinite' }}>?</div>
          <p style={{ color: 'var(--text-muted)' }}>Analisando milhões de combinações...</p>
        </div>
      </main>
    );
  }

  const latestDraw = draws[0];
  const details = latestDraw?.details;

  const topNumbers = stats.slice(0, 6);
  const coldNumbers = [...stats].sort((a, b) => a.frequency - b.frequency).slice(0, 6);
  const delayedNumbers = [...stats].sort((a, b) => b.delay - a.delay).slice(0, 6);

  return (
    <main className="container">
      <div style={{ marginBottom: '2rem' }}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '1rem' }}>
          <ArrowLeft size={16} /> Voltar para Dashboard
        </Link>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="title" style={{ textTransform: 'capitalize', marginBottom: '0.5rem' }}>Análise {game}</h1>
            <p style={{ color: 'var(--text-muted)' }}>Baseado nos últimos {draws.length} concursos processados</p>
          </div>
          <Link href={`/generator?lottery=${game}`} className="btn btn-primary">
            <Dices size={20} /> Gerar Jogo para {game}
          </Link>
        </div>
      </div>

      {latestDraw && (
        <section className="glass-card shadow-premium" style={{ marginBottom: '2rem', borderLeft: '4px solid var(--primary)' }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'flex-start', 
            flexWrap: 'wrap', 
            gap: '1.5rem', 
            marginBottom: '2rem' 
          }}>
            <div style={{ flex: '1 1 300px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                <Trophy size={20} style={{ color: 'var(--primary)' }} />
                <h2 style={{ margin: 0, fontSize: 'clamp(1.2rem, 3vw, 1.5rem)' }}>Último Resultado</h2>
                {latestDraw.isAccumulated && <span className="badge-accumulated">ACUMULADO!</span>}
              </div>
              <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                <span>Concurso <strong>{latestDraw.contestNumber}</strong></span>
                <span>Data: {new Date(latestDraw.drawDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</span>
              </div>
            </div>

            <div style={{ textAlign: 'left', minWidth: '200px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Prêmio Estimado</span>
              <span style={{ fontSize: 'clamp(1.5rem, 5vw, 2.2rem)', fontWeight: 900, color: 'var(--success)' }}>
                {formatCurrency(latestDraw.prizeValue || details?.valorEstimadoProximoConcurso || 0)}
              </span>
            </div>
          </div>

          <div className="numbers-display" style={{ marginBottom: '2.5rem', justifyContent: 'flex-start' }}>
            {(() => {
              const slug = game.toLowerCase().replace(/[^a-z0-9]/g, '');
              const len = latestDraw.numbers.length;
              console.log(`Rendering stats for ${slug} with ${len} numbers:`, latestDraw.numbers);
              if (slug === 'duplasena' && len === 12) {
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.6rem', fontWeight: 'bold', letterSpacing: '0.05em' }}>1º SORTEIO</div>
                      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        {latestDraw.numbers.slice(0, 6).map((n: number, idx: number) => (
                          <div key={`draw1-${n}-${idx}`} className={`ball ${slug}`} style={{ width: 'clamp(40px, 10vw, 55px)', height: 'clamp(40px, 10vw, 55px)', fontSize: 'clamp(0.9rem, 2.5vw, 1.25rem)' }}>{n.toString().padStart(2, '0')}</div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.6rem', fontWeight: 'bold', letterSpacing: '0.05em' }}>2º SORTEIO</div>
                      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        {latestDraw.numbers.slice(6, 12).map((n: number, idx: number) => (
                          <div key={`draw2-${n}-${idx}`} className={`ball ${slug}`} style={{ width: 'clamp(40px, 10vw, 55px)', height: 'clamp(40px, 10vw, 55px)', fontSize: 'clamp(0.9rem, 2.5vw, 1.25rem)' }}>{n.toString().padStart(2, '0')}</div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <>
                  {latestDraw.numbers.map((n: number, idx: number) => (
                    <div key={`${latestDraw.id}-${n}-${idx}`} className={`ball ${slug}`} style={{ width: 'clamp(40px, 10vw, 55px)', height: 'clamp(40px, 10vw, 55px)', fontSize: 'clamp(0.9rem, 2.5vw, 1.25rem)' }}>
                      {n.toString().padStart(2, '0')}
                    </div>
                  ))}
                  {renderExtraInfo(game, details)}
                </>
              );
            })()}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
            {/* Rateio Table */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
                <Users size={18} />
                <h4 style={{ margin: 0, fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Premiação</h4>
              </div>
              <div className="table-container" style={{ margin: 0, background: 'rgba(255,255,255,0.02)' }}>
                {details?.listaRateioPremio ? (
                  <table style={{ minWidth: '100%', fontSize: '0.85rem' }}>
                    <tbody>
                      {details.listaRateioPremio.map((rateio: any, idx: number) => (
                        <tr key={idx}>
                          <td style={{ padding: '0.75rem', fontWeight: 'bold' }}>{rateio.descricaoFaixa}</td>
                          <td style={{ padding: '0.75rem', textAlign: 'center' }}>{rateio.numeroDeGanhadores} ganhadores</td>
                          <td style={{ padding: '0.75rem', textAlign: 'right', color: 'var(--success)', fontWeight: '700' }}>{formatCurrency(rateio.valorPremio)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p style={{ margin: 0, padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>Dados de rateio indisponíveis.</p>
                )}
              </div>
            </div>

            {/* Winners Cities */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
                <MapPin size={18} />
                <h4 style={{ margin: 0, fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Localidades</h4>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)', padding: '1rem', maxHeight: '250px', overflowY: 'auto', border: '1px solid var(--glass-border)' }}>
                {details?.listaMunicipioUFGanhadores && details.listaMunicipioUFGanhadores.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {details.listaMunicipioUFGanhadores.map((loc: any, idx: number) => (
                      <div key={idx} style={{ fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <span style={{ fontWeight: '500' }}>{loc.municipio} / {loc.uf}</span>
                        <span style={{ color: 'var(--primary)', fontWeight: 'bold' }}>{loc.ganhadores} apostas</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    {latestDraw.isAccumulated ? 'Acumulou! Nenhum ganhador principal.' : 'Sem informação de localidade.'}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
        {/* Hot Numbers Card */}
        <div className="glass-card" style={{ borderTop: '4px solid var(--secondary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', color: 'var(--secondary)' }}>
            <TrendingUp />
            <h3 style={{ margin: 0 }}>Números Quentes</h3>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {topNumbers.map((s) => (
              <div key={s.number} style={{ textAlign: 'center' }}>
                <div className={`ball ${game.toLowerCase().replace(/[^a-z0-9]/g, '')}`} style={{ marginBottom: '0.25rem' }}>{s.number.toString().padStart(2, '0')}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>{s.frequency}x</div>
              </div>
            ))}
          </div>
        </div>

        {/* Delayed Numbers Card */}
        <div className="glass-card" style={{ borderTop: '4px solid var(--accent)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem', color: 'var(--accent)' }}>
            <Clock />
            <h3 style={{ margin: 0 }}>Maiores Atrasos</h3>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {delayedNumbers.map((s) => (
              <div key={s.number} style={{ textAlign: 'center' }}>
                <div className={`ball ${game.toLowerCase().replace(/[^a-z0-9]/g, '')}`} style={{ marginBottom: '0.25rem', opacity: 0.8 }}>{s.number.toString().padStart(2, '0')}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--error)', fontWeight: 'bold' }}>{s.delay} conc.</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Stats Table */}
      <section className="glass-card" style={{ marginBottom: '3rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
          <Calculator style={{ color: 'var(--primary)' }} />
          <h3 style={{ margin: 0, fontSize: '1.5rem' }}>Estatísticas Detalhadas</h3>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Nº</th>
                <th>Frequência</th>
                <th>Atraso Atual</th>
                <th>Tendência</th>
                <th>Última Aparição</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((s) => (
                <tr key={s.number}>
                  <td>
                    <div className={`ball ${game.toLowerCase().replace(/[^a-z0-9]/g, '')}`} style={{ width: '36px', height: '36px', fontSize: '0.9rem' }}>{s.number}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <span style={{ fontWeight: '800', minWidth: '2.5rem' }}>{s.frequency}</span>
                      <div style={{ flex: 1, height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', maxWidth: '120px' }}>
                        <div style={{ 
                          height: '100%', 
                          width: `${(s.frequency / (stats[0]?.frequency || 1)) * 100}%`, 
                          background: 'linear-gradient(to right, var(--primary), var(--secondary))',
                          borderRadius: '3px'
                        }} />
                      </div>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontWeight: '600', color: s.delay > 10 ? 'var(--secondary)' : 'inherit' }}>
                      {s.delay === 0 ? 'Atual' : `${s.delay} concursos`}
                    </span>
                  </td>
                  <td>
                    {s.advancedData?.trendScore && (
                      <span style={{ 
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '20px',
                        fontSize: '0.85rem',
                        fontWeight: '700',
                        background: s.advancedData.trendScore > 1.2 ? 'rgba(16, 185, 129, 0.15)' : s.advancedData.trendScore < 0.8 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255,255,255,0.05)',
                        color: s.advancedData.trendScore > 1.2 ? 'var(--success)' : s.advancedData.trendScore < 0.8 ? 'var(--error)' : 'var(--text-muted)',
                      }}>
                        {s.advancedData.trendScore > 1.05 ? '↑' : s.advancedData.trendScore < 0.95 ? '↓' : '•'} 
                        {Math.abs((s.advancedData.trendScore - 1) * 100).toFixed(0)}%
                      </span>
                    )}
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {s.lastDrawnAt ? new Date(s.lastDrawnAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '---'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Last Results */}
      <section>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <Calendar style={{ color: 'var(--accent)' }} />
          <h3 style={{ margin: 0 }}>Histórico Recente</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {draws.slice(0, 5).map((draw) => (
            <div key={draw.id} className="glass-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem' }}>
              <div>
                <div style={{ fontWeight: 'bold' }}>Concurso {draw.contestNumber}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(draw.drawDate).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end', flex: 1, marginRight: '1rem' }}>
                {game.toLowerCase().replace(/[^a-z0-9]/g, '') === 'duplasena' && draw.numbers.length === 12 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', alignItems: 'flex-end' }}>
                    <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.6rem', opacity: 0.5, fontWeight: 'bold' }}>1º:</span>
                      {draw.numbers.slice(0, 6).map((n: number, i: number) => (
                        <div key={`h1-${i}`} className={`ball ${game}`} style={{ width: '24px', height: '24px', fontSize: '0.7rem' }}>{n.toString().padStart(2, '0')}</div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.6rem', opacity: 0.5, fontWeight: 'bold' }}>2º:</span>
                      {draw.numbers.slice(6, 12).map((n: number, i: number) => (
                        <div key={`h2-${i}`} className={`ball ${game}`} style={{ width: '24px', height: '24px', fontSize: '0.7rem' }}>{n.toString().padStart(2, '0')}</div>
                      ))}
                    </div>
                  </div>
                ) : (
                  draw.numbers.map((n: number) => (
                    <div key={n} className={`ball ${game}`} style={{ width: '30px', height: '30px', fontSize: '0.8rem' }}>{n.toString().padStart(2, '0')}</div>
                  ))
                )}
              </div>
              <ChevronRight size={20} style={{ color: 'var(--text-muted)' }} />
            </div>
          ))}
        </div>
      </section>

      <style jsx>{`
        .table-row:hover {
          background: rgba(255, 255, 255, 0.03);
        }
        @keyframes pulse {
          0% { transform: scale(1); opacity: 0.5; }
          50% { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(1); opacity: 0.5; }
        }
      `}</style>
    </main>
  );
}
