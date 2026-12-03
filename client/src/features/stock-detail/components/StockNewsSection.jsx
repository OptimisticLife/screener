import React, { useState, useEffect } from 'react';
import { fetchStockNews } from '../../../services/api.js';
import { Spinner } from '../../../components/common/CommonUI.jsx';
import Icon from '../../../components/common/Icon.jsx';

export function StockNewsSection({ symbol }) {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    fetchStockNews(symbol)
      .then((data) => {
        if (isMounted) {
          setNews(data?.news || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [symbol]);

  return (
    <div className="detail-card" style={{ padding: 18, background: 'var(--surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-soft)', marginTop: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon name="newspaper" size={16} color="var(--accent)" />
          <h3 style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
            Live News & Catalysts
          </h3>
        </div>
        <span style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)' }}>Google News Real-time</span>
      </div>

      {loading ? (
        <div style={{ padding: '30px 0' }}>
          <Spinner text="Loading latest market intelligence..." />
        </div>
      ) : news.length === 0 ? (
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>
          No recent high-impact headlines found for {symbol}.
        </div>
      ) : (
        <div className="news-list-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
          {news.map((item, idx) => {
            let catColor = 'var(--ind-blue)';
            if (item.category === 'Earnings') catColor = 'var(--ind-green)';
            if (item.category === 'Orders') catColor = 'var(--ind-purple)';
            if (item.category === 'Brokerage') catColor = 'var(--ind-orange)';

            return (
              <a
                key={idx}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="news-card-item"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: 12,
                  background: 'var(--bg-soft)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-soft)',
                  textDecoration: 'none',
                  transition: 'transform 0.15s ease, border-color 0.15s ease'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span
                      style={{
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        color: catColor,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}
                    >
                      {item.category}
                    </span>
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{item.timeAgo}</span>
                  </div>

                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.4 }}>
                    {item.title}
                  </div>
                </div>

                <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginTop: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span>{item.source}</span>
                  <Icon name="external-link" size={10} />
                </div>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
