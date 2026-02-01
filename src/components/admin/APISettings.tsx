import { useEffect, useState } from 'react';
import { Key, Plus, Edit2, Trash2, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface APISetting {
  id: string;
  key_name: string;
  key_value: string;
  description: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export function APISettings() {
  const [settings, setSettings] = useState<APISetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingKey, setEditingKey] = useState<APISetting | null>(null);
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());
  const [formData, setFormData] = useState({
    key_name: '',
    key_value: '',
    description: '',
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('api_settings')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSettings(data || []);
    } catch (error) {
      console.error('Error loading API settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingKey) {
        const { error } = await supabase
          .from('api_settings')
          .update({
            key_value: formData.key_value,
            description: formData.description,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingKey.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('api_settings')
          .insert({
            key_name: formData.key_name,
            key_value: formData.key_value,
            description: formData.description,
            created_by: (await supabase.auth.getUser()).data.user?.id,
          });

        if (error) throw error;
      }

      await loadSettings();
      resetForm();
    } catch (error) {
      console.error('Error saving API setting:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta chave API?')) return;

    try {
      const { error } = await supabase
        .from('api_settings')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await loadSettings();
    } catch (error) {
      console.error('Error deleting API setting:', error);
    }
  };

  const startEdit = (setting: APISetting) => {
    setEditingKey(setting);
    setFormData({
      key_name: setting.key_name,
      key_value: setting.key_value,
      description: setting.description || '',
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingKey(null);
    setFormData({
      key_name: '',
      key_value: '',
      description: '',
    });
  };

  const toggleKeyVisibility = (id: string) => {
    setVisibleKeys((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const maskKey = (key: string) => {
    if (key.length <= 8) return '•'.repeat(key.length);
    return key.substring(0, 4) + '•'.repeat(key.length - 8) + key.substring(key.length - 4);
  };

  if (loading) {
    return <div className="text-cyan-400">Carregando configurações de API...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Configurações de API</h2>
          <p className="text-gray-400">Gerenciar chaves de API de forma segura</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-medium transition-colors"
        >
          <Plus size={20} />
          {showForm ? 'Cancelar' : 'Nova Chave'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-800 border border-gray-700 rounded-lg p-6 space-y-4">
          <h3 className="text-xl font-bold text-white mb-4">
            {editingKey ? 'Editar Chave API' : 'Nova Chave API'}
          </h3>

          <div>
            <label className="block text-gray-300 mb-2">Nome da Chave *</label>
            <input
              type="text"
              value={formData.key_name}
              onChange={(e) => setFormData({ ...formData, key_name: e.target.value })}
              disabled={!!editingKey}
              required
              placeholder="ex: ALPHA_VANTAGE_API_KEY"
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-cyan-400 disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-2">Valor da Chave *</label>
            <input
              type="password"
              value={formData.key_value}
              onChange={(e) => setFormData({ ...formData, key_value: e.target.value })}
              required
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-2">Descrição</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              placeholder="Descrição da chave e seu propósito..."
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="px-6 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-medium transition-colors"
            >
              {editingKey ? 'Atualizar' : 'Criar'} Chave
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {settings.map((setting) => (
          <div
            key={setting.id}
            className="bg-gray-800 border border-gray-700 rounded-lg p-6 hover:border-cyan-400 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 flex-1">
                <div className="p-2 bg-gray-700 rounded-lg">
                  <Key size={20} className="text-cyan-400" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-white mb-1">{setting.key_name}</h3>
                  {setting.description && (
                    <p className="text-gray-400 text-sm mb-3">{setting.description}</p>
                  )}
                  <div className="flex items-center gap-3">
                    <code className="px-3 py-1 bg-gray-900 rounded text-sm font-mono text-cyan-400">
                      {visibleKeys.has(setting.id) ? setting.key_value : maskKey(setting.key_value)}
                    </code>
                    <button
                      onClick={() => toggleKeyVisibility(setting.id)}
                      className="p-1 text-gray-400 hover:text-cyan-400 transition-colors"
                    >
                      {visibleKeys.has(setting.id) ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => startEdit(setting)}
                  className="p-2 bg-gray-700 hover:bg-gray-600 text-cyan-400 rounded transition-colors"
                >
                  <Edit2 size={18} />
                </button>
                <button
                  onClick={() => handleDelete(setting.id)}
                  className="p-2 bg-gray-700 hover:bg-red-600 text-red-400 hover:text-white rounded transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {settings.length === 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-8 text-center">
          <p className="text-gray-400">Nenhuma chave API configurada ainda.</p>
        </div>
      )}
    </div>
  );
}
