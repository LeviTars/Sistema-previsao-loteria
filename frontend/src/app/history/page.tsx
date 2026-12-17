'use client';

import { useCallback, useEffect, useState } from 'react';
import { getHistory, clearHistory } from '@/lib/api';
import type { GeneratedGame } from '@/lib/types';
import { History as HistoryIcon, Calendar, Search, X, Filter, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { format } from 'date-fns';

export default function HistoryPage() {
  const [history, setHistory] = useState<GeneratedGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const fetchHistory = useCallback(() => {
    getHistory({ startDate, endDate }).then(res => {
      setHistory(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [startDate, endDate]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleClearHistory = async () => {
    if (confirm('Tem certeza que deseja apagar todo o histórico de jogos gerados? Esta ação não pode ser desfeita.')) {
      try {
        await clearHistory();
        fetchHistory();
      } catch {
        alert('Erro ao limpar histórico.');
      }
    }
  };

  const filteredHistory = history.filter(item => {
    const gameName = item.lottery?.name.toLowerCase() ?? '';
    const numbers = item.numbers.join(' ');
    const search = searchTerm.toLowerCase();
    return gameName.includes(search) || numbers.includes(search);
  });

  const MONTHS: Record<number, string> = {
    1: 'Janeiro', 2: 'Fevereiro', 3: 'Março', 4: 'Abril',
    5: 'Maio', 6: 'Junho', 7: 'Julho', 8: 'Agosto',
    9: 'Setembro', 10: 'Outubro', 11: 'Novembro', 12: 'Dezembro'
  };

  const renderSpecialItem = (item: GeneratedGame, label: string, value: unknown) => {
    const lotteryName = item.lottery?.name ?? '';
    const isMilionaria = lotteryName.toLowerCase().replace(/[^a-z0-9]/g, '') === 'maismilionaria';
    const isDiaDeSorte = lotteryName.toLowerCase().replace(/[^a-z0-9]/g, '') === 'diadesorte';

    if (isMilionaria && Array.isArray(value)) {
      return (
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginLeft: '0.5rem' }}>
          {value.map((v, idx) => (
            <div key={idx} className="trevo" style={{ width: '28px', height: '28px', fontSize: '0.7rem' }}>{String(v)}</div>
          ))}
        </div>
      );
    }

    if (isDiaDeSorte && typeof value === 'number') {
      return (
        <span style={{ 
          fontSize: '0.8rem', 
          background: 'var(--accent)', 
          color: 'black', 
          padding: '0.1rem 0.6rem', 
          borderRadius: '10px', 
          fontWeight: 'bold',
          marginLeft: '0.5rem'
        }}>
          {MONTHS[value] || value}
        </span>
      );
    }

    return (
      <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center', marginLeft: '0.5rem' }}>
        <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', opacity: 0.6 }}>{label}:</span>
        <span style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>
          {Array.isArray(value) ? value.join(', ') : String(value)}
        </span>
      </div>
    );
  };

  return (
    <main className="container animate-slide-up">
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h1 className="title" style={{ margin: 0 }}>Histórico</h1>
          {history.length > 0 && (
            <button 
              onClick={handleClearHistory}
              className="btn btn-secondary" 
              style={{ color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.2)', background: 'rgba(239, 68, 68, 0.05)' }}
            >
              <Trash2 size={18} />
              Limpar Tudo
            </button>
          )}
        </div>
        
        <div className="filter-container shadow-premium">
          <div className="filter-header">
            <div className="search-container" style={{ flex: 1 }}>
              <Search className="search-icon" size={18} />
              <input 
                type="text" 
                placeholder="Buscar por jogo ou números..." 
                className="search-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={`btn-filter ${showFilters || startDate || endDate ? 'active' : ''}`}
            >
              <Filter size={18} />
              <span className="mobile-hide">Filtros</span>
            </button>
          </div>

          {(showFilters || startDate || endDate) && (
            <div className="filter-expandable">
              <div className="date-group" style={{ flex: '1 1 200px' }}>
                <Calendar size={16} color="currentColor" />
                <input 
                  type="date" 
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="date-group" style={{ flex: '1 1 200px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: '900' }}>ATÉ</span>
                <input 
                  type="date" 
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>

              <button 
                onClick={() => { setStartDate(''); setEndDate(''); setSearchTerm(''); setShowFilters(false); }}
                className="btn btn-secondary"
                style={{ padding: '0.75rem 1.25rem', height: 'auto', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                <X size={16} />
                Limpar
              </button>
            </div>
          )}
        </div>
      </div>
      
      {loading ? (
        <div style={{ padding: '4rem 0', textAlign: 'center' }}>
          <div className="skeleton-circle animate-pulse" style={{ margin: '0 auto 1.5rem', width: '48px', height: '48px', background: 'var(--primary)' }} />
          <p className="text-muted">Buscando seus registros...</p>
        </div>
      ) : filteredHistory.length === 0 ? (
        <div className="glass-card shadow-premium" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <HistoryIcon size={48} color="var(--text-muted)" style={{ marginBottom: '1.5rem', opacity: 0.3 }} />
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Sua jornada ainda não começou.</p>
          <Link href="/generator" className="btn btn-primary" style={{ marginTop: '1.5rem' }}>Gerar Meu Primeiro Jogo</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.25rem' }}>
          {filteredHistory.map((item) => {
            const lotteryName = item.lottery?.name ?? 'desconhecida';
            const lotterySlug = lotteryName.toLowerCase().replace(/[^a-z0-9]/g, '');
            return (
            <div key={item.id} className="glass-card shadow-premium" style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              gap: '1.5rem',
              flexWrap: 'wrap',
              padding: '1.5rem'
            }}>
              <div style={{ flex: '1 1 300px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
                  <div className={`ball ${lotterySlug}`} style={{ width: '28px', height: '28px', fontSize: '0.7rem' }}>
                    {lotteryName.charAt(0).toUpperCase()}
                  </div>
                  <span style={{ fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '1rem', color: 'var(--text)' }}>
                    {lotteryName}
                  </span>
                </div>
                
                <div className="numbers-display" style={{ marginBottom: 0 }}>
                  {item.numbers.map((n: number, idx: number) => (
                    <div key={`${item.id}-${idx}`} className={`ball ${lotterySlug}`} style={{ width: '36px', height: '36px', fontSize: '0.9rem' }}>
                      {n.toString().padStart(2, '0')}
                    </div>
                  ))}
                  {item.specialItems && Object.entries(item.specialItems).map(([label, value]) => (
                    <div key={label} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      {renderSpecialItem(item, label, value)}
                    </div>
                  ))}
                </div>
              </div>
              
              <div style={{ 
                textAlign: 'left', 
                minWidth: '150px',
                paddingLeft: '1.5rem',
                borderLeft: '1px solid var(--glass-border)',
                flex: '0 0 auto'
              }} className="history-meta">
                <style dangerouslySetInnerHTML={{ __html: `
                  @media (max-width: 640px) {
                    .history-meta { border-left: none !important; padding-left: 0 !important; width: 100% !important; border-top: 1px solid var(--glass-border); padding-top: 1rem !important; }
                  }
                `}} />
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <Calendar size={14} color="var(--primary)" />
                  {format(new Date(item.createdAt), 'dd/MM/yyyy HH:mm')}
                </div>
                <div style={{ fontSize: '0.75rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ opacity: 0.5, textTransform: 'uppercase' }}>Estratégia:</span>
                  <span style={{ color: 'var(--accent)', background: 'rgba(168, 85, 247, 0.1)', padding: '0.1rem 0.5rem', borderRadius: '4px' }}>
                    {item.strategyUsed}
                  </span>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
