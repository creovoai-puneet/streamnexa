import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Calendar, Clock } from 'lucide-react';
import { BLOG_ARTICLES } from '../data/catalog';
import { buildBreadcrumbSchema, useSeo } from '../lib/seo';
import { SITE_URL } from '../lib/supabase';

export function BlogPage() {
  const { slug } = useParams<{ slug?: string }>();
  const article = slug ? BLOG_ARTICLES.find((a) => a.slug === slug) : undefined;

  useSeo({
    title: article
      ? `${article.title} | STREAMNEXA Blog`
      : 'STREAMNEXA Blog — Creator Growth, Multi-Streaming & SEO Guides',
    description:
      article?.excerpt ||
      'Original guides on launching a zero-budget creator channel, legal open cinema, multi-streaming embeds, and Google Search Console SEO.',
    path: article ? `/blog/${article.slug}` : '/blog',
    type: article ? 'article' : 'website',
    jsonLd: article
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: article.title,
            description: article.excerpt,
            datePublished: article.publishedAt,
            author: { '@type': 'Organization', name: article.author },
            publisher: { '@type': 'Organization', name: 'STREAMNEXA', url: SITE_URL },
          },
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Blog', path: '/blog' },
            { name: article.title, path: `/blog/${article.slug}` },
          ]),
        ]
      : buildBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ]),
  });

  if (article) {
    return (
      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-xs text-cyan-300 hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Creator Guides
        </Link>

        <header className="space-y-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            {article.category}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
            {article.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span>{article.author}</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {article.publishedAt}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {article.readTime}
            </span>
          </div>
          <img
            src={article.coverImage}
            alt={article.title}
            className="w-full aspect-video object-cover rounded-2xl border border-white/10"
          />
        </header>

        <div className="space-y-6">
          {article.sections.map((sec) => (
            <section key={sec.heading} className="space-y-2">
              <h2 className="font-display text-xl font-bold text-white">{sec.heading}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>

        <div className="rounded-2xl bg-[#091022] border border-cyan-400/25 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-white">
              Ready to launch your free global creator channel?
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Claim your indexable /creator/username page on STREAMNEXA at ₹0 cost.
            </p>
          </div>
          <Link
            to="/studio"
            className="px-4 py-2.5 rounded-xl bg-cyan-400 text-[#050914] text-xs font-semibold text-center shrink-0"
          >
            Open Creator Studio
          </Link>
        </div>
      </article>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cyan-400">
          <BookOpen className="w-4 h-4" />
          Original Editorial & SEO Guides
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
          STREAMNEXA Creator & Streaming Blog
        </h1>
        <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
          Practical guides for independent streamers, open-licensed filmmakers, and zero-budget platform growth.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {BLOG_ARTICLES.map((post) => (
          <Link
            key={post.slug}
            to={`/blog/${post.slug}`}
            className="rounded-2xl bg-[#091022] border border-white/10 hover:border-cyan-400/40 overflow-hidden transition flex flex-col"
          >
            <img src={post.coverImage} alt={post.title} className="w-full aspect-video object-cover" />
            <div className="p-6 space-y-2.5 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-cyan-400 font-semibold uppercase">
                  <span>{post.category}</span>
                  <span className="text-slate-400">{post.readTime}</span>
                </div>
                <h2 className="font-display text-xl font-bold text-white">{post.title}</h2>
                <p className="text-xs text-slate-400 leading-relaxed">{post.excerpt}</p>
              </div>
              <span className="text-xs font-semibold text-cyan-300 pt-2">Read Article →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
