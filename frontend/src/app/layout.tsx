import { LayoutDashboard, Dices, History as HistoryIcon, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'LOTTERYGEN - Inteligência Preditiva',
  description: 'Análise estatística e gerador inteligente para loterias brasileiras',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-br">
      <body>
        <nav style={{ 
          padding: '1rem', 
          borderBottom: '1px solid var(--glass-border)', 
          background: 'var(--glass)', 
          backdropFilter: 'blur(16px)',
          position: 'sticky',
          top: 0,
          zIndex: 1000
        }}>
          <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Link href="/" style={{ fontSize: '1.25rem', fontWeight: 'bold', textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.5rem' }}>🎯</span>
              <span style={{ background: 'linear-gradient(to right, #fff, var(--primary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', fontWeight: '900', letterSpacing: '-0.5px' }}>LOTTERY</span>
              <span style={{ fontWeight: '300', opacity: 0.8 }}>GEN</span>
            </Link>
            
            {/* Desktop Menu */}
            <div style={{ display: 'none' }} className="desktop-menu-wrapper">
              <style dangerouslySetInnerHTML={{ __html: `
                @media (min-width: 768px) {
                  .desktop-menu-wrapper { display: flex !important; gap: 2rem; align-items: center; }
                  .bottom-nav { display: none !important; }
                }
              `}} />
               <Link href="/" className="nav-link">Dashboard</Link>
              <Link href="/stats" className="nav-link">Estatísticas</Link>
              <Link href="/generator" className="nav-link">Gerador</Link>
              <Link href="/history" className="nav-link">Histórico</Link>
            </div>
          </div>
        </nav>

        <main style={{ minHeight: 'calc(100vh - 70px)' }}>
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="bottom-nav">
           <Link href="/" className="nav-item">
            <LayoutDashboard size={20} />
            <span>Início</span>
          </Link>
          <Link href="/stats" className="nav-item">
            <TrendingUp size={20} />
            <span>Estatística</span>
          </Link>
          <Link href="/generator" className="nav-item">
            <Dices size={20} />
            <span>Gerador</span>
          </Link>
          <Link href="/history" className="nav-item">
            <HistoryIcon size={20} />
            <span>Histórico</span>
          </Link>
        </nav>

        <style dangerouslySetInnerHTML={{ __html: `
          .nav-link {
            text-decoration: none;
            color: var(--text-muted);
            font-size: 0.9rem;
            font-weight: 600;
            transition: all 0.2s;
            padding: 0.5rem 0.75rem;
            border-radius: var(--radius-sm);
          }
          .nav-link:hover {
            color: var(--text);
            background: rgba(255, 255, 255, 0.05);
          }
        `}} />
      </body>
    </html>
  );
}
