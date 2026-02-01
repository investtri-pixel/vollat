/*
  # Sistema de Portfólio de Investimentos

  1. Novas Tabelas
    - `profiles`
      - `id` (uuid, referência auth.users)
      - `email` (text)
      - `full_name` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `assets`
      - `id` (uuid, primary key)
      - `user_id` (uuid, referência profiles)
      - `ticker` (text) - Código do ativo (ex: PETR4, MXRF11, BTC)
      - `asset_type` (text) - Tipo: 'stock', 'fii', 'crypto', 'etf'
      - `quantity` (numeric) - Quantidade de cotas/ações
      - `average_price` (numeric) - Preço médio de compra
      - `purchase_date` (date) - Data do investimento
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `dividends`
      - `id` (uuid, primary key)
      - `asset_id` (uuid, referência assets)
      - `user_id` (uuid, referência profiles)
      - `payment_date` (date) - Data de pagamento
      - `value_per_share` (numeric) - Valor por ação
      - `total_value` (numeric) - Valor total recebido
      - `dividend_type` (text) - Tipo: 'dividendo', 'jcp', 'rendimento'
      - `status` (text) - 'paid', 'scheduled'
      - `created_at` (timestamp)

  2. Segurança
    - Habilitar RLS em todas as tabelas
    - Usuários só podem ver e modificar seus próprios dados
    - Políticas separadas para SELECT, INSERT, UPDATE e DELETE
*/

-- Criar tabela de perfis
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Criar tabela de ativos
CREATE TABLE IF NOT EXISTS assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  ticker text NOT NULL,
  asset_type text NOT NULL CHECK (asset_type IN ('stock', 'fii', 'crypto', 'etf')),
  quantity numeric NOT NULL CHECK (quantity > 0),
  average_price numeric NOT NULL CHECK (average_price > 0),
  purchase_date date NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own assets"
  ON assets FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own assets"
  ON assets FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own assets"
  ON assets FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own assets"
  ON assets FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Criar tabela de proventos
CREATE TABLE IF NOT EXISTS dividends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  payment_date date NOT NULL,
  value_per_share numeric NOT NULL CHECK (value_per_share >= 0),
  total_value numeric NOT NULL CHECK (total_value >= 0),
  dividend_type text NOT NULL CHECK (dividend_type IN ('dividendo', 'jcp', 'rendimento')),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('paid', 'scheduled')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE dividends ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own dividends"
  ON dividends FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own dividends"
  ON dividends FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own dividends"
  ON dividends FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own dividends"
  ON dividends FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_assets_user_id ON assets(user_id);
CREATE INDEX IF NOT EXISTS idx_assets_ticker ON assets(ticker);
CREATE INDEX IF NOT EXISTS idx_dividends_user_id ON dividends(user_id);
CREATE INDEX IF NOT EXISTS idx_dividends_payment_date ON dividends(payment_date);
CREATE INDEX IF NOT EXISTS idx_dividends_asset_id ON dividends(asset_id);

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para atualizar updated_at em profiles
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger para atualizar updated_at em assets
CREATE TRIGGER update_assets_updated_at BEFORE UPDATE ON assets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();