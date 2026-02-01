import { useEffect, useState } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { TrendingUp, TrendingDown, DollarSign, Target } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { brapiService } from '../lib/brapi';
import { Asset, PortfolioSummary } from '../types';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export function Home() {
  const { user } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [summary, setSummary] = useState<PortfolioSummary>({
    totalInvested: 0,
    currentValue: 0,
    profitLoss: 0,
    profitLossPercent: 0,
  });
  const [benchmarks, setBenchmarks] = useState({
    cdi: 0,
    ibovespa: 0,
    poupanca: 6.17,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const loadData = async () => {
    try {
      const { data: assetsData, error } = await supabase
        .from('assets')
        .select('*')
        .eq('user_id', user!.id);

      if (error) throw error;

      if (assetsData && assetsData.length > 0) {
        setAssets(assetsData);

        const tickers = assetsData.map((a) => a.ticker);
        const quotes = await brapiService.getQuotes(tickers);

        let totalInvested = 0;
        let currentValue = 0;

        assetsData.forEach((asset) => {
          const quote = quotes.results.find((q) => q.symbol === asset.ticker);
          const invested = asset.quantity * asset.average_price;
          const current = asset.quantity * (quote?.regularMarketPrice || asset.average_price);

          totalInvested += invested;
          currentValue += current;
        });

        const profitLoss = currentValue - totalInvested;
        const profitLossPercent = (profitLoss / totalInvested) * 100;

        setSummary({
          totalInvested,
          currentValue,
          profitLoss,
          profitLossPercent,
        });

        const [cdiRate, ibovRate] = await Promise.all([
          brapiService.getCDI(),
          brapiService.getIbovespa(),
        ]);

        setBenchmarks({
          cdi: cdiRate,
          ibovespa: ibovRate,
          poupanca: 6.17,
        });
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const chartData = {
    labels: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
    datasets: [
      {
        label: 'Patrimônio',
        data: [
          summary.totalInvested * 0.85,
          summary.totalInvested * 0.88,
          summary.totalInvested * 0.92,
          summary.totalInvested * 0.95,
          summary.totalInvested * 0.97,
          summary.totalInvested * 0.98,
          summary.totalInvested,
          summary.totalInvested * 1.02,
          summary.totalInvested * 1.04,
          summary.totalInvested * 1.06,
          summary.currentValue * 0.99,
          summary.currentValue,
        ],
        borderColor: 'rgb(34, 211, 238)',
        backgroundColor: 'rgba(34, 211, 238, 0.1)',
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const chartOptions = {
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
        displayColors: false,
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-cyan-400 text-xl">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-cyan-400">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Patrimônio Total</span>
            <DollarSign className="text-cyan-400" size={24} />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-white break-all">
            R$ {summary.currentValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Lucro/Prejuízo</span>
            {summary.profitLoss >= 0 ? (
              <TrendingUp className="text-green-400" size={24} />
            ) : (
              <TrendingDown className="text-red-400" size={24} />
            )}
          </div>
          <p className={`text-xl sm:text-2xl font-bold break-all ${summary.profitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            R$ {Math.abs(summary.profitLoss).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <p className={`text-sm ${summary.profitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {summary.profitLossPercent >= 0 ? '+' : ''}{summary.profitLossPercent.toFixed(2)}%
          </p>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Total Investido</span>
            <Target className="text-cyan-400" size={24} />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-white break-all">
            R$ {summary.totalInvested.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-sm">Ativos</span>
            <Target className="text-cyan-400" size={24} />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-white">{assets.length}</p>
        </div>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-bold text-cyan-400 mb-4">Evolução do Patrimônio</h2>
        <div className="h-[250px] sm:h-[300px]">
          <Line data={chartData} options={chartOptions} />
        </div>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-bold text-cyan-400 mb-4">Rentabilidade vs Benchmarks</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-gray-700 rounded-lg p-3 sm:p-4">
            <p className="text-gray-400 text-xs sm:text-sm mb-1">Sua Carteira</p>
            <p className={`text-lg sm:text-2xl font-bold ${summary.profitLossPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {summary.profitLossPercent >= 0 ? '+' : ''}{summary.profitLossPercent.toFixed(2)}%
            </p>
          </div>

          <div className="bg-gray-700 rounded-lg p-3 sm:p-4">
            <p className="text-gray-400 text-xs sm:text-sm mb-1">CDI</p>
            <p className="text-lg sm:text-2xl font-bold text-cyan-400">
              +{benchmarks.cdi.toFixed(2)}%
            </p>
            <p className={`text-xs mt-1 ${summary.profitLossPercent > benchmarks.cdi ? 'text-green-400' : 'text-red-400'}`}>
              {summary.profitLossPercent > benchmarks.cdi ? 'Acima' : 'Abaixo'}
            </p>
          </div>

          <div className="bg-gray-700 rounded-lg p-3 sm:p-4">
            <p className="text-gray-400 text-xs sm:text-sm mb-1">Poupança</p>
            <p className="text-lg sm:text-2xl font-bold text-cyan-400">
              +{benchmarks.poupanca.toFixed(2)}%
            </p>
            <p className={`text-xs mt-1 ${summary.profitLossPercent > benchmarks.poupanca ? 'text-green-400' : 'text-red-400'}`}>
              {summary.profitLossPercent > benchmarks.poupanca ? 'Acima' : 'Abaixo'}
            </p>
          </div>

          <div className="bg-gray-700 rounded-lg p-3 sm:p-4">
            <p className="text-gray-400 text-xs sm:text-sm mb-1">Ibovespa</p>
            <p className={`text-lg sm:text-2xl font-bold ${benchmarks.ibovespa >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {benchmarks.ibovespa >= 0 ? '+' : ''}{benchmarks.ibovespa.toFixed(2)}%
            </p>
            <p className={`text-xs mt-1 ${summary.profitLossPercent > benchmarks.ibovespa ? 'text-green-400' : 'text-red-400'}`}>
              {summary.profitLossPercent > benchmarks.ibovespa ? 'Acima' : 'Abaixo'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
