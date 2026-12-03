import axios from 'axios';
import db from '../db/index.js';

/**
 * Fetches live Google News RSS for a stock symbol and categorizes articles
 * @param {string} symbol - Stock ticker without .NS
 * @returns {Promise<Array>} List of formatted news items
 */
export async function fetchStockNews(symbol) {
  const sym = symbol.toUpperCase().replace(/\.NS$/, '');
  const stockMeta = await db.getStockMetaList();
  const stock = stockMeta.find((s) => s.symbol === sym) || { symbol: sym, name: sym };
  const queryName = (stock.name || sym).replace(/Ltd\.?$/i, '').replace(/Limited$/i, '').trim();
  const searchUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(queryName + ' share price India')}&hl=en-IN&gl=IN&ceid=IN:en`;

  const response = await axios.get(searchUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    },
    timeout: 5000
  });

  const xml = response.data || '';
  const items = [];
  const itemRegex = /<item>[\s\S]*?<title>(.*?)<\/title>[\s\S]*?<link>(.*?)<\/link>[\s\S]*?<pubDate>(.*?)<\/pubDate>[\s\S]*?(?:<source[^>]*>(.*?)<\/source>)?[\s\S]*?<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null && items.length < 6) {
    let rawTitle = match[1] || '';
    let link = match[2] || '#';
    let pubDate = match[3] || '';
    let source = match[4] || 'Financial Express';

    rawTitle = rawTitle.replace(/<!\[CDATA\[(.*?)\]\]>/g, '$1')
                       .replace(/&amp;/g, '&')
                       .replace(/&quot;/g, '"')
                       .replace(/&#39;/g, "'")
                       .replace(/&lt;/g, '<')
                       .replace(/&gt;/g, '>');

    const titleParts = rawTitle.split(' - ');
    let cleanTitle = rawTitle;
    if (titleParts.length > 1) {
      source = titleParts.pop().trim() || source;
      cleanTitle = titleParts.join(' - ').trim();
    }

    let timeAgo = pubDate;
    try {
      const d = new Date(pubDate);
      if (!isNaN(d.getTime())) {
        const diffMs = Date.now() - d.getTime();
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        if (diffHours < 1) timeAgo = 'Just now';
        else if (diffHours < 24) timeAgo = `${diffHours}h ago`;
        else {
          const diffDays = Math.floor(diffHours / 24);
          timeAgo = `${diffDays}d ago`;
        }
      }
    } catch (e) {}

    let category = 'Market';
    const tLower = cleanTitle.toLowerCase();
    if (tLower.includes('q1') || tLower.includes('q2') || tLower.includes('q3') || tLower.includes('q4') || tLower.includes('profit') || tLower.includes('revenue') || tLower.includes('result') || tLower.includes('earnings')) {
      category = 'Earnings';
    } else if (tLower.includes('order') || tLower.includes('deal') || tLower.includes('contract') || tLower.includes('awarded') || tLower.includes('bagged')) {
      category = 'Orders';
    } else if (tLower.includes('target') || tLower.includes('buy') || tLower.includes('brokerage') || tLower.includes('upgrade') || tLower.includes('rating')) {
      category = 'Brokerage';
    } else if (tLower.includes('dividend') || tLower.includes('split') || tLower.includes('bonus') || tLower.includes('board')) {
      category = 'Corporate';
    }

    items.push({
      title: cleanTitle,
      link,
      source,
      pubDate,
      timeAgo,
      category
    });
  }

  return { symbol: sym, count: items.length, news: items };
}
