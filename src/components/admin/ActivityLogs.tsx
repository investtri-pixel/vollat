import { useEffect, useState } from 'react';
import { Activity, Clock, User } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { supabase } from '../../lib/supabase';

interface ActivityLog {
  id: string;
  user_id: string;
  action: string;
  details: any;
  ip_address: string;
  created_at: string;
  user_profiles?: {
    email: string;
  };
}

const ACTION_LABELS: Record<string, string> = {
  'login': 'Login realizado',
  'logout': 'Logout realizado',
  'update_user': 'Usuário atualizado',
  'create_news': 'Notícia criada',
  'update_news': 'Notícia atualizada',
  'delete_news': 'Notícia excluída',
  'update_password': 'Senha alterada',
  'create_investment': 'Investimento criado',
  'update_investment': 'Investimento atualizado',
  'delete_investment': 'Investimento excluído',
};

export function ActivityLogs() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLogs();
    const interval = setInterval(loadLogs, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadLogs = async () => {
    try {
      setLoading(true);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-operations?action=get_logs`;
      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(apiUrl, {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      if (data.success) {
        setLogs(data.logs);
      }
    } catch (error) {
      console.error('Error loading logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "d 'de' MMMM 'às' HH:mm:ss", { locale: ptBR });
    } catch {
      return 'Data não disponível';
    }
  };

  const getActionLabel = (action: string) => {
    return ACTION_LABELS[action] || action;
  };

  const getActionColor = (action: string) => {
    if (action.includes('delete')) return 'text-red-400';
    if (action.includes('create')) return 'text-green-400';
    if (action.includes('update')) return 'text-yellow-400';
    return 'text-cyan-400';
  };

  if (loading) {
    return <div className="text-cyan-400">Carregando logs de atividade...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Logs de Atividade</h2>
          <p className="text-gray-400">Histórico de ações dos usuários (últimas 100)</p>
        </div>
        <button
          onClick={loadLogs}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-cyan-400 rounded-lg font-medium transition-colors"
        >
          Atualizar
        </button>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden">
        <div className="divide-y divide-gray-700">
          {logs.map((log) => (
            <div
              key={log.id}
              className="p-4 hover:bg-gray-750 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 flex-1">
                  <div className="p-2 bg-gray-700 rounded-lg">
                    <Activity size={20} className={getActionColor(log.action)} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`font-medium ${getActionColor(log.action)}`}>
                        {getActionLabel(log.action)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-400">
                      <span className="flex items-center gap-1">
                        <User size={14} />
                        {log.user_profiles?.email || 'Usuário desconhecido'}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock size={14} />
                        {formatDate(log.created_at)}
                      </span>
                      {log.ip_address && (
                        <>
                          <span>•</span>
                          <span>IP: {log.ip_address}</span>
                        </>
                      )}
                    </div>
                    {log.details && Object.keys(log.details).length > 0 && (
                      <details className="mt-2">
                        <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-400">
                          Ver detalhes
                        </summary>
                        <pre className="mt-2 p-2 bg-gray-900 rounded text-xs text-gray-300 overflow-x-auto">
                          {JSON.stringify(log.details, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {logs.length === 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-8 text-center">
          <p className="text-gray-400">Nenhuma atividade registrada.</p>
        </div>
      )}
    </div>
  );
}
