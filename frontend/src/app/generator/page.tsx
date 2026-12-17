'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getLotteries, generateBet } from '@/lib/api';
import type { GeneratedGame, Lottery } from '@/lib/types';
import axios from 'axios';
import { Dices, ShieldCheck, AlertCircle, TrendingUp } from 'lucide-react';

function GeneratorContent() {
  const searchParams = useSearchParams();
  const [lotteries, setLotteries] = useState<Lottery[]>([]);
  const [selectedLottery, setSelectedLottery] = useState(searchParams.get('lottery') || '');
  const [selectedQuantity, setSelectedQuantity] = useState(6);
  const [generatedGame, setGeneratedGame] = useState<GeneratedGame | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const activeLottery = lotteries.find(l => l.name === selectedLottery);

  useEffect(() => {
    getLotteries().then(res => setLotteries(res.data));
  }, []);

  useEffect(() => {
    if (activeLottery) {
      setSelectedQuantity(activeLottery.minNumbers);
    }
  }, [selectedLottery, activeLottery]);

  const MONTHS: Record<number, string> = {
    1: 'Janeiro', 2: 'Fevereiro', 3: 'Março', 4: 'Abril',
    5: 'Maio', 6: 'Junho', 7: 'Julho', 8: 'Agosto',
    9: 'Setembro', 10: 'Outubro', 11: 'Novembro', 12: 'Dezembro'
  };

  const handleGenerate = async () => {
    if (!selectedLottery) return;
    setLoading(true);
    setGeneratedGame(null);
    setError('');
    try {
      const { data } = await generateBet(selectedLottery, selectedQuantity);
      setGeneratedGame(data);
    } catch (error: unknown) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      setError(message || 'Erro ao gerar jogo. Verifique se a API está disponível.');
    } finally {
      setLoading(false);
    }
  };

  const renderSpecialItem = (key: string, value: unknown) => {
    const isMilionaria = selectedLottery === 'maismilionaria';
    const isDiaDeSorte = selectedLottery === 'diadesorte';

    if (Array.isArray(value)) {
      return value.map((v, i) => (
        <div key={i} className={isMilionaria ? 'trevo' : 'ball'} style={{ 
          background: !isMilionaria ? 'var(--surface-light)' : undefined, 
          border: !isMilionaria ? '1px solid var(--accent)' : undefined,
          width: key === 'columns' ? '40px' : undefined,
          height: key === 'columns' ? '40px' : undefined,
          fontSize: '0.9rem'
        }}>
          {Array.isArray(v) ? v.join(',') : v}
        </div>
      ));
    }

    if (isDiaDeSorte && typeof value === 'number') {
      return (
        <div style={{ 
          background: 'var(--accent)', 
          color: 'black', 
          padding: '0.5rem 1.5rem', 
          borderRadius: '20px', 
          fontWeight: 'bold',
          fontSize: '1rem',
          boxShadow: '0 0 10px rgba(99, 102, 241, 0.3)'
        }}>
          {MONTHS[value] || value}
        </div>
      );
    }

    return (
      <div className="ball" style={{ background: 'var(--accent)', color: 'black' }}>{String(value)}</div>
    );
  };

  return (
    <main className="container animate-slide-up">
      <h1 className="title">Gerador Inteligente</h1>
      
      <div className="glass-card shadow-premium" style={{ maxWidth: '700px', margin: '0 auto 2.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Loteria</label>
            <select 
              className="glass-card" 
              style={{ width: '100%', padding: '0.9rem 2.5rem 0.9rem 1rem', background: 'var(--surface)', color: 'white', borderRadius: 'var(--radius-md)' }}
              value={selectedLottery}
              onChange={(e) => setSelectedLottery(e.target.value)}
            >
              <option value="" style={{ color: 'var(--text-muted)' }}>Escolha uma loteria...</option>
              {lotteries.map(l => (
                <option key={l.id} value={l.name} style={{ background: 'var(--surface)', color: 'white' }}>
                  {l.name.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {activeLottery && activeLottery.minNumbers !== activeLottery.maxNumbers && (
            <div>
              <label style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontWeight: 'bold', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                <span>Números</span>
                <span style={{ color: 'var(--primary)' }}>{selectedQuantity}</span>
              </label>
              <input 
                type="range" 
                min={activeLottery.minNumbers} 
                max={activeLottery.maxNumbers} 
                value={selectedQuantity}
                onChange={(e) => setSelectedQuantity(parseInt(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--primary)', height: '40px' }}
              />
            </div>
          )}
        </div>

        {activeLottery && activeLottery.minNumbers === activeLottery.maxNumbers && (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.5rem', textAlign: 'center' }}>
            Esta loteria possui quantidade fixa de <strong>{activeLottery.minNumbers} números</strong>.
          </p>
        )}

        <button 
          className="btn btn-primary" 
          style={{ width: '100%', height: '56px', fontSize: '1.1rem' }}
          onClick={handleGenerate}
          disabled={loading || !selectedLottery}
        >
          {loading ? 'Gerando combinação...' : <><Dices size={24} /> Gerar combinação</>}
        </button>

        {error && (
          <div style={{ marginTop: '1.5rem', color: 'var(--error)', display: 'flex', gap: '0.75rem', alignItems: 'center', fontSize: '0.9rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-md)' }}>
            <AlertCircle size={20} />
            {error}
          </div>
        )}
      </div>

      {loading && (
        <div className="glass-card" style={{ textAlign: 'center', maxWidth: '600px', margin: '0 auto' }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', animation: 'pulse-soft 2s infinite', fontSize: '1.1rem' }}>
            Analisando ciclos, tendências e volatilidade para {selectedLottery}...
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            {Array.from({ length: selectedQuantity || 6 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ width: '45px', height: '45px', borderRadius: '50%' }} />
            ))}
          </div>
        </div>
      )}

      {generatedGame && !loading && (
        <div className="glass-card shadow-premium" style={{ 
          textAlign: 'center', 
          border: '2px solid rgba(16, 185, 129, 0.3)', 
          animation: 'slide-up 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
          maxWidth: '800px',
          margin: '0 auto'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', color: 'var(--success)', marginBottom: '2rem' }}>
            <ShieldCheck size={28} />
            <h2 style={{ margin: 0, fontSize: 'clamp(1.2rem, 4vw, 1.75rem)', fontWeight: '900' }}>Combinação Estratégica</h2>
          </div>
          
          <div className="numbers-display" style={{ justifyContent: 'center', marginBottom: '2.5rem' }}>
            {(() => {
              const slug = selectedLottery.toLowerCase().replace(/[^a-z0-9]/g, '');
              const len = generatedGame.numbers.length;
              if (slug === 'duplasena' && len === 12) {
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%' }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.6rem', fontWeight: 'bold' }}>1º JOGO</div>
                      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                        {generatedGame.numbers.slice(0, 6).map((n: number, idx: number) => (
                          <div key={`game1-${idx}`} className={`ball ${slug}`} style={{ width: 'clamp(36px, 9vw, 50px)', height: 'clamp(36px, 9vw, 50px)', fontSize: 'clamp(0.9rem, 2.5vw, 1.25rem)' }}>
                            {n.toString().padStart(2, '0')}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.6rem', fontWeight: 'bold' }}>2º JOGO</div>
                      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                        {generatedGame.numbers.slice(6, 12).map((n: number, idx: number) => (
                          <div key={`game2-${idx}`} className={`ball ${slug}`} style={{ width: 'clamp(36px, 9vw, 50px)', height: 'clamp(36px, 9vw, 50px)', fontSize: 'clamp(0.9rem, 2.5vw, 1.25rem)' }}>
                            {n.toString().padStart(2, '0')}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }
              return generatedGame.numbers.map((n: number, idx: number) => (
                <div key={`${generatedGame.id}-${n}-${idx}`} className={`ball ${slug}`} style={{ width: 'clamp(36px, 9vw, 50px)', height: 'clamp(36px, 9vw, 50px)', fontSize: 'clamp(0.9rem, 2.5vw, 1.25rem)' }}>
                  {n.toString().padStart(2, '0')}
                </div>
              ));
            })()}
          </div>

          {generatedGame.specialItems && (
            <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: '2rem', marginTop: '2rem' }}>
              {Object.entries(generatedGame.specialItems).map(([key, value]) => (
                <div key={key} style={{ marginBottom: '1.5rem' }}>
                  <span className="special-label" style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>{key === 'matches' ? 'Palpites Sugeridos' : key}</span>
                  <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap', alignItems: 'center' }}>
                    {renderSpecialItem(key, value)}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: '2.5rem', padding: '1rem', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-md)', display: 'inline-block' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <TrendingUp size={16} color="var(--primary)" />
              {generatedGame.strategyUsed === 'validated_model'
                ? 'Modelo validado fora da amostra nesta base histórica'
                : 'Combinação aleatória com filtros de composição; não aumenta a chance matemática do sorteio'}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

export default function Generator() {
  return (
    <Suspense fallback={<div className="container">Carregando gerador...</div>}>
      <GeneratorContent />
    </Suspense>
  );
}
