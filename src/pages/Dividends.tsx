import { useEffect, useState } from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Plus, Calendar, DollarSign } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Dividend, Asset } from '../types';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface DividendWithAsset extends Dividend {
  asset?: Asset;
}

interface AddDividendModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: () => void;
  assets: Asset[];
}

function AddDividendModal({ isOpen, onClose, onAdd, assets }: AddDividendModalProps) {
  const { user } = useAuth();
  const [assetId, setAssetId] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [valuePerShare, setValuePerShare] = useState('');
  const [dividendType, setDividendType] = useState<'dividendo' | 'jcp' | 'rendimento'>('dividendo');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const asset = assets.find((a) => a.id === assetId);
      if (!asset) throw new Error('Ativo não encontrado');

      const totalValue = parseFloat(valuePerShare) * asset.quantity;

      const { error: insertError } = await supabase.from('dividends').insert({
        user_id: user!.id,
        asset_id: assetId,
        payment_date: paymentDate,
        value_per_share: parseFloat(valuePerShare),
        total_value: totalValue,
        dividend_type: dividendType,
        status: new Date(paymentDate) > new Date() ? 'scheduled' : 'paid',
      });

      if (insertError) throw insertError;

      setAssetId('');
      setPaymentDate('');
      setValuePerShare('');
      onAdd();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao adicionar provento');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl p-6 w-full max-w-md border border-gray-700">
        <h2 className="text-2xl font-bold text-cyan-400 mb-4">Adicionar Provento</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-cyan-400 text-sm font-medium mb-2">Ativo</label>
            <select
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
              required
            >
              <option value="">Selecione um ativo</option>
              {assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.ticker} - {asset.quantity} cotas
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-cyan-400 text-sm font-medium mb-2">Tipo</label>
            <select
              value={dividendType}
              onChange={(e) => setDividendType(e.target.value as any)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
            >
              <option value="dividendo">Dividendo</option>
              <option value="jcp">JCP</option>
              <option value="rendimento">Rendimento</option>
            </select>
          </div>

          <div>
            <label className="block text-cyan-400 text-sm font-medium mb-2">Valor por Ação</label>
            <input
              type="number"
              step="0.01"
              value={valuePerShare}
              onChange={(e) => setValuePerShare(e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <label className="block text-cyan-400 text-sm font-medium mb-2">Data de Pagamento</label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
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

export function Dividends() {
  const { user } = useAuth();
  const [dividends, setDividends] = useState<DividendWithAsset[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    try {
      const [{ data: assetsData }, { data: dividendsData }] = await Promise.all([
        supabase.from('assets').select('*').eq('user_id', user!.id),
        supabase
          .from('dividends')
          .select('*')
          .eq('user_id', user!.id)
          .order('payment_date', { ascending: true }),
      ]);

      if (assetsData) setAssets(assetsData);

      if (dividendsData && assetsData) {
        const dividendsWithAssets = dividendsData.map((div) => ({
          ...div,
          asset: assetsData.find((a) => a.id === div.asset_id),
        }));
        setDividends(dividendsWithAssets);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const monthlyData = Array.from({ length: 12 }, (_, i) => {
    const monthDividends = dividends.filter((div) => {
      const divDate = parseISO(div.payment_date);
      return divDate.getMonth() === i && divDate.getFullYear() === currentYear;
    });
    return monthDividends.reduce((sum, div) => sum + div.total_value, 0);
  });

  const barData = {
    labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
    datasets: [
      {
        label: 'Proventos',
        data: monthlyData,
        backgroundColor: 'rgba(34, 211, 238, 0.8)',
        borderColor: 'rgb(34, 211, 238)',
        borderWidth: 1,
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
            return `R$ ${context.parsed.y.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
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
            return 'R$ ' + value.toLocaleString('pt-BR');
          },
        },
      },
    },
  };

  const currentMonthTotal = monthlyData[currentMonth];
  const upcomingDividends = dividends.filter(
    (div) => div.status === 'scheduled' && new Date(div.payment_date) >= new Date()
  );
  const paidDividends = dividends.filter((div) => div.status === 'paid');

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
        <h1 className="text-2xl sm:text-3xl font-bold text-cyan-400">Proventos</h1>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors w-full sm:w-auto justify-center"
        >
          <Plus size={20} />
          Adicionar Provento
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Mês Atual</span>
            <DollarSign className="text-cyan-400" size={24} />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-white break-all">
            R$ {currentMonthTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Próximos Pagamentos</span>
            <Calendar className="text-cyan-400" size={24} />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-white">{upcomingDividends.length}</p>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Anual</span>
            <DollarSign className="text-cyan-400" size={24} />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-white break-all">
            R$ {monthlyData.reduce((a, b) => a + b, 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-bold text-cyan-400 mb-4">Proventos por Mês - {currentYear}</h2>
        <div className="h-[250px] sm:h-[300px]">
          <Bar data={barData} options={barOptions} />
        </div>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-bold text-cyan-400 mb-4">Próximos Pagamentos</h2>
        {upcomingDividends.length === 0 ? (
          <p className="text-gray-400 text-center py-8">Nenhum pagamento agendado</p>
        ) : (
          <div className="space-y-3">
            {upcomingDividends.map((div) => (
              <div
                key={div.id}
                className="bg-gray-700 rounded-lg p-3 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className="bg-cyan-500 rounded-full p-2 sm:p-3">
                    <Calendar className="text-white" size={18} />
                  </div>
                  <div>
                    <p className="text-white font-semibold">{div.asset?.ticker}</p>
                    <p className="text-gray-400 text-xs sm:text-sm">
                      {format(parseISO(div.payment_date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right pl-10 sm:pl-0">
                  <p className="text-cyan-400 font-bold text-sm sm:text-base">
                    R$ {div.total_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-gray-400 text-xs sm:text-sm capitalize">{div.dividend_type}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-bold text-cyan-400 mb-4">Histórico de Pagamentos</h2>
        {paidDividends.length === 0 ? (
          <p className="text-gray-400 text-center py-8">Nenhum pagamento registrado</p>
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left py-3 px-2 sm:px-4 text-cyan-400 text-sm">Data</th>
                  <th className="text-left py-3 px-2 sm:px-4 text-cyan-400 text-sm">Ativo</th>
                  <th className="text-left py-3 px-2 sm:px-4 text-cyan-400 text-sm">Tipo</th>
                  <th className="text-right py-3 px-2 sm:px-4 text-cyan-400 text-sm">Valor/Ação</th>
                  <th className="text-right py-3 px-2 sm:px-4 text-cyan-400 text-sm">Total</th>
                </tr>
              </thead>
              <tbody>
                {paidDividends.reverse().map((div) => (
                  <tr key={div.id} className="border-b border-gray-700 hover:bg-gray-700/50">
                    <td className="py-3 px-2 sm:px-4 text-white text-sm">
                      {format(parseISO(div.payment_date), 'dd/MM/yyyy')}
                    </td>
                    <td className="py-3 px-2 sm:px-4 text-white font-semibold text-sm">{div.asset?.ticker}</td>
                    <td className="py-3 px-2 sm:px-4 text-gray-400 capitalize text-sm">{div.dividend_type}</td>
                    <td className="py-3 px-2 sm:px-4 text-right text-white text-sm">
                      {div.value_per_share.toFixed(4)}
                    </td>
                    <td className="py-3 px-2 sm:px-4 text-right text-cyan-400 font-semibold text-sm">
                      {div.total_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AddDividendModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={loadData}
        assets={assets}
      />
    </div>
  );
}
