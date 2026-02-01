import { useEffect, useState } from 'react';
import { Search, ExternalLink, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface NewsArticle {
  id: string;
  title: string;
  description: string;
  content: string;
  url: string;
  imageUrl: string;
  source: string;
  category: string;
  publishedAt: string;
  relevance: 'high' | 'medium' | 'low';
}

export function News() {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadNews();
    const interval = setInterval(loadNews, 300000);
    return () => clearInterval(interval);
  }, [searchQuery]);

  const loadNews = async () => {
    try {
      setLoading(true);
      setError('');

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fetch-news`;
      const params = new URLSearchParams();

      if (searchQuery) {
        params.append('search', searchQuery);
      }

      const response = await fetch(`${apiUrl}?${params.toString()}`);

      if (!response.ok) {
        throw new Error('Erro ao carregar notícias');
      }

      const data = await response.json();

      if (data.success && data.articles) {
        setArticles(data.articles);
      } else {
        setArticles([]);
      }
    } catch (err) {
      console.error('Error loading news:', err);
      setError('Erro ao carregar notícias. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const featuredArticle = articles.find(a => a.relevance === 'high');
  const otherArticles = articles.filter(a => a.relevance !== 'high');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadNews();
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "d 'de' MMMM 'às' HH:mm", { locale: ptBR });
    } catch {
      return 'Data não disponível';
    }
  };

  if (loading && articles.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-cyan-400 text-xl">Carregando notícias...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-cyan-400">Notícias</h1>

        <form onSubmit={handleSearch} className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar notícias..."
              className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </form>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-900 rounded-lg p-4 text-red-400">
          {error}
        </div>
      )}

      {articles.length === 0 && !loading && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl p-8 text-center">
          <p className="text-gray-400">Nenhuma notícia encontrada.</p>
        </div>
      )}

      {featuredArticle && (
        <div className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden hover:border-cyan-400 transition-colors">
          <div className="grid md:grid-cols-2 gap-0">
            <div className="relative h-64 md:h-auto">
              <img
                src={featuredArticle.imageUrl}
                alt={featuredArticle.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = 'https://images.pexels.com/photos/534216/pexels-photo-534216.jpeg';
                }}
              />
              <div className="absolute top-4 left-4">
                <span className="bg-cyan-400 text-gray-900 px-3 py-1 rounded-full text-xs font-bold">
                  DESTAQUE
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-3 text-sm text-gray-400">
                  <span className="text-cyan-400 font-medium">{featuredArticle.source}</span>
                  <span className="flex items-center gap-1">
                    <Clock size={14} />
                    {formatDate(featuredArticle.publishedAt)}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4 leading-tight">
                  {featuredArticle.title}
                </h2>

                <p className="text-gray-300 text-base sm:text-lg leading-relaxed mb-6">
                  {featuredArticle.description}
                </p>
              </div>

              <a
                href={featuredArticle.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 font-medium transition-colors"
              >
                Ler notícia completa
                <ExternalLink size={18} />
              </a>
            </div>
          </div>
        </div>
      )}

      {otherArticles.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {otherArticles.map((article) => (
            <div
              key={article.id}
              className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden hover:border-cyan-400 transition-colors flex flex-col"
            >
              <div className="relative h-48">
                <img
                  src={article.imageUrl}
                  alt={article.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = 'https://images.pexels.com/photos/534216/pexels-photo-534216.jpeg';
                  }}
                />
              </div>

              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-center gap-2 mb-2 text-xs text-gray-400">
                  <span className="text-cyan-400 font-medium">{article.source}</span>
                  <span className="flex items-center gap-1">
                    <Clock size={12} />
                    {formatDate(article.publishedAt)}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white mb-2 leading-tight line-clamp-2">
                  {article.title}
                </h3>

                <p className="text-gray-400 text-sm leading-relaxed mb-4 line-clamp-3 flex-1">
                  {article.description}
                </p>

                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 text-sm font-medium transition-colors mt-auto"
                >
                  Ler mais
                  <ExternalLink size={14} />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {loading && articles.length > 0 && (
        <div className="text-center py-4">
          <span className="text-gray-400 text-sm">Atualizando notícias...</span>
        </div>
      )}
    </div>
  );
}
