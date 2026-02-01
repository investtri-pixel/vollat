import { useEffect, useState } from 'react';
import { Pie, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';
import { Plus, TrendingUp, TrendingDown, Trash2, PieChart, BarChart3 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { brapiService } from '../lib/brapi';
import { Asset, BrapiQuote } from '../types';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

interface AssetWithQuote extends Asset {
  quote?: BrapiQuote;
  currentValue: number;
  profitLoss: number;
  profitLossPercent: number;
}

interface AddAssetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: () => void;
}

function AddAssetModal({ isOpen, onClose, onAdd }: AddAssetModalProps) {
  const { user } = useAuth();
  const [ticker, setTicker] = useState('');
  const [assetType, setAssetType] = useState<'stock' | 'fii' | 'crypto' | 'etf'>('stock');
  const [detectedType, setDetectedType] = useState<'stock' | 'fii' | 'crypto' | 'etf' | null>(null);
  const [quantity, setQuantity] = useState('');
  const [averagePrice, setAveragePrice] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [validating, setValidating] = useState(false);
  const [assetName, setAssetName] = useState('');

  const detectAssetType = (tickerValue: string): 'stock' | 'fii' | 'crypto' | 'etf' => {
    const upperTicker = tickerValue.toUpperCase().trim();

    const cryptoPatterns = ['BTC', 'ETH', 'USDT', 'BNB', 'SOL', 'ADA', 'XRP', 'DOT', 'DOGE', 'MATIC', 'AVAX', 'LINK'];
    if (cryptoPatterns.some(pattern => upperTicker.includes(pattern))) {
      return 'crypto';
    }

    const knownETFs = [
      'BOVA11', 'SMAL11', 'IVVB11', 'PIBB11', 'BRAX11', 'DIVO11', 'BOVV11',
      'FIND11', 'HASH11', 'MATB11', 'ISUS11', 'NASD11', 'BBSD11', 'B5P211',
      'WRLD11', 'GOLD11', 'SPXI11', 'USTK11', 'ESGB11'
    ];
    if (knownETFs.includes(upperTicker)) {
      return 'etf';
    }

    if (upperTicker.endsWith('11')) {
      return 'fii';
    }

    if (/\d$/.test(upperTicker)) {
      return 'stock';
    }

    return 'stock';
  };

  useEffect(() => {
    if (!ticker || ticker.length < 4) {
      setDetectedType(null);
      setAssetName('');
      return;
    }

    const timeoutId = setTimeout(async () => {
      setValidating(true);
      try {
        const response = await brapiService.getQuote(ticker.toUpperCase());
        if (response.results && response.results.length > 0) {
          const quote = response.results[0];
          setAssetName(quote.shortName || quote.longName || '');

          const detected = detectAssetType(ticker);
          setDetectedType(detected);
          setAssetType(detected);
        }
      } catch (err) {
        console.log('Ticker validation:', err);
        const detected = detectAssetType(ticker);
        setDetectedType(detected);
        setAssetType(detected);
      } finally {
        setValidating(false);
      }
    }, 800);

    return () => clearTimeout(timeoutId);
  }, [ticker]);

  const handleTickerChange = (value: string) => {
    setTicker(value);
    setWarning('');
    setError('');
  };

  const handleAssetTypeChange = (value: 'stock' | 'fii' | 'crypto' | 'etf') => {
    setAssetType(value);

    if (detectedType && detectedType !== value) {
      const typeLabels = {
        stock: 'Ação',
        fii: 'Fundo Imobiliário',
        crypto: 'Criptomoeda',
        etf: 'ETF'
      };
      setWarning(`O ticker parece ser um ${typeLabels[detectedType]}. Verifique se está correto.`);
    } else {
      setWarning('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const finalType = detectedType || assetType;

      const { error: insertError } = await supabase.from('assets').insert({
        user_id: user!.id,
        ticker: ticker.toUpperCase(),
        asset_type: finalType,
        quantity: parseFloat(quantity),
        average_price: parseFloat(averagePrice),
        purchase_date: purchaseDate,
      });

      if (insertError) throw insertError;

      setTicker('');
      setQuantity('');
      setAveragePrice('');
      setPurchaseDate('');
      setDetectedType(null);
      setWarning('');
      onAdd();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao adicionar ativo');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md border border-gray-700">
        <h2 className="text-2xl font-bold text-cyan-400 mb-4">Adicionar Ativo</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-cyan-400 text-sm font-medium mb-2">Ticker</label>
            <input
              type="text"
              value={ticker}
              onChange={(e) => handleTickerChange(e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white uppercase"
              placeholder="Ex: PETR4, MXRF11"
              required
            />
            {validating && (
              <p className="text-gray-400 text-xs mt-1">
                Validando ticker...
              </p>
            )}
            {!validating && detectedType && assetName && (
              <p className="text-green-400 text-xs mt-1">
                ✓ {assetName} - Tipo detectado automaticamente
              </p>
            )}
            {!validating && detectedType && !assetName && (
              <p className="text-green-400 text-xs mt-1">
                ✓ Tipo detectado automaticamente
              </p>
            )}
          </div>

          <div>
            <label className="block text-cyan-400 text-sm font-medium mb-2">Tipo</label>
            <select
              value={assetType}
              onChange={(e) => handleAssetTypeChange(e.target.value as any)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
            >
              <option value="stock">Ação</option>
              <option value="fii">Fundo Imobiliário</option>
              <option value="crypto">Criptomoeda</option>
              <option value="etf">ETF</option>
            </select>
          </div>

          {warning && (
            <div className="bg-yellow-900/50 border border-yellow-700 text-yellow-300 px-4 py-2 rounded-lg text-sm">
              ⚠️ {warning}
            </div>
          )}

          <div>
            <label className="block text-cyan-400 text-sm font-medium mb-2">Quantidade</label>
            <input
              type="number"
              step="0.01"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <label className="block text-cyan-400 text-sm font-medium mb-2">Preço Médio</label>
            <input
              type="number"
              step="0.01"
              value={averagePrice}
              onChange={(e) => setAveragePrice(e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <label className="block text-cyan-400 text-sm font-medium mb-2">Data de Compra</label>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
              required
            />
          </div>

          {error && (
            <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-2 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? 'Adicionando...' : 'Adicionar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function Portfolio() {
  const { user } = useAuth();
  const [assets, setAssets] = useState<AssetWithQuote[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [chartType, setChartType] = useState<'pie' | 'bar'>('pie');

  useEffect(() => {
    if (user) {
      loadAssets();
    }
  }, [user]);

  const loadAssets = async () => {
    try {
      const { data: assetsData, error } = await supabase
        .from('assets')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (assetsData && assetsData.length > 0) {
        const tickers = assetsData.map((a) => a.ticker);
        const quotes = await brapiService.getQuotes(tickers);

        const assetsWithQuotes: AssetWithQuote[] = assetsData.map((asset) => {
          const quote = quotes.results.find((q) => q.symbol === asset.ticker);
          const currentPrice = quote?.regularMarketPrice || asset.average_price;
          const currentValue = asset.quantity * currentPrice;
          const invested = asset.quantity * asset.average_price;
          const profitLoss = currentValue - invested;
          const profitLossPercent = (profitLoss / invested) * 100;

          return {
            ...asset,
            quote,
            currentValue,
            profitLoss,
            profitLossPercent,
          };
        });

        setAssets(assetsWithQuotes);
      } else {
        setAssets([]);
      }
    } catch (error) {
      console.error('Error loading assets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este ativo?')) return;

    try {
      const { error } = await supabase.from('assets').delete().eq('id', id);
      if (error) throw error;
      loadAssets();
    } catch (error) {
      console.error('Error deleting asset:', error);
    }
  };

  const totalValue = assets.reduce((sum, asset) => sum + asset.currentValue, 0);

  const pieData = {
    labels: assets.map((a) => a.ticker),
    datasets: [
      {
        data: assets.map((a) => a.currentValue),
        backgroundColor: [
          'rgba(34, 211, 238, 0.8)',
          'rgba(59, 130, 246, 0.8)',
          'rgba(139, 92, 246, 0.8)',
          'rgba(236, 72, 153, 0.8)',
          'rgba(251, 146, 60, 0.8)',
          'rgba(34, 197, 94, 0.8)',
          'rgba(250, 204, 21, 0.8)',
          'rgba(248, 113, 113, 0.8)',
        ],
        borderColor: 'rgb(31, 41, 55)',
        borderWidth: 2,
      },
    ],
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
        labels: {
          color: 'rgb(156, 163, 175)',
          padding: 15,
          font: {
            size: 12,
          },
        },
      },
      tooltip: {
        backgroundColor: 'rgb(31, 41, 55)',
        titleColor: 'rgb(34, 211, 238)',
        bodyColor: 'rgb(209, 213, 219)',
        borderColor: 'rgb(75, 85, 99)',
        borderWidth: 1,
        padding: 12,
        callbacks: {
          label: (context: any) => {
            const label = context.label || '';
            const value = context.parsed;
            const percent = ((value / totalValue) * 100).toFixed(2);
            return `${label}: R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (${percent}%)`;
          },
        },
      },
    },
  };

  const barData = {
    labels: assets.map((a) => a.ticker),
    datasets: [
      {
        label: 'Valor Atual (R$)',
        data: assets.map((a) => a.currentValue),
        backgroundColor: 'rgba(34, 211, 238, 0.8)',
        borderColor: 'rgb(34, 211, 238)',
        borderWidth: 2,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgb(31, 41, 55)',
        titleColor: 'rgb(34, 211, 238)',
        bodyColor: 'rgb(209, 213, 219)',
        borderColor: 'rgb(75, 85, 99)',
        borderWidth: 1,
        padding: 12,
        callbacks: {
          label: (context: any) => {
            const value = context.parsed.y;
            const percent = ((value / totalValue) * 100).toFixed(2);
            return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (${percent}%)`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(75, 85, 99, 0.3)',
        },
        ticks: {
          color: 'rgb(156, 163, 175)',
        },
      },
      y: {
        grid: {
          color: 'rgba(75, 85, 99, 0.3)',
        },
        ticks: {
          color: 'rgb(156, 163, 175)',
          callback: (value: any) => {
            return `R$ ${value.toLocaleString('pt-BR')}`;
          },
        },
      },
    },
  };

  const getAssetTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      stock: 'Ação',
      fii: 'FII',
      crypto: 'Cripto',
      etf: 'ETF',
    };
    return labels[type] || type;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-cyan-400 text-xl">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold text-cyan-400">Minha Carteira</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors w-full sm:w-auto justify-center"
        >
          <Plus size={20} />
          <span className="sm:inline">Adicionar Ativo</span>
        </button>
      </div>

      {assets.length === 0 ? (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-8 sm:p-12 text-center">
          <p className="text-gray-400 text-base sm:text-lg mb-4">Nenhum ativo na carteira</p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors"
          >
            Adicionar Primeiro Ativo
          </button>
        </div>
      ) : (
        <>
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-cyan-400">Distribuição da Carteira</h2>
              <div className="flex gap-2 bg-gray-700 rounded-lg p-1">
                <button
                  onClick={() => setChartType('pie')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded transition-colors ${
                    chartType === 'pie'
                      ? 'bg-cyan-500 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                  title="Gráfico de Pizza"
                >
                  <PieChart size={16} />
                  <span className="text-sm hidden sm:inline">Pizza</span>
                </button>
                <button
                  onClick={() => setChartType('bar')}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded transition-colors ${
                    chartType === 'bar'
                      ? 'bg-cyan-500 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                  title="Gráfico de Barras"
                >
                  <BarChart3 size={16} />
                  <span className="text-sm hidden sm:inline">Barras</span>
                </button>
              </div>
            </div>
            <div className="h-[300px] sm:h-[400px]">
              {chartType === 'pie' ? (
                <Pie data={pieData} options={pieOptions} />
              ) : (
                <Bar data={barData} options={barOptions} />
              )}
            </div>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
            <h2 className="text-lg sm:text-xl font-bold text-cyan-400 mb-4">Ativos</h2>
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left py-3 px-2 sm:px-4 text-cyan-400 text-sm">Ticker</th>
                    <th className="text-left py-3 px-2 sm:px-4 text-cyan-400 text-sm">Tipo</th>
                    <th className="text-right py-3 px-2 sm:px-4 text-cyan-400 text-sm">Qtd</th>
                    <th className="text-right py-3 px-2 sm:px-4 text-cyan-400 text-sm">P. Médio</th>
                    <th className="text-right py-3 px-2 sm:px-4 text-cyan-400 text-sm">P. Atual</th>
                    <th className="text-right py-3 px-2 sm:px-4 text-cyan-400 text-sm">Valor</th>
                    <th className="text-right py-3 px-2 sm:px-4 text-cyan-400 text-sm">L/P</th>
                    <th className="text-center py-3 px-2 sm:px-4 text-cyan-400 text-sm"></th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((asset) => (
                    <tr key={asset.id} className="border-b border-gray-700 hover:bg-gray-700/50">
                      <td className="py-3 px-2 sm:px-4 text-white font-semibold text-sm">{asset.ticker}</td>
                      <td className="py-3 px-2 sm:px-4 text-gray-400 text-sm">{getAssetTypeLabel(asset.asset_type)}</td>
                      <td className="py-3 px-2 sm:px-4 text-right text-white text-sm">{asset.quantity}</td>
                      <td className="py-3 px-2 sm:px-4 text-right text-white text-sm">
                        {asset.average_price.toFixed(2)}
                      </td>
                      <td className="py-3 px-2 sm:px-4 text-right text-white text-sm">
                        {(asset.quote?.regularMarketPrice || asset.average_price).toFixed(2)}
                      </td>
                      <td className="py-3 px-2 sm:px-4 text-right text-white font-semibold text-sm">
                        {asset.currentValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-2 sm:px-4 text-right">
                        <div className={`flex items-center justify-end gap-1 ${asset.profitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {asset.profitLoss >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                          <span className="font-semibold text-xs">
                            {Math.abs(asset.profitLoss).toFixed(2)}
                          </span>
                          <span className="text-xs">
                            ({asset.profitLossPercent >= 0 ? '+' : ''}{asset.profitLossPercent.toFixed(2)}%)
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-2 sm:px-4 text-center">
                        <button
                          onClick={() => handleDelete(asset.id)}
                          className="text-red-400 hover:text-red-300 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <AddAssetModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={loadAssets}
      />
    </div>
  );
}
