import { useEffect, useState } from 'react';
import { Users, Shield, UserCheck, Activity, TrendingUp, Ban } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Stats {
  total_users: number;
  active_users: number;
  banned_users: number;
  admins: number;
  editors: number;
  clients: number;
  activities_24h: number;
  new_users_this_month: number;
}

export function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-operations?action=get_stats`;
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.access_token) {
        console.error('No access token available');
        return;
      }

      const response = await fetch(apiUrl, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Error response:', response.status, errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      console.log('Stats loaded:', data);

      if (data.success) {
        setStats(data.stats);
      } else {
        console.error('Failed to load stats:', data);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-cyan-400">Carregando estatísticas...</div>;
  }

  if (!stats) {
    return <div className="text-red-400">Erro ao carregar estatísticas</div>;
  }

  const statCards = [
    {
      icon: Users,
      label: 'Total de Usuários',
      value: stats.total_users,
      color: 'bg-blue-500',
    },
    {
      icon: UserCheck,
      label: 'Usuários Ativos',
      value: stats.active_users,
      color: 'bg-green-500',
    },
    {
      icon: Ban,
      label: 'Usuários Banidos',
      value: stats.banned_users,
      color: 'bg-red-500',
    },
    {
      icon: Shield,
      label: 'Administradores',
      value: stats.admins,
      color: 'bg-purple-500',
    },
    {
      icon: Activity,
      label: 'Atividades (24h)',
      value: stats.activities_24h,
      color: 'bg-cyan-500',
    },
    {
      icon: TrendingUp,
      label: 'Novos Usuários (Mês)',
      value: stats.new_users_this_month,
      color: 'bg-orange-500',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Dashboard do Administrador</h2>
        <p className="text-gray-400">Visão geral do sistema e estatísticas</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div
              key={index}
              className="bg-gray-800 border border-gray-700 rounded-lg p-6 hover:border-cyan-400 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm mb-1">{card.label}</p>
                  <p className="text-3xl font-bold text-white">{card.value}</p>
                </div>
                <div className={`${card.color} p-3 rounded-lg`}>
                  <Icon className="text-white" size={24} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-lg p-6">
        <h3 className="text-xl font-bold text-white mb-4">Distribuição de Funções</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-gray-300">Administradores</span>
            <div className="flex items-center gap-3">
              <div className="w-48 bg-gray-700 rounded-full h-2">
                <div
                  className="bg-purple-500 h-2 rounded-full"
                  style={{ width: `${(stats.admins / stats.total_users) * 100}%` }}
                />
              </div>
              <span className="text-white font-medium w-12 text-right">{stats.admins}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-300">Editores</span>
            <div className="flex items-center gap-3">
              <div className="w-48 bg-gray-700 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full"
                  style={{ width: `${(stats.editors / stats.total_users) * 100}%` }}
                />
              </div>
              <span className="text-white font-medium w-12 text-right">{stats.editors}</span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-300">Clientes</span>
            <div className="flex items-center gap-3">
              <div className="w-48 bg-gray-700 rounded-full h-2">
                <div
                  className="bg-cyan-500 h-2 rounded-full"
                  style={{ width: `${(stats.clients / stats.total_users) * 100}%` }}
                />
              </div>
              <span className="text-white font-medium w-12 text-right">{stats.clients}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
