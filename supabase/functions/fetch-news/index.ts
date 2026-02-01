import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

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

const RSS_FEEDS = {
  infomoney: 'https://www.infomoney.com.br/feed/',
  valor: 'https://valor.globo.com/rss/',
  g1economia: 'https://g1.globo.com/economia/index.xml',
  reuters: 'https://www.reutersagency.com/feed/',
};

async function parseRSSFeed(url: string, category: string): Promise<NewsArticle[]> {
  try {
    const response = await fetch(url);
    const text = await response.text();

    const articles: NewsArticle[] = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    const items = text.match(itemRegex);

    if (items) {
      for (let i = 0; i < Math.min(items.length, 10); i++) {
        const item = items[i];

        const title = item.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.replace(/<!\[CDATA\[(.*?)\]\]>/, '$1').trim() || '';
        const description = item.match(/<description>([\s\S]*?)<\/description>/)?.[1]?.replace(/<!\[CDATA\[(.*?)\]\]>/, '$1').trim() || '';
        const link = item.match(/<link>([\s\S]*?)<\/link>/)?.[1]?.trim() || '';
        const pubDate = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1]?.trim() || new Date().toISOString();

        const imageMatch = item.match(/<enclosure url="(.*?)"/) || item.match(/<media:content url="(.*?)"/);
        const imageUrl = imageMatch?.[1] || 'https://images.pexels.com/photos/534216/pexels-photo-534216.jpeg';

        if (title && link) {
          articles.push({
            id: `${Date.now()}-${i}`,
            title: title.replace(/<[^>]*>/g, ''),
            description: description.replace(/<[^>]*>/g, '').substring(0, 200),
            content: description.replace(/<[^>]*>/g, ''),
            url: link,
            imageUrl,
            source: new URL(url).hostname,
            category,
            publishedAt: new Date(pubDate).toISOString(),
            relevance: i === 0 ? 'high' : (i < 3 ? 'medium' : 'low'),
          });
        }
      }
    }

    return articles;
  } catch (error) {
    console.error(`Error parsing RSS feed ${url}:`, error);
    return [];
  }
}

async function fetchNewsFromMultipleSources(category?: string, searchQuery?: string): Promise<NewsArticle[]> {
  try {
    const allArticles: NewsArticle[] = [];

    const feedPromises = [
      parseRSSFeed(RSS_FEEDS.infomoney, 'economia-brasil'),
      parseRSSFeed(RSS_FEEDS.g1economia, 'economia-brasil'),
    ];

    const results = await Promise.allSettled(feedPromises);

    results.forEach((result) => {
      if (result.status === 'fulfilled') {
        allArticles.push(...result.value);
      }
    });

    let filteredArticles = allArticles;

    if (category && category !== 'all') {
      filteredArticles = filteredArticles.filter(article => article.category === category);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filteredArticles = filteredArticles.filter(article =>
        article.title.toLowerCase().includes(query) ||
        article.description.toLowerCase().includes(query)
      );
    }

    filteredArticles.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    if (filteredArticles.length > 0 && !searchQuery) {
      filteredArticles[0].relevance = 'high';
    }

    return filteredArticles;
  } catch (error) {
    console.error('Error fetching news:', error);
    return getMockNews(category, searchQuery);
  }
}

