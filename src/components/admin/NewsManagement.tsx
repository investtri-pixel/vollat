import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Eye, EyeOff, Link as LinkIcon } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { supabase } from '../../lib/supabase';

interface CustomNews {
  id: string;
  title: string;
  description: string;
  content: string;
  url: string;
  image_url: string;
  source: string;
  category: string;
  relevance: 'high' | 'medium' | 'low';
  published_at: string;
  created_by: string;
  created_at: string;
  is_active: boolean;
  user_profiles?: {
    email: string;
  };
}

const CATEGORIES = [
  { id: 'economia-brasil', name: 'Economia Brasil' },
  { id: 'economia-global', name: 'Economia Global' },
  { id: 'mercado-global', name: 'Mercado Global' },
];

export function NewsManagement() {
  const [news, setNews] = useState<CustomNews[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingNews, setEditingNews] = useState<CustomNews | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    content: '',
    url: '',
    image_url: 'https://images.pexels.com/photos/534216/pexels-photo-534216.jpeg',
    source: 'Vollat Admin',
    category: 'economia-brasil',
    relevance: 'medium' as 'high' | 'medium' | 'low',
    is_active: true,
  });

  useEffect(() => {
    loadNews();
  }, []);

  const loadNews = async () => {
    try {
      setLoading(true);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-operations?action=get_custom_news`;
      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(apiUrl, {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      if (data.success) {
        setNews(data.news);
      }
    } catch (error) {
      console.error('Error loading news:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-operations?action=${
        editingNews ? 'update_news' : 'create_news'
      }`;
      const { data: { session } } = await supabase.auth.getSession();

      const payload = editingNews
        ? { id: editingNews.id, ...formData }
        : formData;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (data.success) {
        await loadNews();
        resetForm();
      }
    } catch (error) {
      console.error('Error saving news:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta notícia?')) return;

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/admin-operations?action=delete_news`;
      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id }),
      });

      const data = await response.json();
      if (data.success) {
        await loadNews();
      }
    } catch (error) {
      console.error('Error deleting news:', error);
    }
  };

  const startEdit = (newsItem: CustomNews) => {
    setEditingNews(newsItem);
    setFormData({
      title: newsItem.title,
      description: newsItem.description || '',
      content: newsItem.content || '',
      url: newsItem.url || '',
      image_url: newsItem.image_url,
      source: newsItem.source,
      category: newsItem.category,
      relevance: newsItem.relevance,
      is_active: newsItem.is_active,
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingNews(null);
    setFormData({
      title: '',
      description: '',
      content: '',
      url: '',
      image_url: 'https://images.pexels.com/photos/534216/pexels-photo-534216.jpeg',
      source: 'Vollat Admin',
      category: 'economia-brasil',
      relevance: 'medium',
      is_active: true,
    });
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "d 'de' MMMM 'às' HH:mm", { locale: ptBR });
    } catch {
      return 'Data não disponível';
    }
  };

  if (loading) {
    return <div className="text-cyan-400">Carregando notícias...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Gerenciamento de Notícias</h2>
          <p className="text-gray-400">Criar e editar notícias personalizadas</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-medium transition-colors"
        >
          <Plus size={20} />
          {showForm ? 'Cancelar' : 'Nova Notícia'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-800 border border-gray-700 rounded-lg p-6 space-y-4">
          <h3 className="text-xl font-bold text-white mb-4">
            {editingNews ? 'Editar Notícia' : 'Nova Notícia'}
          </h3>

          <div>
            <label className="block text-gray-300 mb-2">Título *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-2">Descrição Curta</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-2">Conteúdo Completo</label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={4}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-300 mb-2">URL da Notícia</label>
              <input
                type="url"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">URL da Imagem</label>
              <input
                type="url"
                value={formData.image_url}
                onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-300 mb-2">Categoria</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Relevância</label>
              <select
                value={formData.relevance}
                onChange={(e) => setFormData({ ...formData, relevance: e.target.value as any })}
                className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="high">Alta</option>
                <option value="medium">Média</option>
                <option value="low">Baixa</option>
              </select>
            </div>

            <div>
              <label className="block text-gray-300 mb-2">Status</label>
              <select
                value={formData.is_active ? 'active' : 'inactive'}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
                className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="active">Ativa</option>
                <option value="inactive">Inativa</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="px-6 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-medium transition-colors"
            >
              {editingNews ? 'Atualizar' : 'Criar'} Notícia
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
        {news.map((item) => (
          <div
            key={item.id}
            className="bg-gray-800 border border-gray-700 rounded-lg p-6 hover:border-cyan-400 transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-bold text-white">{item.title}</h3>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                      item.is_active
                        ? 'bg-green-900 text-green-300'
                        : 'bg-gray-700 text-gray-400'
                    }`}
                  >
                    {item.is_active ? <Eye size={12} /> : <EyeOff size={12} />}
                    {item.is_active ? 'Ativa' : 'Inativa'}
                  </span>
                  <span className="px-2 py-1 bg-cyan-900 text-cyan-300 rounded text-xs font-medium">
                    {item.relevance === 'high' ? 'Alta' : item.relevance === 'medium' ? 'Média' : 'Baixa'}
                  </span>
                </div>
                {item.description && (
                  <p className="text-gray-400 mb-3">{item.description}</p>
                )}
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span>Por: {item.user_profiles?.email || 'Desconhecido'}</span>
                  <span>•</span>
                  <span>{formatDate(item.created_at)}</span>
                  {item.url && (
                    <>
                      <span>•</span>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                      >
                        <LinkIcon size={14} />
                        Link
                      </a>
                    </>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => startEdit(item)}
                  className="p-2 bg-gray-700 hover:bg-gray-600 text-cyan-400 rounded transition-colors"
                >
                  <Edit2 size={18} />
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-2 bg-gray-700 hover:bg-red-600 text-red-400 hover:text-white rounded transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {news.length === 0 && (
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-8 text-center">
          <p className="text-gray-400">Nenhuma notícia personalizada criada ainda.</p>
        </div>
      )}
    </div>
  );
}
