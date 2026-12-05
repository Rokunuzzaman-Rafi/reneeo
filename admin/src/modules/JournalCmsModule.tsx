import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BookOpen,
  Plus,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Sparkles,
  Eye,
  Edit3,
  Trash2,
  Copy,
  Star,
  Tag,
  User,
  LayoutGrid,
  List,
  AlertCircle,
  X,
  Check,
  ChevronRight,
  ChevronDown,
  ArrowUpRight,
  Smartphone,
  Laptop,
  Tablet,
  Headphones,
  Watch,
  HelpCircle,
  FileText,
  Quote,
  Lightbulb,
  Layers,
  ArrowUpDown,
  ExternalLink,
  Image as ImageIcon,
  Upload,
  Globe,
  Share2,
  CheckSquare,
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  ListOrdered,
  Link as LinkIcon,
  Table as TableIcon,
  Code,
  Maximize2,
  Minimize2,
  Smile,
  ShieldCheck,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { Article } from '../types';
import { AdminApi } from '../api';

interface Props {
  articles: Article[];
  backendConnected?: boolean;
  onRefresh?: () => Promise<void> | void;
  showToast: (msg: string) => void;
}

const CATEGORY_PRESETS = [
  'Buying Guides',
  'Lab Notes',
  'Hardware Teardown',
  'Battery Care',
  'Diagnostics',
  'Dhaka Market Tips',
  'Maintenance',
  'Comparisons',
  'Pricing',
];

const DEVICE_KINDS = [
  { id: 'phone', label: 'Smartphone', icon: Smartphone },
  { id: 'laptop', label: 'Laptop / Mac', icon: Laptop },
  { id: 'tablet', label: 'Tablet / iPad', icon: Tablet },
  { id: 'buds', label: 'Earbuds / Audio', icon: Headphones },
  { id: 'watch', label: 'Smartwatch', icon: Watch },
];

const TONE_PRESETS = [
  { name: 'Titanium Slate', a: '#2b3a67', b: '#7b4fa8', tone: 'titanium' },
  { name: 'Silver Steel', a: '#aeb0bb', b: '#f2f2f6', tone: 'silver' },
  { name: 'Graphite Dark', a: '#1e293b', b: '#475569', tone: 'black' },
  { name: 'Champagne Gold', a: '#716a5f', b: '#cfc8bb', tone: 'gold' },
  { name: 'Deep Sea Blue', a: '#0369a1', b: '#38bdf8', tone: 'blue' },
  { name: 'Emerald Lab', a: '#065f46', b: '#34d399', tone: 'emerald' },
];