function getMockNews(category?: string, searchQuery?: string): NewsArticle[] {
  const mockArticles: NewsArticle[] = [
    {
      id: '1',
      title: 'Ibovespa fecha em alta com otimismo sobre economia brasileira',
      description: 'O principal índice da bolsa brasileira registrou valorização de 2,3% impulsionado por dados positivos do PIB e expectativas de corte na taxa Selic.',
      content: 'O Ibovespa encerrou o pregão desta quinta-feira com alta expressiva, refletindo o otimismo dos investidores...',
      url: 'https://www.infomoney.com.br/mercados/',
      imageUrl: 'https://images.pexels.com/photos/534216/pexels-photo-534216.jpeg',
      source: 'InfoMoney',
      category: 'economia-brasil',
      publishedAt: new Date().toISOString(),
      relevance: 'high',
    },
    {
      id: '2',
      title: 'Dólar cai para R$ 5,65 com entrada de recursos externos',
      description: 'Moeda americana recua frente ao real com fluxo positivo de investimentos estrangeiros no mercado brasileiro.',
      content: 'O dólar comercial fechou em queda...',
      url: 'https://www.valor.com.br/financas/',
      imageUrl: 'https://images.pexels.com/photos/259027/pexels-photo-259027.jpeg',
      source: 'Valor Econômico',
      category: 'economia-brasil',
      publishedAt: new Date(Date.now() - 3600000).toISOString(),
      relevance: 'medium',
    },
    {
      id: '3',
      title: 'Federal Reserve mantém juros e sinaliza cautela',
      description: 'Banco central americano decide por manter taxa de juros no patamar atual enquanto avalia dados de inflação.',
      content: 'O Fed decidiu manter as taxas de juros...',
      url: 'https://www.reuters.com/markets/',
      imageUrl: 'https://images.pexels.com/photos/210607/pexels-photo-210607.jpeg',
      source: 'Reuters',
      category: 'economia-global',
      publishedAt: new Date(Date.now() - 7200000).toISOString(),
      relevance: 'medium',
    },
    {
      id: '4',
      title: 'Petrobras anuncia dividendos extraordinários aos acionistas',
      description: 'Estatal brasileira aprova distribuição de R$ 15 bilhões em proventos devido aos lucros recordes do trimestre.',
      content: 'A Petrobras anunciou o pagamento de dividendos...',
      url: 'https://www.infomoney.com.br/mercados/',
      imageUrl: 'https://images.pexels.com/photos/1097456/pexels-photo-1097456.jpeg',
      source: 'InfoMoney',
      category: 'economia-brasil',
      publishedAt: new Date(Date.now() - 10800000).toISOString(),
      relevance: 'low',
    },
    {
      id: '5',
      title: 'Bitcoin supera US$ 45 mil com expectativa de ETF aprovado',
      description: 'Criptomoeda registra alta de 8% impulsionada por expectativas de aprovação de fundos negociados em bolsa nos EUA.',
      content: 'O Bitcoin ultrapassou a marca de US$ 45 mil...',
      url: 'https://www.valor.com.br/financas/',
      imageUrl: 'https://images.pexels.com/photos/844124/pexels-photo-844124.jpeg',
      source: 'Valor Econômico',
      category: 'mercado-global',
      publishedAt: new Date(Date.now() - 14400000).toISOString(),
      relevance: 'low',
    },
    {
      id: '6',
      title: 'PIB brasileiro cresce 0,9% no trimestre acima das expectativas',
      description: 'Economia surpreende analistas com crescimento robusto impulsionado pelo setor de serviços e consumo das famílias.',
      content: 'O Produto Interno Bruto do Brasil apresentou expansão...',
      url: 'https://g1.globo.com/economia/',
      imageUrl: 'https://images.pexels.com/photos/265087/pexels-photo-265087.jpeg',
      source: 'G1',
      category: 'economia-brasil',
      publishedAt: new Date(Date.now() - 18000000).toISOString(),
      relevance: 'low',
    },
  ];

  let filteredArticles = mockArticles;

  if (category && category !== 'all') {
    filteredArticles = filteredArticles.filter(article => article.category === category);
  }

  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    filteredArticles = filteredArticles.filter(article =>
      article.title.toLowerCase().includes(query) ||
      article.description.toLowerCase().includes(query)
    );
  }

  return filteredArticles;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    const url = new URL(req.url);
    const category = url.searchParams.get('category') || 'all';
    const searchQuery = url.searchParams.get('search') || '';

    const rssArticles = await fetchNewsFromMultipleSources(
      category !== 'all' ? category : undefined,
      searchQuery || undefined
    );

    let customNewsQuery = supabaseClient
      .from('custom_news')
      .select('*')
      .eq('is_active', true)
      .order('published_at', { ascending: false });

    if (category && category !== 'all') {
      customNewsQuery = customNewsQuery.eq('category', category);
    }

    const { data: customNews, error: customNewsError } = await customNewsQuery;

    let customArticles: NewsArticle[] = [];
    if (!customNewsError && customNews) {
      customArticles = customNews.map(news => ({
        id: news.id,
        title: news.title,
        description: news.description || '',
        content: news.content || '',
        url: news.url || '',
        imageUrl: news.image_url,
        source: news.source,
        category: news.category,
        publishedAt: news.published_at,
        relevance: news.relevance as 'high' | 'medium' | 'low',
      }));

      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        customArticles = customArticles.filter(article =>
          article.title.toLowerCase().includes(query) ||
          article.description.toLowerCase().includes(query)
        );
      }
    }

    const allArticles = [...customArticles, ...rssArticles];
    allArticles.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

    return new Response(
      JSON.stringify({
        success: true,
        articles: allArticles,
        total: allArticles.length
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      },
    );
  } catch (error) {
    console.error('Error in fetch-news function:', error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        articles: getMockNews(),
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      },
    );
  }
});
