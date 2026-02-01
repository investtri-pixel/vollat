export type AssetType = 'stock' | 'fii' | 'crypto' | 'etf';
export type DividendType = 'dividendo' | 'jcp' | 'rendimento';
export type DividendStatus = 'paid' | 'scheduled';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface Asset {
  id: string;
  user_id: string;
  ticker: string;
  asset_type: AssetType;
  quantity: number;
  average_price: number;
  purchase_date: string;
  created_at: string;
  updated_at: string;
}

export interface Dividend {
  id: string;
  asset_id: string;
  user_id: string;
  payment_date: string;
  value_per_share: number;
  total_value: number;
  dividend_type: DividendType;
  status: DividendStatus;
  created_at: string;
}

export interface BrapiQuote {
  symbol: string;
  shortName: string;
  longName: string;
  currency: string;
  regularMarketPrice: number;
  regularMarketDayHigh: number;
  regularMarketDayLow: number;
  regularMarketChange: number;
  regularMarketChangePercent: number;
  regularMarketVolume: number;
  marketCap: number;
  logourl?: string;
}

export interface BrapiResponse {
  results: BrapiQuote[];
  requestedAt: string;
  took: string;
}

export interface PortfolioSummary {
  totalInvested: number;
  currentValue: number;
  profitLoss: number;
  profitLossPercent: number;
}
