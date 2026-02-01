import { useState } from 'react';
import { Wrench, BarChart3, Users, Newspaper, Activity, Key, Lock, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Dashboard } from '../components/admin/Dashboard';
import { UsersManagement } from '../components/admin/UsersManagement';
import { NewsManagement } from '../components/admin/NewsManagement';
import { ActivityLogs } from '../components/admin/ActivityLogs';
import { APISettings } from '../components/admin/APISettings';
import { PasswordChange } from '../components/admin/PasswordChange';

type TabId = 'dashboard' | 'users' | 'news' | 'logs' | 'api' | 'password';

interface Tab {
  id: TabId;
  label: string;
  icon: typeof Wrench;
  component: React.ComponentType;
}

const TABS: Tab[] = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3, component: Dashboard },
  { id: 'users', label: 'Usuários', icon: Users, component: UsersManagement },
  { id: 'news', label: 'Notícias', icon: Newspaper, component: NewsManagement },
  { id: 'logs', label: 'Logs', icon: Activity, component: ActivityLogs },
  { id: 'api', label: 'API Keys', icon: Key, component: APISettings },
  { id: 'password', label: 'Alterar Senha', icon: Lock, component: PasswordChange },
];

export function Tools() {
  const { userProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');

  if (!userProfile || userProfile.role !== 'Admin') {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="bg-red-900/20 border border-red-900 rounded-lg p-8 max-w-md text-center">
          <AlertCircle className="mx-auto mb-4 text-red-400" size={48} />
          <h2 className="text-2xl font-bold text-white mb-2">Acesso Negado</h2>
          <p className="text-gray-400">
            Você não tem permissão para acessar as ferramentas administrativas.
          </p>
        </div>
      </div>
    );
  }

  const ActiveComponent = TABS.find(tab => tab.id === activeTab)?.component || Dashboard;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-gradient-to-br from-cyan-500 to-blue-500 rounded-lg">
          <Wrench className="text-white" size={32} />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-white">Ferramentas Administrativas</h1>
          <p className="text-gray-400">Gerencie usuários, conteúdo e configurações do sistema</p>
        </div>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden">
        <div className="flex overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-cyan-500 text-white border-b-2 border-cyan-400'
                    : 'text-gray-400 hover:text-cyan-400 hover:bg-gray-750'
                }`}
              >
                <Icon size={20} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded-lg p-6">
        <ActiveComponent />
      </div>
    </div>
  );
}
