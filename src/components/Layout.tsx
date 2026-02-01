import { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Briefcase, TrendingUp, Newspaper, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { UserProfileMenu } from './UserProfileMenu';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { signOut, user, userProfile } = useAuth();

  console.log('=== LAYOUT DEBUG ===');
  console.log('userProfile:', userProfile);
  console.log('role:', userProfile?.role);
  console.log('Is Admin?:', userProfile?.role === 'Admin');
  console.log('==================');

  const baseNavItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/carteira', icon: Briefcase, label: 'Carteira' },
    { to: '/proventos', icon: TrendingUp, label: 'Proventos' },
    { to: '/noticias', icon: Newspaper, label: 'Notícias' },
  ];

  const navItems = userProfile?.role === 'Admin'
    ? [...baseNavItems, { to: '/admin', icon: Settings, label: 'Admin' }]
    : baseNavItems;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <nav className="bg-gray-800 border-b border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3 sm:gap-8">
              <h1 className="text-xl sm:text-2xl font-bold text-cyan-400">Vollat</h1>

              <div className="hidden md:flex gap-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                        isActive
                          ? 'bg-cyan-500 text-white'
                          : 'text-cyan-400 hover:bg-gray-700'
                      }`
                    }
                  >
                    <item.icon size={20} />
                    <span className="font-medium">{item.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>

            <div className="flex items-center">
              <UserProfileMenu />
            </div>
          </div>
        </div>
      </nav>

      <div className="md:hidden bg-gray-800 border-b border-gray-700 sticky top-16 z-40">
        <div className="flex justify-around py-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-cyan-500 text-white'
                    : 'text-cyan-400 hover:bg-gray-700'
                }`
              }
            >
              <item.icon size={20} />
              <span className="text-xs font-medium">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        {children}
      </main>
    </div>
  );
}
