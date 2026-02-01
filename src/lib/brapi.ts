import { BrapiResponse } from '../types';

const BRAPI_BASE_URL = 'https://brapi.dev/api';
const BRAPI_TOKEN = import.meta.env.VITE_BRAPI_TOKEN;

export const brapiService = {
  async getQuote(ticker: string): Promise<BrapiResponse> {
    const url = `${BRAPI_BASE_URL}/quote/${ticker}?token=${BRAPI_TOKEN}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch quote for ${ticker}`);
    }
    return response.json();
  },

  async getQuotes(tickers: string[]): Promise<BrapiResponse> {
    const tickersParam = tickers.join(',');
    const url = `${BRAPI_BASE_URL}/quote/${tickersParam}?token=${BRAPI_TOKEN}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch quotes');
    }
    return response.json();
  },

  async getCDI(): Promise<number> {
    const url = `${BRAPI_BASE_URL}/v2/currency?currency=CDI&token=${BRAPI_TOKEN}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch CDI');
    }
    const data = await response.json();
    return data.currency[0]?.bidPrice || 13.65;
  },

  async getIbovespa(): Promise<number> {
    const url = `${BRAPI_BASE_URL}/quote/^BVSP?token=${BRAPI_TOKEN}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Failed to fetch Ibovespa');
    }
    const data = await response.json();
    return data.results[0]?.regularMarketChangePercent || 0;
  }
};
