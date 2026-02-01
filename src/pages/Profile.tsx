import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { User, Info, Shield, HelpCircle, FileText, Key, Mail, Calendar, Camera, Upload } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function Profile() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'profile';
  const { user, userProfile } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const tabs = [
    { id: 'profile', label: 'Meu Perfil', icon: User },
    { id: 'info', label: 'Informações', icon: Info },
    { id: 'privacy', label: 'Privacidade', icon: Shield },
    { id: 'help', label: 'Ajuda', icon: HelpCircle },
    { id: 'about', label: 'Sobre', icon: FileText },
    { id: 'password', label: 'Alterar Senha', icon: Key },
  ];

  const setActiveTab = (tabId: string) => {
    setSearchParams({ tab: tabId });
  };

  useEffect(() => {
    if (userProfile?.avatar_url) {
      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(userProfile.avatar_url);
      setAvatarUrl(data.publicUrl);
    }
  }, [userProfile]);

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      if (!event.target.files || event.target.files.length === 0) {
        return;
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${user?.id}/avatar.${fileExt}`;

      setUploadingAvatar(true);

      if (userProfile?.avatar_url) {
        await supabase.storage
          .from('avatars')
          .remove([userProfile.avatar_url]);
      }

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { error: updateError } = await supabase
        .from('user_profiles')
        .update({ avatar_url: fileName })
        .eq('id', user?.id);

      if (updateError) throw updateError;

      const { data } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      setAvatarUrl(data.publicUrl);
      window.location.reload();
    } catch (error: any) {
      alert('Erro ao fazer upload da foto: ' + error.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword.length < 6) {
      setPasswordError('A nova senha deve ter no mínimo 6 caracteres');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('As senhas não coincidem');
      return;
    }

    try {
      setChangingPassword(true);

      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      setPasswordSuccess('Senha alterada com sucesso!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      setPasswordError(error.message || 'Erro ao alterar senha');
    } finally {
      setChangingPassword(false);
    }
  };

  const getInitials = () => {
    if (!user?.email) return 'U';
    const email = user.email;
    const parts = email.split('@')[0].split('.');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return email.substring(0, 2).toUpperCase();
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
        <h1 className="text-3xl font-bold text-white mb-2">Configurações</h1>
        <p className="text-gray-400">Gerencie suas preferências e informações da conta</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
            <nav className="flex flex-col">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-4 py-3 text-left transition-colors border-b border-gray-700 last:border-b-0 ${
                    activeTab === tab.id
                      ? 'bg-cyan-500/10 text-cyan-400 border-l-4 border-l-cyan-400'
                      : 'text-gray-300 hover:bg-gray-750 hover:text-white'
                  }`}
                >
                  <tab.icon size={20} />
                  <span className="font-medium">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-6">
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div className="flex items-center gap-6 pb-6 border-b border-gray-700">
                  <div className="relative group">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Avatar"
                        className="w-24 h-24 rounded-full object-cover border-4 border-cyan-500"
                      />
                    ) : (
                      <div className="flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-bold text-3xl border-4 border-cyan-500">
                        {getInitials()}
                      </div>
                    )}
                    <label
                      htmlFor="avatar-upload"
                      className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      {uploadingAvatar ? (
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                      ) : (
                        <Camera size={32} className="text-white" />
                      )}
                    </label>
                    <input
                      id="avatar-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      disabled={uploadingAvatar}
                      className="hidden"
                    />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold text-white mb-1">
                      {userProfile?.full_name || user?.email?.split('@')[0]}
                    </h2>
                    <p className="text-gray-400 mb-2">{userProfile?.role || 'Cliente'}</p>
                    <p className="text-sm text-cyan-400 flex items-center gap-2">
                      <Upload size={16} />
                      Clique na foto para alterar
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-900 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <Mail size={20} className="text-cyan-400" />
                      <span className="text-gray-400 text-sm">Email</span>
                    </div>
                    <p className="text-white font-medium">{user?.email}</p>
                  </div>

                  <div className="bg-gray-900 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <User size={20} className="text-cyan-400" />
                      <span className="text-gray-400 text-sm">Função</span>
                    </div>
                    <p className="text-white font-medium">{userProfile?.role || 'Cliente'}</p>
                  </div>

                  <div className="bg-gray-900 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <Calendar size={20} className="text-cyan-400" />
                      <span className="text-gray-400 text-sm">Membro desde</span>
                    </div>
                    <p className="text-white font-medium">
                      {userProfile?.created_at
                        ? format(new Date(userProfile.created_at), "d 'de' MMMM 'de' yyyy", { locale: ptBR })
                        : 'Data não disponível'}
                    </p>
                  </div>

                  <div className="bg-gray-900 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-2">
                      <Shield size={20} className="text-cyan-400" />
                      <span className="text-gray-400 text-sm">Status</span>
                    </div>
                    <p className="text-white font-medium">
                      {userProfile?.status === 'active' ? 'Ativo' : 'Inativo'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'info' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-white">Informações do Site</h2>
                <div className="prose prose-invert max-w-none">
                  <div className="bg-gray-900 rounded-lg p-6 space-y-4">
                    <div>
                      <h3 className="text-xl font-semibold text-cyan-400 mb-2">Sobre a Vollat</h3>
                      <p className="text-gray-300 leading-relaxed">
                        A Vollat é uma plataforma completa de gestão de investimentos que permite acompanhar
                        sua carteira de ações, FIIs, criptomoedas e ETFs em tempo real.
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-cyan-400 mb-2">Funcionalidades</h3>
                      <ul className="list-disc list-inside text-gray-300 space-y-2">
                        <li>Acompanhamento de carteira em tempo real</li>
                        <li>Controle de proventos (dividendos, JCP, rendimentos)</li>
                        <li>Notícias do mercado financeiro</li>
                        <li>Painel administrativo completo</li>
                        <li>Gestão de usuários e permissões</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-white">Privacidade e Segurança</h2>
                <div className="prose prose-invert max-w-none">
                  <div className="bg-gray-900 rounded-lg p-6 space-y-4">
                    <div>
                      <h3 className="text-xl font-semibold text-cyan-400 mb-2">Proteção de Dados</h3>
                      <p className="text-gray-300 leading-relaxed">
                        Seus dados são protegidos com criptografia de ponta a ponta e armazenados de forma
                        segura em servidores certificados.
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xl font-semibold text-cyan-400 mb-2">Privacidade</h3>
                      <ul className="list-disc list-inside text-gray-300 space-y-2">
                        <li>Não compartilhamos seus dados com terceiros</li>
                        <li>Autenticação segura via Supabase</li>
                        <li>Controle total sobre suas informações</li>
                        <li>Política de senha forte</li>
                        <li>Recuperação de senha segura via email</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'help' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-white">Central de Ajuda</h2>
                <div className="prose prose-invert max-w-none">
                  <div className="bg-gray-900 rounded-lg p-6 space-y-4">
                    <div>
                      <h3 className="text-xl font-semibold text-cyan-400 mb-2">Perguntas Frequentes</h3>
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-white font-medium mb-1">Como adicionar um ativo na carteira?</h4>
                          <p className="text-gray-300 text-sm">
                            Vá até a página "Carteira" e clique no botão "Adicionar Ativo". Preencha as
                            informações do ticker, quantidade e preço médio.
                          </p>
                        </div>
                        <div>
                          <h4 className="text-white font-medium mb-1">Como registrar proventos?</h4>
                          <p className="text-gray-300 text-sm">
                            Na página "Proventos", clique em "Adicionar Provento" e preencha os dados do
                            dividendo ou rendimento recebido.
                          </p>
                        </div>
                        <div>
                          <h4 className="text-white font-medium mb-1">Esqueci minha senha, o que fazer?</h4>
                          <p className="text-gray-300 text-sm">
                            Entre em contato com um administrador do sistema para solicitar um link de
                            recuperação de senha.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'about' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-white">Sobre</h2>
                <div className="prose prose-invert max-w-none">
                  <div className="bg-gray-900 rounded-lg p-6 space-y-4">
                    <div className="text-center">
                      <h3 className="text-4xl font-bold text-cyan-400 mb-2">Vollat</h3>
                      <p className="text-gray-400 mb-6">Versão 1.0.0</p>
                    </div>
                    <div>
                      <p className="text-gray-300 leading-relaxed">
                        Plataforma de gestão de investimentos desenvolvida para facilitar o acompanhamento
                        de carteiras de ações, fundos imobiliários, criptomoedas e ETFs.
                      </p>
                    </div>
                    <div className="pt-4 border-t border-gray-700">
                      <h4 className="text-white font-semibold mb-2">Tecnologias Utilizadas</h4>
                      <div className="flex flex-wrap gap-2">
                        {['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Supabase', 'Chart.js'].map((tech) => (
                          <span
                            key={tech}
                            className="px-3 py-1 bg-gray-800 border border-gray-700 rounded-full text-cyan-400 text-sm"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="pt-4 text-center text-gray-400 text-sm">
                      <p>© 2026 Vollat. Todos os direitos reservados.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'password' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-white">Alterar Senha</h2>

                <form onSubmit={handlePasswordChange} className="space-y-4">
                  {passwordError && (
                    <div className="bg-red-900/30 border border-red-700 rounded-lg p-4 text-red-300 text-sm">
                      {passwordError}
                    </div>
                  )}

                  {passwordSuccess && (
                    <div className="bg-green-900/30 border border-green-700 rounded-lg p-4 text-green-300 text-sm">
                      {passwordSuccess}
                    </div>
                  )}

                  <div>
                    <label htmlFor="newPassword" className="block text-sm font-medium text-gray-300 mb-2">
                      Nova Senha
                    </label>
                    <input
                      type="password"
                      id="newPassword"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Digite sua nova senha"
                      className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                      required
                      minLength={6}
                      disabled={changingPassword}
                    />
                    <p className="text-gray-400 text-xs mt-1">Mínimo de 6 caracteres</p>
                  </div>

                  <div>
                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-300 mb-2">
                      Confirmar Nova Senha
                    </label>
                    <input
                      type="password"
                      id="confirmPassword"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirme sua nova senha"
                      className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                      required
                      minLength={6}
                      disabled={changingPassword}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="w-full bg-cyan-500 hover:bg-cyan-600 disabled:bg-gray-700 disabled:cursor-not-allowed text-white py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    {changingPassword ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        Alterando...
                      </>
                    ) : (
                      <>
                        <Key size={20} />
                        Alterar Senha
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