export function JournalCmsModule({
  articles: propArticles,
  backendConnected = true,
  onRefresh,
  showToast,
}: Props) {
  // Live articles state
  const [articles, setArticles] = useState<Article[]>(propArticles);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  // Search & Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'featured'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'readTime' | 'title'>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Modals & Action States
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);
  const [articleToDelete, setArticleToDelete] = useState<Article | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingSlug, setTogglingSlug] = useState<string | null>(null);

  // Sync with prop changes if passed down
  useEffect(() => {
    if (propArticles && propArticles.length > 0) {
      setArticles(propArticles);
    }
  }, [propArticles]);

  // Load latest articles directly from live backend
  const loadArticles = useCallback(async () => {
    if (!backendConnected) return;
    try {
      const data = await AdminApi.getArticles();
      if (Array.isArray(data)) {
        setArticles(data);
        setLastSyncTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
      }
    } catch (err) {
      console.warn('Failed to load articles from backend:', err);
    }
  }, [backendConnected]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  // Refresh handler
  const handleRefresh = async () => {
    setSyncing(true);
    try {
      await onRefresh?.();
      await loadArticles();
      showToast('Journal stories synchronized with database');
    } finally {
      setSyncing(false);
    }
  };

  // Toggle Publish Status
  const handleTogglePublish = async (art: Article, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const newStatus = !(art.isPublished ?? true);
    setTogglingSlug(art.slug);

    // Optimistic update
    setArticles((prev) =>
      prev.map((a) => (a.slug === art.slug ? { ...a, isPublished: newStatus } : a))
    );

    try {
      await AdminApi.updateArticle(art.slug, { isPublished: newStatus });
      showToast(newStatus ? `"${art.title}" is now LIVE on storefront` : `"${art.title}" moved to drafts`);
    } catch (err: any) {
      // Revert optimistic update
      setArticles((prev) =>
        prev.map((a) => (a.slug === art.slug ? { ...a, isPublished: !newStatus } : a))
      );
      showToast(err.message || 'Failed to update publish status');
    } finally {
      setTogglingSlug(null);
    }
  };

  // Toggle Featured Status
  const handleToggleFeatured = async (art: Article, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const newFeatured = !art.featured;
    setTogglingSlug(art.slug);

    // Optimistic update
    setArticles((prev) =>
      prev.map((a) => (a.slug === art.slug ? { ...a, featured: newFeatured } : a))
    );

    try {
      await AdminApi.updateArticle(art.slug, { featured: newFeatured });
      showToast(
        newFeatured
          ? `Pinned "${art.title}" to featured spotlight`
          : `Unpinned "${art.title}" from featured spotlight`
      );
    } catch (err: any) {
      // Revert optimistic update
      setArticles((prev) =>
        prev.map((a) => (a.slug === art.slug ? { ...a, featured: !newFeatured } : a))
      );
      showToast(err.message || 'Failed to update featured status');
    } finally {
      setTogglingSlug(null);
    }
  };

  // Duplicate Article as new Draft
  const handleDuplicateArticle = async (art: Article, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const newSlug = `${art.slug}-copy-${Date.now().toString().slice(-4)}`;
    const newTitle = `${art.title} (Draft Copy)`;

    try {
      const duplicated: Partial<Article> = {
        slug: newSlug,
        title: newTitle,
        standfirst: art.standfirst,
        category: art.category,
        author: art.author,
        readTime: art.readTime,
        coverImageUrl: art.coverImageUrl,
        seo: art.seo ? { ...art.seo } : undefined,
        tags: [...(art.tags || [])],
        art: { ...(art.art || { kind: 'phone', tone: 'silver', a: '#aeb0bb', b: '#f2f2f6', num: '99' }) },
        blocks: JSON.parse(JSON.stringify(art.blocks || [])),
        featured: false,
        isPublished: false,
      };

      const created = await AdminApi.createArticle(duplicated);
      setArticles((prev) => [created, ...prev]);
      showToast(`Created draft duplicate "${newTitle}"`);
    } catch (err: any) {
      showToast(err.message || 'Failed to duplicate article');
    }
  };

  // Delete Article handler
  const handleConfirmDelete = async () => {
    if (!articleToDelete) return;
    setIsDeleting(true);

    try {
      await AdminApi.deleteArticle(articleToDelete.slug);
      setArticles((prev) => prev.filter((a) => a.slug !== articleToDelete.slug));
      showToast(`Deleted article "${articleToDelete.title}"`);
      setArticleToDelete(null);
    } catch (err: any) {
      showToast(err.message || 'Failed to delete article');
    } finally {
      setIsDeleting(false);
    }
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingArticle(null);
    setIsEditorModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (art: Article, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingArticle(art);
    setIsEditorModalOpen(true);
  };

  // Open Reader Preview
  const handleOpenPreview = (art: Article, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setPreviewArticle(art);
  };

  // Filter and sort articles
  const filteredArticles = useMemo(() => {
    return articles
      .filter((art) => {
        const q = search.toLowerCase().trim();
        const matchesSearch =
          !q ||
          art.title?.toLowerCase().includes(q) ||
          art.standfirst?.toLowerCase().includes(q) ||
          art.author?.toLowerCase().includes(q) ||
          art.slug?.toLowerCase().includes(q) ||
          art.tags?.some((t) => t.toLowerCase().includes(q)) ||
          art.seo?.focusKeyword?.toLowerCase().includes(q);

        const matchesCategory =
          categoryFilter === 'All' || art.category === categoryFilter;

        const isPub = art.isPublished !== false;
        const matchesStatus =
          statusFilter === 'all' ||
          (statusFilter === 'published' && isPub) ||
          (statusFilter === 'draft' && !isPub) ||
          (statusFilter === 'featured' && art.featured);

        return matchesSearch && matchesCategory && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          const tA = new Date(a.createdAt || 0).getTime();
          const tB = new Date(b.createdAt || 0).getTime();
          return tB - tA;
        }
        if (sortBy === 'oldest') {
          const tA = new Date(a.createdAt || 0).getTime();
          const tB = new Date(b.createdAt || 0).getTime();
          return tA - tB;
        }
        if (sortBy === 'readTime') {
          return (b.readTime || 0) - (a.readTime || 0);
        }
        if (sortBy === 'title') {
          return (a.title || '').localeCompare(b.title || '');
        }
        return 0;
      });
  }, [articles, search, categoryFilter, statusFilter, sortBy]);

  // Aggregate KPI stats
  const totalArticles = articles.length;
  const publishedCount = articles.filter((a) => a.isPublished !== false).length;
  const draftCount = articles.filter((a) => a.isPublished === false).length;
  const featuredCount = articles.filter((a) => !!a.featured).length;

  // Categories list
  const allCategories = useMemo(() => {
    const set = new Set<string>();
    CATEGORY_PRESETS.forEach((c) => set.add(c));
    articles.forEach((a) => {
      if (a.category) set.add(a.category);
    });
    return Array.from(set);
  }, [articles]);

  return (
    <div className="space-y-6">
      {/* Title & Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/10 text-sky-600 border border-sky-500/20 rounded-2xl">
            <BookOpen className="w-5 h-5 text-sky-600" />
          </div>
          <div>
            <h1 className="text-3xl lg:text-4xl font-extrabold text-gradient-sky tracking-tight">
              Tech Journal CMS
            </h1>
          </div>
        </div>

        {/* Toolbar Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {lastSyncTime && (
            <span className="text-[11px] font-bold text-slate-400 bg-white border border-slate-200/80 px-3 py-2 rounded-2xl shadow-xs">
              Live Sync: {lastSyncTime}
            </span>
          )}

          <button
            type="button"
            onClick={handleRefresh}
            disabled={syncing}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-xs transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-sky-600' : ''}`} />
            <span>Sync Live</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Story</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {/* Total Stories */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sky-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Total Stories</span>
            </div>
            <span className="text-xs font-bold text-sky-600 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-200">
              PostgreSQL
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {totalArticles}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/10 text-sky-600 border border-sky-500/20">
              <span>{allCategories.length} Categories</span>
            </span>
          </div>
        </div>

        {/* Live Published */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Live on Storefront</span>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" title="Live" />
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {publishedCount}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
              <span>Publicly Accessible</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>

        {/* Drafts in Progress */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600">
                <Clock className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Drafts in Progress</span>
            </div>
            <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
              Staging
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {draftCount}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
              <span>Unpublished</span>
            </span>
          </div>
        </div>

        {/* Featured Spotlight */}
        <div className="glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-400/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-600">
                <Star className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold text-[#33506e]">Featured Spotlight</span>
            </div>
            <span className="text-xs font-bold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-200">
              Banner Slot
            </span>
          </div>
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl lg:text-4xl font-extrabold text-[#0c4a6e] tracking-tight">
              {featuredCount}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-500/10 text-purple-600 border border-purple-500/20">
              <span>Homepage Hero</span>
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by title, keyword, author, tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="All">All Categories ({articles.length})</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c} ({articles.filter((a) => a.category === c).length})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-white text-[#0c4a6e] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({articles.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('published')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'published'
                  ? 'bg-emerald-50 text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Live ({publishedCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('draft')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'draft'
                  ? 'bg-amber-50 text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Drafts ({draftCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('featured')}
              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'featured'
                  ? 'bg-purple-50 text-purple-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ★ Featured ({featuredCount})
            </button>
          </div>
        </div>

        {/* View mode & Sort */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="readTime">Sort: Read Time (Longest)</option>
              <option value="title">Sort: Title (A-Z)</option>
            </select>
          </div>

          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-white text-sky-600 shadow-xs' : 'text-slate-400 hover:text-slate-700'
              }`}
              title="Grid Cards View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-sky-600 shadow-xs' : 'text-slate-400 hover:text-slate-700'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Articles Content: Grid or Table */}
      {filteredArticles.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Journal Stories Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {search || categoryFilter !== 'All' || statusFilter !== 'all'
              ? 'Try adjusting your search terms or filters above.'
              : 'Start sharing lab tear-downs, buying guides, and technical insights by creating your first story.'}
          </p>
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Story</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredArticles.map((art) => {
            const isPub = art.isPublished !== false;
            const coverImage = art.coverImageUrl || art.art?.coverImageUrl;
            const bgGradient =
              art.art?.a && art.art?.b
                ? `linear-gradient(135deg, ${art.art.a} 0%, ${art.art.b} 100%)`
                : 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)';

            return (
              <div
                key={art.id || art.slug}
                onClick={() => handleOpenPreview(art)}
                className="group bg-white rounded-3xl border border-slate-200/80 hover:border-sky-300/80 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between overflow-hidden cursor-pointer relative"
              >
                {/* Header: Cover Image or Art Graphic Banner */}
                {coverImage ? (
                  <div className="h-44 relative overflow-hidden bg-slate-900">
                    <img
                      src={coverImage}
                      alt={art.art?.coverImageAlt || art.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        // Fallback if image fails to load
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30" />

                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-black/40 backdrop-blur-md text-white border border-white/20">
                        {art.category || 'General'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {art.featured && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-slate-900 shadow-xs">
                            <Star className="w-3 h-3 fill-slate-900" />
                            <span>Featured</span>
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-xs ${
                            isPub ? 'bg-emerald-500 text-white' : 'bg-slate-700/90 text-white'
                          }`}
                        >
                          {isPub ? 'LIVE' : 'DRAFT'}
                        </span>
                      </div>
                    </div>

                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between z-10 text-[11px] text-white/90 font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{art.readTime || 5} min read</span>
                      </span>
                      {art.seo?.focusKeyword && (
                        <span className="inline-flex items-center gap-1 bg-black/40 backdrop-blur-xs px-2 py-0.5 rounded-md text-[10px] text-sky-200 border border-white/10">
                          <Globe className="w-2.5 h-2.5" />
                          <span>{art.seo.focusKeyword}</span>
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Graphic Gradient Header */
                  <div
                    className="h-40 p-5 flex flex-col justify-between relative overflow-hidden text-white"
                    style={{ background: bgGradient }}
                  >
                    <span className="absolute -bottom-6 -right-2 text-7xl font-black text-white/10 select-none pointer-events-none">
                      {art.art?.num || '01'}
                    </span>

                    <div className="flex items-center justify-between z-10">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-black/20 backdrop-blur-md text-white border border-white/20">
                        <span>{art.category || 'General'}</span>
                      </span>

                      <div className="flex items-center gap-1.5">
                        {art.featured && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-slate-900 shadow-xs">
                            <Star className="w-3 h-3 fill-slate-900" />
                            <span>Featured</span>
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-xs ${
                            isPub ? 'bg-emerald-500 text-white' : 'bg-slate-700/80 text-white/90'
                          }`}
                        >
                          {isPub ? 'LIVE' : 'DRAFT'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between z-10 text-[11px] text-white/80 font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{art.readTime || 5} min read</span>
                      </span>
                      <span className="capitalize">
                        {art.art?.kind || 'tech'} • {art.art?.tone || 'slate'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Body Content */}
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-[#0c4a6e] group-hover:text-sky-600 transition-colors line-clamp-2 leading-snug">
                      {art.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                      {art.standfirst}
                    </p>
                  </div>

                  {/* SEO Score & Tags */}
                  <div className="space-y-2 pt-1">
                    {art.seo && (
                      <div className="flex items-center justify-between text-[11px] bg-slate-50 border border-slate-200/80 rounded-xl px-2.5 py-1.5">
                        <span className="flex items-center gap-1 text-slate-600 font-medium">
                          <Globe className="w-3 h-3 text-sky-600" />
                          <span className="truncate max-w-[140px]">
                            {art.seo.focusKeyword || 'SEO Configured'}
                          </span>
                        </span>
                        <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>SEO Ready</span>
                        </span>
                      </div>
                    )}

                    {art.tags && art.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {art.tags.slice(0, 3).map((tag, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md"
                          >
                            #{tag}
                          </span>
                        ))}
                        {art.tags.length > 3 && (
                          <span className="text-[10px] font-bold text-slate-400">
                            +{art.tags.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Footer Meta & Controls */}
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-[10px] uppercase">
                        {(art.author || 'A')[0]}
                      </div>
                      <span className="text-slate-600 font-medium truncate max-w-[100px]">
                        {art.author || 'Editorial'}
                      </span>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      {/* Featured toggle */}
                      <button
                        type="button"
                        onClick={(e) => handleToggleFeatured(art, e)}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          art.featured
                            ? 'text-amber-500 hover:bg-amber-50'
                            : 'text-slate-300 hover:text-amber-500 hover:bg-slate-50'
                        }`}
                        title={art.featured ? 'Unpin from featured' : 'Pin as featured story'}
                      >
                        <Star className={`w-3.5 h-3.5 ${art.featured ? 'fill-amber-400' : ''}`} />
                      </button>

                      {/* Published Toggle Switch */}
                      <button
                        type="button"
                        onClick={(e) => handleTogglePublish(art, e)}
                        disabled={togglingSlug === art.slug}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          isPub ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                        title={isPub ? 'Unpublish story' : 'Publish live'}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                            isPub ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>

                      {/* Edit */}
                      <button
                        type="button"
                        onClick={(e) => handleOpenEditModal(art, e)}
                        className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                        title="Edit Story"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {/* Duplicate */}
                      <button
                        type="button"
                        onClick={(e) => handleDuplicateArticle(art, e)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        title="Duplicate as Draft"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setArticleToDelete(art);
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Story"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Detailed Table View */
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Story &amp; URL Slug
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Cover / Media
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Category
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    SEO Focus
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Featured
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider">
                    Status
                  </th>
                  <th className="py-3 px-5 font-extrabold uppercase text-[#64809c] text-[10px] tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredArticles.map((art) => {
                  const isPub = art.isPublished !== false;
                  const cover = art.coverImageUrl || art.art?.coverImageUrl;
                  return (
                    <tr
                      key={art.id || art.slug}
                      className="hover:bg-sky-50/40 transition-colors cursor-pointer"
                      onClick={() => handleOpenPreview(art)}
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-[#0c4a6e] hover:text-sky-600 transition-colors">
                          {art.title}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                          <span>/journal/{art.slug}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5">
                        {cover ? (
                          <div className="w-12 h-8 rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                            <img src={cover} alt="" className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div
                            className="w-12 h-8 rounded-lg flex items-center justify-center text-[9px] font-bold text-white uppercase shadow-2xs"
                            style={{
                              background:
                                art.art?.a && art.art?.b
                                  ? `linear-gradient(135deg, ${art.art.a}, ${art.art.b})`
                                  : '#0284c7',
                            }}
                          >
                            {art.art?.num || '01'}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-100">
                          {art.category || 'General'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        {art.seo?.focusKeyword ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Globe className="w-3 h-3 text-emerald-600" />
                            <span>{art.seo.focusKeyword}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Auto / Default</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => handleToggleFeatured(art, e)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                            art.featured
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-400 hover:text-amber-600'
                          }`}
                        >
                          <Star className={`w-3 h-3 ${art.featured ? 'fill-amber-500' : ''}`} />
                          <span>{art.featured ? 'Pinned' : 'Normal'}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={(e) => handleTogglePublish(art, e)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                            isPub
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isPub ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          <span>{isPub ? 'Live' : 'Draft'}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenPreview(art)}
                            className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                            title="Preview Story"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleOpenEditModal(art, e)}
                            className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                            title="Edit Story"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setArticleToDelete(art);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Story"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* STORY EDITOR MODAL */}
      {isEditorModalOpen && (
        <StoryEditorModal
          article={editingArticle}
          onClose={() => setIsEditorModalOpen(false)}
          onSaved={(savedArticle) => {
            if (editingArticle) {
              setArticles((prev) =>
                prev.map((a) => (a.slug === editingArticle.slug ? savedArticle : a))
              );
              showToast(`Updated "${savedArticle.title}" with SEO & Media`);
            } else {
              setArticles((prev) => [savedArticle, ...prev]);
              showToast(`Published "${savedArticle.title}" to CMS`);
            }
            setIsEditorModalOpen(false);
          }}
          showToast={showToast}
        />
      )}

      {/* STORY PREVIEW READER MODAL */}
      {previewArticle && (
        <StoryPreviewModal
          article={previewArticle}
          onClose={() => setPreviewArticle(null)}
          onEdit={() => {
            const art = previewArticle;
            setPreviewArticle(null);
            setEditingArticle(art);
            setIsEditorModalOpen(true);
          }}
        />
      )}

      {/* CONFIRM DELETE MODAL */}
      {articleToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Delete Journal Story?</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              Are you sure you want to permanently delete{' '}
              <strong className="text-slate-900 font-bold">"{articleToDelete.title}"</strong> (
              <span className="font-mono text-slate-500">{articleToDelete.slug}</span>)?
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setArticleToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Story</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =================================================================================
   STORY EDITOR MODAL (Full article composer with SEO Suite, Featured Image & Rich Text)
   ================================================================================= */
interface EditorModalProps {
  article: Article | null;
  onClose: () => void;
  onSaved: (article: Article) => void;
  showToast: (msg: string) => void;
}

function StoryEditorModal({ article, onClose, onSaved, showToast }: EditorModalProps) {
  const isEditing = !!article;

  // Active Main Tab: 'content' | 'seo' | 'media'
  const [activeMainTab, setActiveMainTab] = useState<'content' | 'seo' | 'media'>('content');

  // Form State: Basics
  const [title, setTitle] = useState(article?.title || '');
  const [slug, setSlug] = useState(article?.slug || '');
  const [autoSlug, setAutoSlug] = useState(!isEditing);
  const [standfirst, setStandfirst] = useState(article?.standfirst || '');
  const [category, setCategory] = useState(article?.category || 'Buying Guides');
  const [customCategory, setCustomCategory] = useState('');
  const [author, setAuthor] = useState(article?.author || 'tanvir');
  const [readTime, setReadTime] = useState<number>(article?.readTime || 5);
  const [isPublished, setIsPublished] = useState(article ? article.isPublished !== false : true);
  const [featured, setFeatured] = useState(article?.featured || false);

  // Featured Image
  const [coverImageUrl, setCoverImageUrl] = useState(article?.coverImageUrl || article?.art?.coverImageUrl || '');
  const [coverImageAlt, setCoverImageAlt] = useState(article?.art?.coverImageAlt || '');
  const [coverImageCaption, setCoverImageCaption] = useState(article?.art?.coverImageCaption || '');
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const coverFileInputRef = useRef<HTMLInputElement>(null);

  // SEO Suite State
  const [metaTitle, setMetaTitle] = useState(article?.seo?.metaTitle || article?.title || '');
  const [metaDescription, setMetaDescription] = useState(article?.seo?.metaDescription || article?.standfirst || '');
  const [focusKeyword, setFocusKeyword] = useState(article?.seo?.focusKeyword || '');
  const [canonicalUrl, setCanonicalUrl] = useState(article?.seo?.canonicalUrl || '');
  const [ogImage, setOgImage] = useState(article?.seo?.ogImage || '');
  const [noIndex, setNoIndex] = useState(article?.seo?.noIndex || false);
  const [structuredDataType, setStructuredDataType] = useState(article?.seo?.structuredDataType || 'TechArticle');
  const [seoPreviewTab, setSeoPreviewTab] = useState<'google' | 'social' | 'schema'>('google');

  // Artwork styling
  const [deviceKind, setDeviceKind] = useState(article?.art?.kind || 'phone');
  const [deviceTone, setDeviceTone] = useState(article?.art?.tone || 'titanium');
  const [colorA, setColorA] = useState(article?.art?.a || '#2b3a67');
  const [colorB, setColorB] = useState(article?.art?.b || '#7b4fa8');
  const [artNum, setArtNum] = useState(article?.art?.num || '01');

  // Tags
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(article?.tags || ['Guide', 'Refurbished']);

  // Blocks
  const [blocks, setBlocks] = useState<any[]>(
    article?.blocks && article.blocks.length > 0
      ? JSON.parse(JSON.stringify(article.blocks))
      : [
          {
            t: 'p',
            v: 'Welcome to this certified diagnostic guide. In this teardown report, we inspect genuine components and controller telemetry.',
          },
          {
            t: 'h2',
            v: 'Physical & Logic Board Inspection',
          },
          {
            t: 'tip',
            v: 'Never trust UI battery health readings alone. Genuine cycle counts reside within the battery management IC registers.',
            label: 'Lab Golden Rule',
          },
        ]
  );

  // Body Editor Mode: 'rich' | 'blocks' | 'json' | 'preview'
  const [bodyEditorMode, setBodyEditorMode] = useState<'rich' | 'blocks' | 'json' | 'preview'>('rich');
  const [rawJsonText, setRawJsonText] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);

  // Rich Text Markdown buffer
  const [richTextMarkdown, setRichTextMarkdown] = useState('');
  const richTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Body Image Inserter Modal / Picker
  const [isInsertingImage, setIsInsertingImage] = useState(false);
  const [insertImageUrl, setInsertImageUrl] = useState('');
  const [insertImageAlt, setInsertImageAlt] = useState('');
  const [insertImageCaption, setInsertImageCaption] = useState('');
  const [isUploadingBodyImage, setIsUploadingBodyImage] = useState(false);
  const bodyFileInputRef = useRef<HTMLInputElement>(null);

  // Saving state
  const [isSaving, setIsSaving] = useState(false);

  // Convert blocks to markdown for rich editor
  useEffect(() => {
    const md = blocks
      .map((b) => {
        if (b.t === 'h2') return `## ${b.v}`;
        if (b.t === 'h1') return `# ${b.v}`;
        if (b.t === 'h3') return `### ${b.v}`;
        if (b.t === 'tip') return `> **[TIP: ${b.label || 'Note'}]** ${b.v}`;
        if (b.t === 'quote') return `> "${b.v}"\n> — *${b.by || 'Anonymous'}*`;
        if (b.t === 'img') return `![${b.alt || 'image'}](${b.url})${b.caption ? `\n*${b.caption}*` : ''}`;
        if (b.t === 'ul' && Array.isArray(b.v)) return b.v.map((item: string) => `- ${item}`).join('\n');
        return b.v || '';
      })
      .join('\n\n');
    setRichTextMarkdown(md);
  }, []);

  // Auto-slug generator
  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (autoSlug) {
      setSlug(generateSlug(val));
    }
    if (!metaTitle || metaTitle === title) {
      setMetaTitle(val ? `${val} | Reneoo Tech Journal` : '');
    }
  };

  const handleStandfirstChange = (val: string) => {
    setStandfirst(val);
    if (!metaDescription || metaDescription === standfirst) {
      setMetaDescription(val);
    }
  };

  // Upload file helper
  const handleFileUpload = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const dataUri = reader.result as string;
          const res = await AdminApi.uploadArticleImage(dataUri, file.name);
          const apiOrigin = (import.meta.env?.VITE_API_URL || '').replace(/\/api\/?$/, '');
          const fullUrl = res.url.startsWith('http') ? res.url : `${apiOrigin}${res.url}`;
          resolve(fullUrl);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Handle Featured Cover Image Upload
  const handleCoverFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const uploadedUrl = await handleFileUpload(file);
      setCoverImageUrl(uploadedUrl);
      if (!ogImage) setOgImage(uploadedUrl);
      showToast(`Cover image uploaded: ${file.name}`);
    } catch (err: any) {
      showToast(err.message || 'Failed to upload cover image');
    } finally {
      setIsUploadingCover(false);
      if (e.target) e.target.value = '';
    }
  };

  // Handle Body Image Upload
  const handleBodyFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingBodyImage(true);
    try {
      const uploadedUrl = await handleFileUpload(file);
      setInsertImageUrl(uploadedUrl);
      if (!insertImageAlt) setInsertImageAlt(file.name.replace(/\.[^/.]+$/, ''));
      showToast(`Body image uploaded: ${file.name}`);
    } catch (err: any) {
      showToast(err.message || 'Failed to upload body image');
    } finally {
      setIsUploadingBodyImage(false);
      if (e.target) e.target.value = '';
    }
  };

  // Insert Image into Story (in either blocks or rich text)
  const handleConfirmInsertImage = () => {
    if (!insertImageUrl.trim()) {
      showToast('Image URL is required');
      return;
    }

    const newImageBlock = {
      t: 'img',
      url: insertImageUrl.trim(),
      alt: insertImageAlt.trim() || title || 'Journal Image',
      caption: insertImageCaption.trim() || undefined,
    };

    setBlocks([...blocks, newImageBlock]);

    // Also append markdown snippet if in rich text
    const mdSnippet = `\n\n![${newImageBlock.alt}](${newImageBlock.url})${
      newImageBlock.caption ? `\n*${newImageBlock.caption}*` : ''
    }\n\n`;
    setRichTextMarkdown((prev) => prev + mdSnippet);

    showToast('Image inserted into story');
    setIsInsertingImage(false);
    setInsertImageUrl('');
    setInsertImageAlt('');
    setInsertImageCaption('');
  };

  // Rich Text Formatting Action Helpers
  const insertFormatting = (prefix: string, suffix: string = '') => {
    const textarea = richTextareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selected = text.substring(start, end) || 'text';

    const replacement = `${prefix}${selected}${suffix}`;
    const newText = text.substring(0, start) + replacement + text.substring(end);
    setRichTextMarkdown(newText);

    // Sync to blocks
    syncMarkdownToBlocks(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  };

  // Sync Markdown back into structured Blocks
  const syncMarkdownToBlocks = (md: string) => {
    const sections = md.split(/\n\n+/).filter((s) => s.trim().length > 0);
    const newBlocks: any[] = [];

    sections.forEach((sec) => {
      const trimmed = sec.trim();
      if (trimmed.startsWith('## ')) {
        newBlocks.push({ t: 'h2', v: trimmed.replace(/^##\s+/, '') });
      } else if (trimmed.startsWith('# ')) {
        newBlocks.push({ t: 'h1', v: trimmed.replace(/^#\s+/, '') });
      } else if (trimmed.startsWith('### ')) {
        newBlocks.push({ t: 'h2', v: trimmed.replace(/^###\s+/, '') });
      } else if (trimmed.startsWith('> **[TIP:')) {
        const match = trimmed.match(/^>\s+\*\*\[TIP:\s*(.*?)\]\*\*\s*(.*)$/);
        newBlocks.push({
          t: 'tip',
          label: match ? match[1] : 'Pro Tip',
          v: match ? match[2] : trimmed.replace(/^>\s+/, ''),
        });
      } else if (trimmed.startsWith('> ')) {
        const lines = trimmed.split('\n');
        const quoteText = lines[0].replace(/^>\s+["']?/, '').replace(/["']?$/, '');
        const byLine = lines[1] ? lines[1].replace(/^>\s+—\s+\*?/, '').replace(/\*?$/, '') : 'Lab Notes';
        newBlocks.push({ t: 'quote', v: quoteText, by: byLine });
      } else if (trimmed.startsWith('![') && trimmed.includes('](')) {
        const match = trimmed.match(/!\[(.*?)\]\((.*?)\)/);
        const captionMatch = trimmed.match(/\*(.*?)\*$/);
        if (match) {
          newBlocks.push({
            t: 'img',
            alt: match[1],
            url: match[2],
            caption: captionMatch ? captionMatch[1] : undefined,
          });
        }
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        const items = trimmed
          .split('\n')
          .filter((l) => l.trim().length > 0)
          .map((l) => l.replace(/^[-*]\s+/, ''));
        newBlocks.push({ t: 'ul', v: items });
      } else {
        newBlocks.push({ t: 'p', v: trimmed });
      }
    });

    if (newBlocks.length > 0) {
      setBlocks(newBlocks);
    }
  };

  // Add Tag
  const handleAddTag = () => {
    const trimmed = tagInput.trim().replace(/^#/, '');
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // Auto-calculate read time based on words
  const handleCalculateReadTime = () => {
    let wordCount = 0;
    blocks.forEach((b) => {
      if (typeof b.v === 'string') {
        wordCount += b.v.trim().split(/\s+/).length;
      } else if (Array.isArray(b.v)) {
        b.v.forEach((item: string) => {
          if (typeof item === 'string') wordCount += item.trim().split(/\s+/).length;
        });
      }
    });
    const est = Math.max(1, Math.ceil(wordCount / 180));
    setReadTime(est);
    showToast(`Estimated read time calculated: ${est} min (~${wordCount} words)`);
  };

  // Block management
  const handleAddBlock = (type: string) => {
    let newBlock: any;
    if (type === 'p') {
      newBlock = { t: 'p', v: 'Write your paragraph here...' };
    } else if (type === 'h2') {
      newBlock = { t: 'h2', v: 'New Section Heading' };
    } else if (type === 'tip') {
      newBlock = { t: 'tip', v: 'Important advice or technical note for customers.', label: 'Pro Tip' };
    } else if (type === 'quote') {
      newBlock = { t: 'quote', v: 'Insightful quote from lab technicians.', by: 'Tanvir Hasan · Lead Diagnostics' };
    } else if (type === 'ul') {
      newBlock = { t: 'ul', v: ['First inspection checkpoint', 'Second inspection checkpoint'] };
    } else if (type === 'img') {
      setIsInsertingImage(true);
      return;
    }

    if (newBlock) {
      setBlocks([...blocks, newBlock]);
    }
  };

  const handleUpdateBlockValue = (index: number, value: any) => {
    setBlocks((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], v: value };
      return copy;
    });
  };

  const handleUpdateBlockExtra = (index: number, field: string, value: any) => {
    setBlocks((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveBlock = (index: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveBlock = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === blocks.length - 1)
    ) {
      return;
    }
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    const copy = [...blocks];
    const temp = copy[index];
    copy[index] = copy[newIndex];
    copy[newIndex] = temp;
    setBlocks(copy);
  };

  // JSON editor sync
  const handleSwitchToJsonTab = () => {
    setRawJsonText(JSON.stringify(blocks, null, 2));
    setJsonError(null);
    setBodyEditorMode('json');
  };

  const handleApplyJsonChanges = () => {
    try {
      const parsed = JSON.parse(rawJsonText);
      if (!Array.isArray(parsed)) {
        throw new Error('Root JSON must be an array of blocks');
      }
      setBlocks(parsed);
      setJsonError(null);
      setBodyEditorMode('blocks');
      showToast('JSON blocks updated successfully');
    } catch (err: any) {
      setJsonError(err.message || 'Invalid JSON syntax');
    }
  };

  // SEO Health Score Calculation
  const seoAudit = useMemo(() => {
    const checks: { label: string; passed: boolean; tip: string }[] = [];
    let score = 0;

    // Check 1: Meta Title Length (50 - 65 chars)
    const titleLen = metaTitle.trim().length;
    const titleOk = titleLen >= 30 && titleLen <= 70;
    checks.push({
      label: 'Meta Title Length',
      passed: titleOk,
      tip: `${titleLen} chars (Recommended: 40–60 characters)`,
    });
    if (titleOk) score += 20;

    // Check 2: Meta Description Length (120 - 160 chars)
    const descLen = metaDescription.trim().length;
    const descOk = descLen >= 60 && descLen <= 170;
    checks.push({
      label: 'Meta Description Length',
      passed: descOk,
      tip: `${descLen} chars (Recommended: 120–160 characters)`,
    });
    if (descOk) score += 20;

    // Check 3: Focus Keyword set & present in Title
    const hasFk = focusKeyword.trim().length > 0;
    const fkInTitle = hasFk && metaTitle.toLowerCase().includes(focusKeyword.toLowerCase());
    checks.push({
      label: 'Focus Keyword in Title',
      passed: fkInTitle,
      tip: hasFk
        ? fkInTitle
          ? `"${focusKeyword}" found in title`
          : `Keyword "${focusKeyword}" missing from title`
        : 'Set a focus keyword',
    });
    if (fkInTitle) score += 20;

    // Check 4: Featured Image / Cover Image
    const hasCover = coverImageUrl.trim().length > 0;
    checks.push({
      label: 'Featured Cover Image & Alt Text',
      passed: hasCover && coverImageAlt.trim().length > 0,
      tip: hasCover
        ? coverImageAlt.trim()
          ? 'Cover image & alt text configured'
          : 'Add descriptive alt text to cover image'
        : 'Upload a featured cover image',
    });
    if (hasCover && coverImageAlt.trim()) score += 20;
    else if (hasCover) score += 10;

    // Check 5: Story Body Depth & Word Count
    let wordCount = 0;
    blocks.forEach((b) => {
      if (typeof b.v === 'string') wordCount += b.v.trim().split(/\s+/).length;
    });
    const depthOk = wordCount >= 100;
    checks.push({
      label: 'Story Content Depth',
      passed: depthOk,
      tip: `${wordCount} words (Recommended: >150 words for indexable technical guides)`,
    });
    if (depthOk) score += 20;

    return { score, checks, wordCount };
  }, [metaTitle, metaDescription, focusKeyword, coverImageUrl, coverImageAlt, blocks]);

  // Submit & Save Story
  const handleSave = async () => {
    if (!title.trim()) {
      showToast('Article title is required');
      return;
    }
    if (!slug.trim()) {
      showToast('Article slug is required');
      return;
    }

    setIsSaving(true);

    const finalCategory = category === 'Custom' ? customCategory.trim() || 'General' : category;
    const finalCanonical =
      canonicalUrl.trim() || `https://reneoo.com/journal/${slug.trim()}`;
    const finalOgImage = ogImage.trim() || coverImageUrl.trim();

    const payload: Partial<Article> = {
      slug: slug.trim(),
      title: title.trim(),
      standfirst: standfirst.trim(),
      category: finalCategory,
      author: author.trim() || 'tanvir',
      readTime: Number(readTime) || 5,
      coverImageUrl: coverImageUrl.trim() || undefined,
      seo: {
        metaTitle: metaTitle.trim() || title.trim(),
        metaDescription: metaDescription.trim() || standfirst.trim(),
        focusKeyword: focusKeyword.trim() || undefined,
        canonicalUrl: finalCanonical,
        ogImage: finalOgImage || undefined,
        noIndex: noIndex,
        structuredDataType: structuredDataType,
      },
      tags: tags,
      art: {
        kind: deviceKind,
        tone: deviceTone,
        a: colorA,
        b: colorB,
        num: artNum,
        coverImageUrl: coverImageUrl.trim() || undefined,
        coverImageAlt: coverImageAlt.trim() || undefined,
        coverImageCaption: coverImageCaption.trim() || undefined,
      },
      blocks: blocks,
      featured: featured,
      isPublished: isPublished,
    };

    try {
      let saved: Article;
      if (isEditing) {
        saved = await AdminApi.updateArticle(article.slug, payload);
      } else {
        saved = await AdminApi.createArticle(payload);
      }
      onSaved(saved);
    } catch (err: any) {
      showToast(err.message || 'Failed to save article');
    } finally {
      setIsSaving(false);
    }
  };

  const activeGradient = `linear-gradient(135deg, ${colorA} 0%, ${colorB} 100%)`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 w-full max-w-5xl max-h-[94vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Top Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-600 border border-sky-500/20">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0c4a6e]">
                {isEditing ? 'Edit Tech Journal Story' : 'Compose New Tech Journal Story'}
              </h2>
            </div>
          </div>

          {/* Tab Navigation: Content vs SEO Suite vs Media Assets */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveMainTab('content')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeMainTab === 'content'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Story &amp; Body</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab('seo')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeMainTab === 'seo'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-sky-600" />
              <span>SEO Suite</span>
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                  seoAudit.score >= 80
                    ? 'bg-emerald-100 text-emerald-800'
                    : seoAudit.score >= 50
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {seoAudit.score}%
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMainTab('media')}
              className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeMainTab === 'media'
                  ? 'bg-white text-sky-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 text-purple-600" />
              <span>Featured Cover</span>
              {coverImageUrl && <span className="w-2 h-2 rounded-full bg-purple-500" />}
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {/* =========================================================================
              TAB 1: STORY CONTENT & RICH TEXT BODY
              ========================================================================= */}
          {activeMainTab === 'content' && (
            <div className="space-y-6">
              {/* Title, Slug & Lead Excerpt */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Title */}
                <div className="space-y-1.5 md:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">Article Title *</label>
                    <span className="text-[10px] text-slate-400">{title.length} characters</span>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. How to Check Battery Cycles on MacBook Pro"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-semibold text-slate-900 text-sm"
                  />
                </div>

                {/* URL Slug */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">SEO Canonical Slug *</label>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoSlug(!autoSlug);
                        if (!autoSlug) setSlug(generateSlug(title));
                      }}
                      className="text-[10px] text-sky-600 font-bold hover:underline cursor-pointer"
                    >
                      {autoSlug ? 'Auto-syncing' : 'Enable auto-sync'}
                    </button>
                  </div>
                  <div className="flex items-center rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 font-mono text-xs">
                    <span className="text-slate-400">/journal/</span>
                    <input
                      type="text"
                      value={slug}
                      onChange={(e) => {
                        setAutoSlug(false);
                        setSlug(generateSlug(e.target.value));
                      }}
                      disabled={isEditing}
                      placeholder="battery-health-truth-cycles-capacity"
                      className="bg-transparent focus:outline-none flex-1 text-slate-800 disabled:opacity-60"
                    />
                  </div>
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Category *</label>
                  <div className="flex gap-2">
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-semibold text-slate-800 cursor-pointer"
                    >
                      {CATEGORY_PRESETS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="Custom">+ Custom Category...</option>
                    </select>
                    {category === 'Custom' && (
                      <input
                        type="text"
                        placeholder="Enter category"
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium"
                      />
                    )}
                  </div>
                </div>

                {/* Author */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Author Name / Handle *</label>
                  <input
                    type="text"
                    placeholder="tanvir, sadia, lab_lead..."
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium"
                  />
                </div>

                {/* Read Time with Auto Calculator */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">Read Time (minutes)</label>
                    <button
                      type="button"
                      onClick={handleCalculateReadTime}
                      className="text-[10px] text-sky-600 font-bold hover:underline cursor-pointer"
                    >
                      ⚡ Auto-Calculate
                    </button>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={readTime}
                    onChange={(e) => setReadTime(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium"
                  />
                </div>

                {/* Standfirst / Summary */}
                <div className="space-y-1.5 md:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">
                      Standfirst / Story Lead Paragraph *
                    </label>
                    <span className="text-[10px] text-slate-400">
                      {standfirst.length} chars (used as primary search snippet)
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="A compelling, clear 1-2 sentence lead paragraph summarizing the technical findings..."
                    value={standfirst}
                    onChange={(e) => handleStandfirstChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium text-slate-800"
                  />
                </div>
              </div>

              {/* Topic Tags */}
              <div className="space-y-2">
                <label className="font-bold text-slate-700 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-slate-500" />
                  <span>Topic &amp; SEO Keywords Tags</span>
                </label>
                <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 text-[11px] font-bold bg-white text-sky-700 border border-sky-200 px-2.5 py-1 rounded-lg shadow-2xs"
                    >
                      <span>#{t}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(t)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                  <div className="inline-flex items-center gap-1">
                    <input
                      type="text"
                      placeholder="Add tag and press Enter..."
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault();
                          handleAddTag();
                        }
                      }}
                      className="bg-transparent text-xs text-slate-700 placeholder-slate-400 focus:outline-none min-w-[160px]"
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      className="text-[11px] font-bold text-sky-600 hover:text-sky-700"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* =======================================================================
                  RICH TEXT BODY & IN-BODY IMAGE SECTION
                  ======================================================================= */}
              <div className="space-y-3 pt-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-sky-600" />
                    <span className="font-bold text-slate-800 text-sm">Rich Story Body</span>
                    <span className="text-[11px] text-slate-400">
                      ({seoAudit.wordCount} words · {blocks.length} blocks)
                    </span>
                  </div>

                  {/* Body Mode Selector */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setBodyEditorMode('rich')}
                      className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                        bodyEditorMode === 'rich'
                          ? 'bg-white text-sky-600 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Bold className="w-3 h-3" />
                      <span>Rich Text Editor</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBodyEditorMode('blocks')}
                      className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                        bodyEditorMode === 'blocks'
                          ? 'bg-white text-sky-600 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Layers className="w-3 h-3" />
                      <span>Block Builder</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSwitchToJsonTab}
                      className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                        bodyEditorMode === 'json'
                          ? 'bg-white text-sky-600 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Raw JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => setBodyEditorMode('preview')}
                      className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                        bodyEditorMode === 'preview'
                          ? 'bg-white text-sky-600 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Live Render
                    </button>
                  </div>
                </div>

                {/* MODE: RICH TEXT EDITOR */}
                {bodyEditorMode === 'rich' && (
                  <div className="space-y-2 border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                    {/* Rich Formatting Toolbar */}
                    <div className="bg-slate-50 border-b border-slate-200 p-2 flex flex-wrap items-center gap-1 text-slate-700">
                      <button
                        type="button"
                        onClick={() => insertFormatting('**', '**')}
                        className="p-1.5 rounded-lg hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        title="Bold (Ctrl+B)"
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('*', '*')}
                        className="p-1.5 rounded-lg hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        title="Italic (Ctrl+I)"
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('~~', '~~')}
                        className="p-1.5 rounded-lg hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        title="Strikethrough"
                      >
                        <Strikethrough className="w-3.5 h-3.5" />
                      </button>
                      <div className="w-[1px] h-4 bg-slate-300 mx-1" />

                      <button
                        type="button"
                        onClick={() => insertFormatting('# ', '')}
                        className="px-2 py-1 rounded-lg text-xs font-black hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        title="Heading 1"
                      >
                        H1
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('## ', '')}
                        className="px-2 py-1 rounded-lg text-xs font-black hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        title="Heading 2"
                      >
                        H2
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('### ', '')}
                        className="px-2 py-1 rounded-lg text-xs font-black hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        title="Heading 3"
                      >
                        H3
                      </button>
                      <div className="w-[1px] h-4 bg-slate-300 mx-1" />

                      <button
                        type="button"
                        onClick={() => insertFormatting('- ', '')}
                        className="p-1.5 rounded-lg hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        title="Bullet List"
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('> ', '')}
                        className="p-1.5 rounded-lg hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        title="Quote"
                      >
                        <Quote className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting('> **[TIP: Pro Tip]** ', '')}
                        className="p-1.5 rounded-lg hover:bg-amber-100 text-amber-700 transition-colors flex items-center gap-1 font-bold text-xs"
                        title="Insert Tip Callout Box"
                      >
                        <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                        <span>Tip Box</span>
                      </button>
                      <div className="w-[1px] h-4 bg-slate-300 mx-1" />

                      {/* In-Body Image Button */}
                      <button
                        type="button"
                        onClick={() => setIsInsertingImage(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 font-bold text-xs border border-sky-200 transition-all cursor-pointer shadow-2xs"
                        title="Insert Image into Body"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
                        <span>Insert Image...</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => insertFormatting('[Link Text](', 'https://reneoo.com)')}
                        className="p-1.5 rounded-lg hover:bg-slate-200 hover:text-slate-900 transition-colors"
                        title="Insert Hyperlink"
                      >
                        <LinkIcon className="w-3.5 h-3.5" />
                      </button>

                      <div className="ml-auto text-[10px] text-slate-400 font-mono">
                        Markdown &amp; Rich Format Ready
                      </div>
                    </div>

                    {/* Rich Markdown Textarea */}
                    <textarea
                      ref={richTextareaRef}
                      rows={14}
                      value={richTextMarkdown}
                      onChange={(e) => {
                        setRichTextMarkdown(e.target.value);
                        syncMarkdownToBlocks(e.target.value);
                      }}
                      placeholder="Write your article in rich markdown... Use toolbar buttons above to format headings, bullet points, quotes, and insert images."
                      className="w-full p-4 font-mono text-xs text-slate-800 leading-relaxed focus:outline-none resize-y"
                    />

                    <div className="bg-slate-50 px-4 py-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        Use toolbar buttons above to style headings, bullet lists, tips, or insert images.
                      </span>
                      <span className="font-mono">
                        {richTextMarkdown.length} chars · ~{seoAudit.wordCount} words
                      </span>
                    </div>
                  </div>
                )}

                {/* MODE: BLOCK BUILDER */}
                {bodyEditorMode === 'blocks' && (
                  <div className="space-y-3">
                    {/* Block toolbar */}
                    <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      <span className="text-[11px] font-bold text-slate-500 mr-1">Insert Block:</span>
                      <button
                        type="button"
                        onClick={() => handleAddBlock('p')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-sky-300 text-slate-700 font-bold hover:text-sky-600 shadow-2xs transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Paragraph</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddBlock('h2')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-sky-300 text-slate-700 font-bold hover:text-sky-600 shadow-2xs transition-colors cursor-pointer"
                      >
                        <span className="font-black text-xs">H2</span>
                        <span>Heading</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsInsertingImage(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-300 text-sky-800 font-bold hover:bg-sky-100 shadow-2xs transition-colors cursor-pointer"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-sky-600" />
                        <span>In-Body Image</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddBlock('tip')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-sky-300 text-slate-700 font-bold hover:text-sky-600 shadow-2xs transition-colors cursor-pointer"
                      >
                        <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                        <span>Tip Box</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddBlock('quote')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-sky-300 text-slate-700 font-bold hover:text-sky-600 shadow-2xs transition-colors cursor-pointer"
                      >
                        <Quote className="w-3.5 h-3.5 text-sky-500" />
                        <span>Quote</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddBlock('ul')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-sky-300 text-slate-700 font-bold hover:text-sky-600 shadow-2xs transition-colors cursor-pointer"
                      >
                        <List className="w-3.5 h-3.5" />
                        <span>Bullet List</span>
                      </button>
                    </div>

                    {/* Blocks List */}
                    <div className="space-y-3">
                      {blocks.map((block, idx) => (
                        <div
                          key={idx}
                          className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs hover:border-slate-300 space-y-2 transition-all"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-extrabold uppercase tracking-wider text-sky-700 flex items-center gap-1.5">
                              <span className="w-4 h-4 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center text-[9px] font-bold">
                                {idx + 1}
                              </span>
                              <span>
                                {block.t === 'p' && 'Paragraph'}
                                {block.t === 'h2' && 'Section Heading'}
                                {block.t === 'img' && 'In-Body Image'}
                                {block.t === 'tip' && 'Key Takeaway Tip Box'}
                                {block.t === 'quote' && 'Expert Quote'}
                                {block.t === 'ul' && 'Bullet Points List'}
                              </span>
                            </span>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleMoveBlock(idx, 'up')}
                                disabled={idx === 0}
                                className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                                title="Move Up"
                              >
                                ▲
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveBlock(idx, 'down')}
                                disabled={idx === blocks.length - 1}
                                className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer"
                                title="Move Down"
                              >
                                ▼
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveBlock(idx)}
                                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer ml-1"
                                title="Delete Block"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Block Inputs */}
                          {block.t === 'p' && (
                            <textarea
                              rows={3}
                              value={block.v || ''}
                              onChange={(e) => handleUpdateBlockValue(idx, e.target.value)}
                              placeholder="Enter paragraph text..."
                              className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium text-slate-800 text-xs"
                            />
                          )}

                          {block.t === 'h2' && (
                            <input
                              type="text"
                              value={block.v || ''}
                              onChange={(e) => handleUpdateBlockValue(idx, e.target.value)}
                              placeholder="Enter section heading..."
                              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-bold text-slate-900 text-sm"
                            />
                          )}

                          {/* In-Body Image Block */}
                          {block.t === 'img' && (
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                              <div className="flex items-center gap-3">
                                <div className="w-24 h-16 rounded-lg bg-slate-200 border border-slate-300 overflow-hidden shrink-0">
                                  <img
                                    src={block.url}
                                    alt={block.alt || 'preview'}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="flex-1 space-y-1.5">
                                  <input
                                    type="text"
                                    value={block.url || ''}
                                    onChange={(e) => handleUpdateBlockExtra(idx, 'url', e.target.value)}
                                    placeholder="Image URL..."
                                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-700"
                                  />
                                  <div className="grid grid-cols-2 gap-2">
                                    <input
                                      type="text"
                                      value={block.alt || ''}
                                      onChange={(e) => handleUpdateBlockExtra(idx, 'alt', e.target.value)}
                                      placeholder="Alt text (SEO essential)..."
                                      className="w-full px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px]"
                                    />
                                    <input
                                      type="text"
                                      value={block.caption || ''}
                                      onChange={(e) => handleUpdateBlockExtra(idx, 'caption', e.target.value)}
                                      placeholder="Caption under photo..."
                                      className="w-full px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px]"
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {block.t === 'tip' && (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={block.label || ''}
                                onChange={(e) => handleUpdateBlockExtra(idx, 'label', e.target.value)}
                                placeholder="Callout label (e.g. Pro Tip, The Golden Rule)..."
                                className="w-full px-3 py-1.5 rounded-lg bg-amber-50/50 border border-amber-200 focus:outline-none focus:border-amber-400 font-bold text-amber-900 text-xs"
                              />
                              <textarea
                                rows={2}
                                value={block.v || ''}
                                onChange={(e) => handleUpdateBlockValue(idx, e.target.value)}
                                placeholder="Tip advice or warning content..."
                                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-medium text-slate-800 text-xs"
                              />
                            </div>
                          )}

                          {block.t === 'quote' && (
                            <div className="space-y-2">
                              <textarea
                                rows={2}
                                value={block.v || ''}
                                onChange={(e) => handleUpdateBlockValue(idx, e.target.value)}
                                placeholder="Quote text..."
                                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-serif italic text-slate-800 text-xs"
                              />
                              <input
                                type="text"
                                value={block.by || ''}
                                onChange={(e) => handleUpdateBlockExtra(idx, 'by', e.target.value)}
                                placeholder="Attributed to (e.g. Tanvir Hasan · Lead Hardware Lab)..."
                                className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-semibold text-slate-600 text-xs"
                              />
                            </div>
                          )}

                          {block.t === 'ul' && (
                            <div className="space-y-1.5">
                              {Array.isArray(block.v) &&
                                block.v.map((item: string, itemIdx: number) => (
                                  <div key={itemIdx} className="flex items-center gap-2">
                                    <span className="text-sky-600 font-bold">•</span>
                                    <input
                                      type="text"
                                      value={item}
                                      onChange={(e) => {
                                        const newItems = [...block.v];
                                        newItems[itemIdx] = e.target.value;
                                        handleUpdateBlockValue(idx, newItems);
                                      }}
                                      className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const newItems = block.v.filter((_: any, i: number) => i !== itemIdx);
                                        handleUpdateBlockValue(idx, newItems);
                                      }}
                                      className="text-slate-400 hover:text-rose-600"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                              <button
                                type="button"
                                onClick={() => {
                                  const newItems = [...(block.v || []), 'New list checkpoint'];
                                  handleUpdateBlockValue(idx, newItems);
                                }}
                                className="text-[11px] font-bold text-sky-600 hover:underline inline-flex items-center gap-1 mt-1 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                                <span>Add Bullet Item</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* MODE: RAW JSON */}
                {bodyEditorMode === 'json' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">
                        Directly edit or paste structured JSON array of blocks.
                      </span>
                      <button
                        type="button"
                        onClick={handleApplyJsonChanges}
                        className="px-3 py-1 rounded-lg bg-sky-600 text-white font-bold hover:bg-sky-700 shadow-xs cursor-pointer"
                      >
                        Apply JSON Changes
                      </button>
                    </div>
                    {jsonError && (
                      <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2 font-medium">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{jsonError}</span>
                      </div>
                    )}
                    <textarea
                      rows={14}
                      value={rawJsonText}
                      onChange={(e) => setRawJsonText(e.target.value)}
                      className="w-full p-3 font-mono text-xs rounded-xl bg-slate-900 text-slate-100 border border-slate-800 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                )}

                {/* MODE: LIVE RENDER */}
                {bodyEditorMode === 'preview' && (
                  <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-4 max-h-[450px] overflow-y-auto">
                    {coverImageUrl && (
                      <div className="h-44 rounded-2xl overflow-hidden mb-4">
                        <img src={coverImageUrl} alt={coverImageAlt} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="border-b border-slate-200 pb-4">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-sky-600">
                        {category} • {readTime} min read
                      </span>
                      <h1 className="text-xl font-bold text-slate-900 mt-1">{title || 'Story Title'}</h1>
                      <p className="text-xs text-slate-600 mt-2 italic font-serif leading-relaxed">
                        {standfirst || 'Lead summary snippet...'}
                      </p>
                    </div>

                    <div className="space-y-4">
                      {blocks.map((b, i) => (
                        <RenderBlock key={i} block={b} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB 2: FULL SEO SUITE & SERP PREVIEWS
              ========================================================================= */}
          {activeMainTab === 'seo' && (
            <div className="space-y-6">
              {/* SEO Health Scorecard */}
              <div className="bg-gradient-to-r from-sky-900 to-[#0c4a6e] rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
                <div className="absolute right-0 top-0 w-64 h-64 bg-sky-400/10 rounded-full blur-3xl pointer-events-none" />
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 z-10 relative">
                  <div>
                    <div className="flex items-center gap-2">
                      <Globe className="w-5 h-5 text-sky-300" />
                      <h3 className="text-lg font-bold text-white">SEO Health &amp; Discoverability</h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-2xl font-black">{seoAudit.score}/100</span>
                      <span className="block text-[10px] text-sky-200 font-bold uppercase tracking-wider">
                        {seoAudit.score >= 80
                          ? 'Excellent SEO'
                          : seoAudit.score >= 50
                          ? 'Needs Optimization'
                          : 'Poor SEO'}
                      </span>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center">
                      {seoAudit.score >= 80 ? (
                        <ShieldCheck className="w-6 h-6 text-emerald-300" />
                      ) : (
                        <AlertTriangle className="w-6 h-6 text-amber-300" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-black/30 h-2 rounded-full overflow-hidden mt-4">
                  <div
                    className={`h-full transition-all duration-500 rounded-full ${
                      seoAudit.score >= 80 ? 'bg-emerald-400' : seoAudit.score >= 50 ? 'bg-amber-400' : 'bg-rose-400'
                    }`}
                    style={{ width: `${seoAudit.score}%` }}
                  />
                </div>

                {/* Audit Checklist pills */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/10">
                  {seoAudit.checks.map((chk, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 text-[11px] bg-white/10 rounded-xl px-2.5 py-1.5 backdrop-blur-xs"
                    >
                      {chk.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      )}
                      <div className="truncate">
                        <span className="font-bold text-white block truncate">{chk.label}</span>
                        <span className="text-[10px] text-sky-200 block truncate">{chk.tip}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SEO Fields Form */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Meta Title */}
                <div className="space-y-1.5 md:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">Meta Title (Search Heading) *</label>
                    <span
                      className={`text-[10px] font-bold ${
                        metaTitle.length >= 35 && metaTitle.length <= 65
                          ? 'text-emerald-600'
                          : 'text-amber-600'
                      }`}
                    >
                      {metaTitle.length}/60 chars
                    </span>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. How to Check MacBook Battery Cycles | Reneoo Lab Guide"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 font-semibold text-slate-900 text-xs"
                  />
                </div>

                {/* Focus Keyword */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Primary Focus Keyword</label>
                  <input
                    type="text"
                    placeholder="e.g. MacBook battery cycles, used iPhone Dhaka"
                    value={focusKeyword}
                    onChange={(e) => setFocusKeyword(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-xs font-semibold text-slate-800"
                  />
                </div>

                {/* Structured Data Type */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Schema.org Structured Data</label>
                  <select
                    value={structuredDataType}
                    onChange={(e) => setStructuredDataType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <option value="TechArticle">TechArticle (Lab diagnostics &amp; teardown reports)</option>
                    <option value="BlogPosting">BlogPosting (Market tips &amp; general stories)</option>
                    <option value="HowTo">HowTo (Step-by-step diagnostic checklist)</option>
                    <option value="Review">Review (Hardware condition evaluation)</option>
                  </select>
                </div>

                {/* Meta Description */}
                <div className="space-y-1.5 md:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-slate-700">Meta Description (SERP Snippet) *</label>
                    <span
                      className={`text-[10px] font-bold ${
                        metaDescription.length >= 120 && metaDescription.length <= 160
                          ? 'text-emerald-600'
                          : 'text-amber-600'
                      }`}
                    >
                      {metaDescription.length}/160 chars
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Clear description explaining what the reader discovers. Highlight authenticity, lab tests, and genuine parts..."
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-xs text-slate-800 leading-relaxed"
                  />
                </div>

                {/* Canonical URL */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Canonical URL Override</label>
                  <input
                    type="text"
                    placeholder={`https://reneoo.com/journal/${slug || 'article-slug'}`}
                    value={canonicalUrl}
                    onChange={(e) => setCanonicalUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-xs font-mono text-slate-700"
                  />
                </div>

                {/* Social Share OG Image URL */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Social Share Image (Open Graph)</label>
                  <input
                    type="text"
                    placeholder={coverImageUrl || 'https://images.unsplash.com/...'}
                    value={ogImage}
                    onChange={(e) => setOgImage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:border-sky-500 text-xs font-mono text-slate-700"
                  />
                </div>

                {/* Robots NoIndex Switch */}
                <div className="md:col-span-2 flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <span className="font-bold text-slate-800 block">Search Engine Robots Indexing</span>
                    <span className="text-[11px] text-slate-500">
                      {noIndex
                        ? 'noindex, nofollow (Hidden from Google search results)'
                        : 'index, follow (Allowed to rank in Google & search engines)'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNoIndex(!noIndex)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      !noIndex ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        !noIndex ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* SERP & Social Previews */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-sky-600" />
                    <span>Real-Time Search &amp; Social Snippet Previews</span>
                  </span>

                  <div className="flex items-center bg-white border border-slate-200 rounded-xl p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setSeoPreviewTab('google')}
                      className={`px-3 py-1 rounded-lg transition-colors ${
                        seoPreviewTab === 'google' ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
                      }`}
                    >
                      Google SERP
                    </button>
                    <button
                      type="button"
                      onClick={() => setSeoPreviewTab('social')}
                      className={`px-3 py-1 rounded-lg transition-colors ${
                        seoPreviewTab === 'social' ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
                      }`}
                    >
                      Social OG Card
                    </button>
                    <button
                      type="button"
                      onClick={() => setSeoPreviewTab('schema')}
                      className={`px-3 py-1 rounded-lg transition-colors ${
                        seoPreviewTab === 'schema' ? 'bg-sky-50 text-sky-700' : 'text-slate-600'
                      }`}
                    >
                      Schema JSON-LD
                    </button>
                  </div>
                </div>

                {/* Google Desktop Preview */}
                {seoPreviewTab === 'google' && (
                  <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-2xs space-y-1 max-w-xl">
                    <div className="flex items-center gap-2 text-xs text-slate-700">
                      <div className="w-4 h-4 rounded-full bg-sky-600 text-white flex items-center justify-center text-[9px] font-black">
                        R
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[12px] font-medium text-slate-800 leading-none">Reneoo Bangladesh</span>
                        <span className="text-[10px] text-slate-400 font-mono leading-tight">
                          https://reneoo.com › journal › {slug || 'guide-slug'}
                        </span>
                      </div>
                    </div>
                    <h4 className="text-base font-semibold text-[#1a0dab] hover:underline cursor-pointer pt-1 line-clamp-1">
                      {metaTitle || title || 'Story Title — Reneoo Certified Refurbished'}
                    </h4>
                    <p className="text-xs text-[#4d5156] line-clamp-2 leading-relaxed">
                      {metaDescription || standfirst || 'Comprehensive technical teardown and diagnostic guide for certified pre-owned gadgets in Bangladesh.'}
                    </p>
                  </div>
                )}

                {/* Social Share OG Card */}
                {seoPreviewTab === 'social' && (
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs max-w-md">
                    <div className="h-44 bg-slate-100 relative">
                      {ogImage || coverImageUrl ? (
                        <img
                          src={ogImage || coverImageUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center text-white"
                          style={{ background: activeGradient }}
                        >
                          <BookOpen className="w-8 h-8 opacity-40" />
                        </div>
                      )}
                    </div>
                    <div className="p-3 space-y-1 bg-slate-50">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        reneoo.com
                      </span>
                      <h4 className="text-xs font-bold text-slate-900 truncate">
                        {metaTitle || title || 'Story Title'}
                      </h4>
                      <p className="text-[11px] text-slate-500 line-clamp-2">
                        {metaDescription || standfirst || 'Discover genuine pre-owned gadget diagnostics and buying guides.'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Schema.org Structured Data */}
                {seoPreviewTab === 'schema' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">
                        Automatically injected into HTML head as application/ld+json for rich snippets.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(
                            JSON.stringify(
                              {
                                '@context': 'https://schema.org',
                                '@type': structuredDataType,
                                headline: metaTitle || title,
                                description: metaDescription || standfirst,
                                image: [coverImageUrl || ogImage],
                                author: {
                                  '@type': 'Person',
                                  name: author,
                                },
                                publisher: {
                                  '@type': 'Organization',
                                  name: 'Reneoo Labs Bangladesh',
                                  url: 'https://reneoo.com',
                                },
                                datePublished: new Date().toISOString(),
                              },
                              null,
                              2
                            )
                          );
                          showToast('Copied JSON-LD schema to clipboard');
                        }}
                        className="inline-flex items-center gap-1 text-sky-600 font-bold hover:underline cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy Schema JSON-LD</span>
                      </button>
                    </div>
                    <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-[10px] overflow-x-auto max-h-48">
                      {JSON.stringify(
                        {
                          '@context': 'https://schema.org',
                          '@type': structuredDataType,
                          headline: metaTitle || title,
                          description: metaDescription || standfirst,
                          image: [coverImageUrl || ogImage || 'https://reneoo.com/og-default.jpg'],
                          author: {
                            '@type': 'Person',
                            name: author,
                          },
                          publisher: {
                            '@type': 'Organization',
                            name: 'Reneoo Labs Bangladesh',
                            url: 'https://reneoo.com',
                          },
                          datePublished: new Date().toISOString(),
                        },
                        null,
                        2
                      )}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB 3: FEATURED COVER IMAGE & ARTWORK PALETTE
              ========================================================================= */}
          {activeMainTab === 'media' && (
            <div className="space-y-6">
              {/* Cover Image Uploader */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-purple-600" />
                      <span>Featured Cover Image</span>
                    </h3>
                  </div>

                  <input
                    type="file"
                    ref={coverFileInputRef}
                    onChange={handleCoverFileSelected}
                    accept="image/*"
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => coverFileInputRef.current?.click()}
                    disabled={isUploadingCover}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-bold shadow-md shadow-purple-600/20 hover:opacity-95 transition-all cursor-pointer"
                  >
                    {isUploadingCover ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Cover Image</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Image Preview & URL input */}
                {coverImageUrl ? (
                  <div className="space-y-3">
                    <div className="h-56 w-full rounded-2xl overflow-hidden border border-slate-200 relative group bg-slate-900">
                      <img
                        src={coverImageUrl}
                        alt={coverImageAlt || title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => coverFileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-bold shadow-md hover:bg-slate-100"
                        >
                          Replace Photo
                        </button>
                        <button
                          type="button"
                          onClick={() => setCoverImageUrl('')}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-md hover:bg-rose-700"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">Image Alt Text (SEO)</label>
                        <input
                          type="text"
                          value={coverImageAlt}
                          onChange={(e) => setCoverImageAlt(e.target.value)}
                          placeholder="Describe image for Google image search & accessibility..."
                          className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">Image Caption (Optional)</label>
                        <input
                          type="text"
                          value={coverImageCaption}
                          onChange={(e) => setCoverImageCaption(e.target.value)}
                          placeholder="Photographed at Reneoo Diagnostics Lab, Dhanmondi..."
                          className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => coverFileInputRef.current?.click()}
                    className="border-2 border-dashed border-slate-200 hover:border-purple-400 rounded-2xl p-8 text-center cursor-pointer transition-colors bg-slate-50/50"
                  >
                    <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <span className="font-bold text-slate-700 block text-xs">
                      Drag and drop image here, or click to browse
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-1">
                      Supports JPG, PNG, WEBP up to 15MB. Stored directly on backend.
                    </span>
                  </div>
                )}

                {/* Direct URL input fallback */}
                <div className="space-y-1 pt-1">
                  <label className="text-[11px] font-bold text-slate-600">
                    Or paste direct image URL (Unsplash, Cloudinary, CDN)
                  </label>
                  <input
                    type="text"
                    value={coverImageUrl}
                    onChange={(e) => {
                      setCoverImageUrl(e.target.value);
                      if (!ogImage) setOgImage(e.target.value);
                    }}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700"
                  />
                </div>
              </div>

              {/* Graphic Silhouette & Gradient Tone Fallback */}
              <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-sky-600" />
                    <span>Graphic Art &amp; Hardware Badge Fallback</span>
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Displayed if no photographic cover image is chosen
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Device Kind */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">Hardware Silhouette</label>
                    <div className="flex flex-wrap gap-1.5">
                      {DEVICE_KINDS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setDeviceKind(item.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl font-bold text-[11px] border transition-all cursor-pointer ${
                              deviceKind === item.id
                                ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{item.label.split(' ')[0]}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tone Presets */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">Gradient Palette Preset</label>
                    <div className="flex flex-wrap gap-1.5">
                      {TONE_PRESETS.map((p) => (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => {
                            setColorA(p.a);
                            setColorB(p.b);
                            setDeviceTone(p.tone);
                          }}
                          className="w-6 h-6 rounded-lg border border-slate-300 shadow-2xs hover:scale-110 transition-transform cursor-pointer relative"
                          style={{ background: `linear-gradient(135deg, ${p.a}, ${p.b})` }}
                          title={p.name}
                        >
                          {colorA === p.a && colorB === p.b && (
                            <Check className="w-3.5 h-3.5 text-white absolute inset-0 m-auto" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Artwork Badge Preview */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-600">Badge Render Preview</label>
                    <div
                      className="h-16 rounded-xl p-3 flex items-center justify-between text-white shadow-xs relative overflow-hidden"
                      style={{ background: activeGradient }}
                    >
                      <span className="font-black text-2xl opacity-20 absolute right-2 bottom-0">
                        {artNum}
                      </span>
                      <div className="z-10">
                        <span className="text-[10px] uppercase font-bold tracking-wider opacity-80 block">
                          {deviceKind} • {deviceTone}
                        </span>
                        <span className="text-xs font-bold truncate max-w-[150px] block">
                          {title || 'Story Artwork'}
                        </span>
                      </div>
                      <span className="text-xs font-mono font-bold bg-white/20 backdrop-blur-xs px-2 py-0.5 rounded-lg z-10">
                        #{artNum}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Section: Publishing & Featured Pin Footer Switches */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              {/* Published Switch */}
              <label className="flex items-center gap-2.5 cursor-pointer">
                <button
                  type="button"
                  onClick={() => setIsPublished(!isPublished)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    isPublished ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      isPublished ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
                <div className="flex flex-col">
                  <span className="font-bold text-slate-800">Publish Immediately</span>
                  <span className="text-[10px] text-slate-500">
                    {isPublished ? 'Live on storefront tech journal' : 'Saved as private draft'}
                  </span>
                </div>
              </label>

              {/* Featured Switch */}
              <label className="flex items-center gap-2.5 cursor-pointer">
                <button
                  type="button"
                  onClick={() => setFeatured(!featured)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    featured ? 'bg-purple-600' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      featured ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </button>
                <div className="flex flex-col">
                  <span className="font-bold text-slate-800">Pin to Featured Spotlight</span>
                  <span className="text-[10px] text-slate-500">
                    Promoted to homepage hero banner slot
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <span className="text-[11px] text-slate-400">
              SEO Score: <strong className="text-slate-700">{seoAudit.score}/100</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Saving to Database...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>{isEditing ? 'Save Changes' : 'Publish Story'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* IN-BODY IMAGE INSERTER MODAL */}
      {isInsertingImage && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">Insert In-Body Image</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsInsertingImage(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="file"
              ref={bodyFileInputRef}
              onChange={handleBodyFileSelected}
              accept="image/*"
              className="hidden"
            />

            {/* Direct Upload button */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => bodyFileInputRef.current?.click()}
                disabled={isUploadingBodyImage}
                className="w-full py-4 border-2 border-dashed border-sky-200 hover:border-sky-400 rounded-2xl flex flex-col items-center justify-center bg-sky-50/50 hover:bg-sky-50 transition-colors cursor-pointer"
              >
                {isUploadingBodyImage ? (
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-600">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Uploading file to Reneoo Media Server...</span>
                  </div>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-sky-600 mb-1" />
                    <span className="text-xs font-bold text-sky-800">
                      Upload Image from Computer
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Saves to /uploads/journal directly
                    </span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2 text-slate-300">
                <div className="h-[1px] bg-slate-200 flex-1" />
                <span className="text-[10px] text-slate-400 font-bold uppercase">or image url</span>
                <div className="h-[1px] bg-slate-200 flex-1" />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Image URL</label>
                <input
                  type="text"
                  placeholder="https://images.unsplash.com/... or /uploads/..."
                  value={insertImageUrl}
                  onChange={(e) => setInsertImageUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Alt Text (Crucial for SEO)</label>
                <input
                  type="text"
                  placeholder="Describe the hardware defect, test setup, or graph..."
                  value={insertImageAlt}
                  onChange={(e) => setInsertImageAlt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Photo Caption</label>
                <input
                  type="text"
                  placeholder="Fig 1.2: Battery cycle telemetry diagnostic read-out."
                  value={insertImageCaption}
                  onChange={(e) => setInsertImageCaption(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800"
                />
              </div>

              {insertImageUrl && (
                <div className="h-32 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                  <img src={insertImageUrl} alt="preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsInsertingImage(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmInsertImage}
                disabled={!insertImageUrl}
                className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold shadow-md shadow-sky-600/20 hover:bg-sky-700 transition-all cursor-pointer disabled:opacity-50"
              >
                Insert into Article
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =================================================================================
   STORY PREVIEW READER MODAL (Displays story as seen by a storefront customer)
   ================================================================================= */
interface PreviewModalProps {
  article: Article;
  onClose: () => void;
  onEdit: () => void;
}

function StoryPreviewModal({ article, onClose, onEdit }: PreviewModalProps) {
  const coverImage = article.coverImageUrl || article.art?.coverImageUrl;
  const bgGradient =
    article.art?.a && article.art?.b
      ? `linear-gradient(135deg, ${article.art.a} 0%, ${article.art.b} 100%)`
      : 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        {/* Banner Graphic or Photographic Cover Header */}
        {coverImage ? (
          <div className="h-64 relative overflow-hidden bg-slate-900 flex flex-col justify-between p-6 sm:p-8 text-white">
            <img
              src={coverImage}
              alt={article.art?.coverImageAlt || article.title}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/60 to-black/40" />

            <div className="flex items-center justify-between z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-black/40 backdrop-blur-md text-white border border-white/20">
                {article.category || 'General'}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onEdit}
                  className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-xs font-bold text-white transition-colors cursor-pointer flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-xl bg-black/40 hover:bg-black/60 backdrop-blur-md text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="z-10 mt-6">
              <div className="flex items-center gap-3 text-xs text-white/80 font-medium mb-1">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{article.readTime || 5} min read</span>
                </span>
                {article.seo?.focusKeyword && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-sky-200 font-semibold">
                      <Globe className="w-3 h-3" />
                      <span>{article.seo.focusKeyword}</span>
                    </span>
                  </>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                {article.title}
              </h1>
            </div>
          </div>
        ) : (
          <div
            className="p-8 text-white relative overflow-hidden flex flex-col justify-between min-h-[180px]"
            style={{ background: bgGradient }}
          >
            <span className="absolute -bottom-8 -right-4 text-9xl font-black text-white/10 select-none pointer-events-none">
              {article.art?.num || '01'}
            </span>

            <div className="flex items-center justify-between z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-black/25 backdrop-blur-md text-white border border-white/20">
                {article.category || 'General'}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onEdit}
                  className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md text-xs font-bold text-white transition-colors cursor-pointer flex items-center gap-1"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-xl bg-black/20 hover:bg-black/30 backdrop-blur-md text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="z-10 mt-6">
              <div className="flex items-center gap-3 text-xs text-white/80 font-medium mb-1">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{article.readTime || 5} min read</span>
                </span>
                <span>•</span>
                <span className="capitalize">
                  {article.art?.kind || 'tech'} • {article.art?.tone || 'slate'}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                {article.title}
              </h1>
            </div>
          </div>
        )}

        {/* Article Reader Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 text-slate-800 text-sm">
          {/* Standfirst / Excerpt Lead */}
          <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-100 text-slate-700 font-medium italic text-base leading-relaxed">
            "{article.standfirst}"
          </div>

          {/* Author & Timestamp */}
          <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-bold uppercase">
                {(article.author || 'A')[0]}
              </div>
              <div>
                <span className="font-bold text-slate-800 block capitalize">
                  {article.author || 'Editorial'}
                </span>
                <span className="text-[11px] text-slate-400">Technical Author &amp; Diagnostics</span>
              </div>
            </div>

            <div className="text-right">
              <span className="font-mono text-slate-400 text-[11px] block">
                /journal/{article.slug}
              </span>
              <span className="text-[11px] text-emerald-600 font-bold">
                {article.isPublished !== false ? '● Live on Storefront' : '○ Private Draft'}
              </span>
            </div>
          </div>

          {/* Rendered Story Content Blocks */}
          <div className="space-y-5">
            {article.blocks && article.blocks.length > 0 ? (
              article.blocks.map((block, idx) => <RenderBlock key={idx} block={block} />)
            ) : (
              <p className="text-slate-400 italic">No content blocks found for this article.</p>
            )}
          </div>

          {/* Tags */}
          {article.tags && article.tags.length > 0 && (
            <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Topics:</span>
              {article.tags.map((t, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Preview Footer */}
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
          <span className="text-xs text-slate-500">
            Previewing reader view as formatted in the Reneoo Tech Journal
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
          >
            Close Reader
          </button>
        </div>
      </div>
    </div>
  );
}

/* Helper to render formatted story blocks including in-body images */
function RenderBlock({ block }: { block: any }) {
  if (!block) return null;

  // Paragraph
  if (block.t === 'p') {
    return <p className="text-slate-700 leading-relaxed text-sm">{block.v}</p>;
  }

  // Heading 1 & 2
  if (block.t === 'h1' || block.t === 'h2') {
    return (
      <h2 className="text-lg sm:text-xl font-bold text-[#0c4a6e] pt-3 tracking-tight">
        {block.v}
      </h2>
    );
  }

  // In-Body Image
  if (block.t === 'img') {
    return (
      <figure className="my-5 space-y-2">
        <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-slate-50">
          <img
            src={block.url}
            alt={block.alt || 'article image'}
            className="w-full h-auto max-h-[450px] object-cover"
            loading="lazy"
          />
        </div>
        {block.caption && (
          <figcaption className="text-center text-xs text-slate-500 italic font-medium">
            {block.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  // Tip Callout Card
  if (block.t === 'tip') {
    return (
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/90 text-amber-950 space-y-1 my-3">
        <div className="flex items-center gap-2 font-bold text-xs text-amber-800">
          <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{block.label || 'The Golden Rule'}</span>
        </div>
        <p className="text-xs leading-relaxed text-amber-900/90">{block.v}</p>
      </div>
    );
  }

  // Expert Quote
  if (block.t === 'quote') {
    return (
      <blockquote className="border-l-4 border-sky-500 pl-4 py-2 my-3 space-y-1.5 bg-sky-50/40 rounded-r-2xl">
        <p className="font-serif italic text-slate-800 text-sm leading-relaxed">
          "{block.v}"
        </p>
        {block.by && (
          <span className="block text-xs font-bold text-sky-700 not-italic">
            — {block.by}
          </span>
        )}
      </blockquote>
    );
  }

  // Bullet List
  if (block.t === 'ul' && Array.isArray(block.v)) {
    return (
      <ul className="space-y-2 text-xs text-slate-700 my-2 pl-2">
        {block.v.map((item: string, i: number) => (
          <li key={i} className="flex items-start gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5 shrink-0" />
            <span className="leading-relaxed">{item}</span>
          </li>
        ))}
      </ul>
    );
  }

  return null;
}
