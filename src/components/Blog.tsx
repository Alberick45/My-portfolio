import React, { useState, useEffect, useRef } from 'react';
import { adminHeaders, adminLogin, adminLogout } from '../lib/adminAuth';
import { Calendar, Clock, ArrowRight, ArrowLeft, Plus, X, Trash2, Edit2, Lock, Key, Search, Link2, Check } from 'lucide-react';
import { SocialShareBar } from './3d/WorkshopModal';
import { Markdown, readTimeLabel, wordCount } from '../lib/markdown';
import PostCover from './motion/PostCover';

interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  readTime: string;
  category: string;
  categoryColor: string;
  gradient: string;
  draft?: boolean;
}

const DEFAULT_POSTS: BlogPost[] = [
  {
    id: 'default-1',
    title: "My Journey Learning Hardware Basics",
    excerpt: "Exploring the fascinating world of electronics and hardware during my internship and the valuable lessons I've learned along the way.",
    content: "During my internship, I had the incredible opportunity to dive into the fundamentals of electronics and microcontrollers. Working with hands-on hardware circuits helped demystify how software interacts with physical logic gates, microcontrollers, and real-world inputs.",
    date: "May 15, 2025",
    readTime: "5 min read",
    category: "Hardware",
    categoryColor: "bg-emerald-50 text-emerald-700 border-emerald-100",
    gradient: "from-emerald-400 to-teal-500"
  },
  {
    id: 'default-2',
    title: "Building The Mood Match: Challenges and Solutions",
    excerpt: "An inside look at the development process of my mood-matching platform and how I'm overcoming technical challenges.",
    content: "The Mood Match concept relies on sentiment analysis and user preferences. Bridging the API integrations, ensuring sub-second response times, and selecting accurate recommendation paths was both challenging and rewarding. I designed a customized matching algorithm to make music suggestions feel highly responsive and natural.",
    date: "April 28, 2025",
    readTime: "4 min read",
    category: "Development",
    categoryColor: "bg-indigo-50 text-indigo-700 border-indigo-100",
    gradient: "from-indigo-400 to-blue-500"
  },
  {
    id: 'default-3',
    title: "The Intersection of Technology and Spirituality",
    excerpt: "Reflecting on how technology can enhance spiritual experiences and foster meaningful connections in our digital age.",
    content: "In a world dominated by rapid notifications and short attention spans, designing spaces for quiet reflection and spiritual community becomes vital. By leveraging clean, simple interface design, we can build online spaces that encourage meditation, prayer, and deep connection.",
    date: "April 10, 2025",
    readTime: "6 min read",
    category: "Reflection",
    categoryColor: "bg-amber-50 text-amber-700 border-amber-100",
    gradient: "from-amber-400 to-orange-500"
  }
];

const DEFAULT_CATEGORIES = ['Development', 'Hardware', 'Reflection', 'Life & Tech'];

const CATEGORY_THEMES: { [key: string]: { categoryColor: string; gradient: string } } = {
  'Development': { categoryColor: 'bg-indigo-50 text-indigo-700 border-indigo-100', gradient: 'from-indigo-400 to-blue-500' },
  'Hardware': { categoryColor: 'bg-emerald-50 text-emerald-700 border-emerald-100', gradient: 'from-emerald-400 to-teal-500' },
  'Reflection': { categoryColor: 'bg-amber-50 text-amber-700 border-amber-100', gradient: 'from-amber-400 to-orange-500' },
  'Life & Tech': { categoryColor: 'bg-rose-50 text-rose-700 border-rose-100', gradient: 'from-pink-400 to-rose-500' },
};

const BACKUP_THEMES = [
  { categoryColor: 'bg-cyan-50 text-cyan-700 border-cyan-100', gradient: 'from-cyan-400 to-sky-500' },
  { categoryColor: 'bg-purple-50 text-purple-700 border-purple-100', gradient: 'from-purple-400 to-fuchsia-500' },
  { categoryColor: 'bg-violet-50 text-violet-700 border-violet-100', gradient: 'from-violet-400 to-indigo-500' },
  { categoryColor: 'bg-lime-50 text-lime-700 border-lime-100', gradient: 'from-lime-400 to-green-500' },
  { categoryColor: 'bg-teal-50 text-teal-700 border-teal-100', gradient: 'from-teal-400 to-emerald-500' }
];

const getCategoryTheme = (cat: string) => {
  if (CATEGORY_THEMES[cat]) return CATEGORY_THEMES[cat];
  let hash = 0;
  for (let i = 0; i < cat.length; i++) {
    hash = cat.charCodeAt(i) + ((hash << 5) - hash);
  }
  const idx = Math.abs(hash) % BACKUP_THEMES.length;
  return BACKUP_THEMES[idx];
};

const postTime = (d: string): number => {
  const t = Date.parse(d);
  return Number.isNaN(t) ? 0 : t;
};

interface BlogProps {
  teaser?: boolean;
  onOpenModal?: (title: string, content: React.ReactNode, subtitle?: string) => void;
}

const Blog: React.FC<BlogProps> = ({ teaser = false, onOpenModal }) => {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState('All');
  const [copiedLink, setCopiedLink] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDraft, setIsDraft] = useState(false);
  const readerRef = useRef<HTMLDivElement>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertTag = (tag: string) => {
    const start = textareaRef.current?.selectionStart || 0;
    const end = textareaRef.current?.selectionEnd || 0;
    const text = content;
    const before = text.substring(0, start);
    const after = text.substring(end, text.length);

    setContent(before + tag + after);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileInsert = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVid = file.type.startsWith('video/');

    if (isVid) {
      // Videos: Sign parameters on serverless backend, upload directly to Cloudinary
      try {
        const timestamp = Math.round(Date.now() / 1000);
        const paramsToSign = {
          folder: 'portfolio_videos',
          timestamp: timestamp
        };

        const signRes = await fetch("/api/sign-cloudinary", {
          method: "POST",
          headers: adminHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ params: paramsToSign })
        });

        if (signRes.ok) {
          const signData = await signRes.json();

          const formData = new FormData();
          formData.append("file", file);
          formData.append("api_key", signData.api_key);
          formData.append("timestamp", timestamp.toString());
          formData.append("signature", signData.signature);
          formData.append("folder", 'portfolio_videos');

          const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${signData.cloud_name}/video/upload`, {
            method: "POST",
            body: formData
          });

          if (cloudRes.ok) {
            const cloudData = await cloudRes.json();
            const fileUrl = cloudData.secure_url;
            insertTag(`\n![video](${fileUrl})\n`);
            return;
          }
        }
      } catch (err) {
        console.warn("Direct Cloudinary video upload failed. Falling back to local Base64 storage.", err);
      }
    } else {
      // Images: Read as Base64 and send to serverless API (which commits directly to GitHub)
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64Content = event.target?.result as string;
        if (!base64Content) return;

        const rawBase64 = base64Content.split(',')[1];

        try {
          const res = await fetch("/api/upload", {
            method: "POST",
            headers: adminHeaders({ "Content-Type": "application/json" }),
            body: JSON.stringify({
              filename: file.name,
              fileContent: rawBase64
            })
          });

          if (res.ok) {
            const data = await res.json();
            const fileUrl = data.url;
            insertTag(`\n![${file.name}](${fileUrl})\n`);
            return;
          }
        } catch (err) {
          console.warn("Serverless image upload failed. Falling back to local Base64 storage.", err);
        }

        // Fallback: Local Base64 FileReader
        if (file.size > 2.5 * 1024 * 1024) {
          alert("Warning: LocalStorage has a 5MB limit. To prevent browser quota failures, please upload images/videos under 2.5MB, or use external URLs.");
        }
        insertTag(`\n![${file.name}](${base64Content})\n`);
      };
      reader.readAsDataURL(file);
      return;
    }

    // Fallback: Local Base64 FileReader for Video
    if (file.size > 2.5 * 1024 * 1024) {
      alert("Warning: LocalStorage has a 5MB limit. To prevent browser quota failures, please upload images/videos under 2.5MB, or use external URLs.");
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (!result) return;
      insertTag(`\n![video](${result})\n`);
    };
    reader.readAsDataURL(file);
  };

  // Auth state
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    return localStorage.getItem('isAdminLoggedIn') === 'true';
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [hasCredentials] = useState(true);
  
  // Login / Registration Form State
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Categories state
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [showAddCategoryInput, setShowAddCategoryInput] = useState(false);

  // Editing state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);

  // Form State for Post Creation/Edition
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Development');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [readTime, setReadTime] = useState('5 min read');

  // SHA-256 hashing helper
  const hashPassword = async (password: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  };

  // Load from local storage and FastAPI backend
  useEffect(() => {
    const loadInitialPosts = async () => {
      // Load posts dynamically from the statically served public/posts.json
      try {
        const res = await fetch("/posts.json");
        if (res.ok) {
          const data = await res.json();
          if (data && data.length > 0) {
            setPosts(data);
            localStorage.setItem('albert-portfolio-posts', JSON.stringify(data));
            return;
          }
        }
      } catch (err) {
        console.warn("Could not fetch posts statically. Reading from localStorage.", err);
      }

      // Fallback: load from localStorage
      const saved = localStorage.getItem('albert-portfolio-posts');
      if (saved) {
        try {
          setPosts(JSON.parse(saved));
        } catch (e) {
          setPosts(DEFAULT_POSTS);
        }
      } else {
        setPosts(DEFAULT_POSTS);
        localStorage.setItem('albert-portfolio-posts', JSON.stringify(DEFAULT_POSTS));
      }
    };

    loadInitialPosts();

    const savedCats = localStorage.getItem('albert-portfolio-categories');
    if (savedCats) {
      try {
        setCategories(JSON.parse(savedCats));
      } catch (e) {
        setCategories(DEFAULT_CATEGORIES);
      }
    }


    const handleStorageChange = () => {
      setIsAdminLoggedIn(localStorage.getItem('isAdminLoggedIn') === 'true');
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const savePostsToStorage = async (updatedPosts: BlogPost[]) => {
    setPosts(updatedPosts);
    localStorage.setItem('albert-portfolio-posts', JSON.stringify(updatedPosts));

    // Async push to serverless function (commits directly to GitHub)
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: adminHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ posts: updatedPosts }),
      });
      if (res.status === 401) alert("Not published: your admin session expired. Sign in again (terminal: sudo).");
      else if (!res.ok) alert("Not published: the server rejected the update (" + res.status + "). Your change is only saved in this browser.");
    } catch (err) {
      console.error("Failed to persist posts to backend:", err);
      alert("Not published: could not reach the server. Your change is only saved in this browser.");
    }
  };

  const saveCategoriesToStorage = (updatedCats: string[]) => {
    setCategories(updatedCats);
    localStorage.setItem('albert-portfolio-categories', JSON.stringify(updatedCats));
  };

  const handleOpenCreateModal = () => {
    setEditingPostId(null);
    setTitle('');
    if (categories.length > 0) {
      setCategory(categories[0]);
    }
    setExcerpt('');
    setContent('');
    setReadTime('5 min read');
    setIsDraft(false);
    setIsModalOpen(true);
    setShowAddCategoryInput(false);
    setNewCategoryInput('');
  };

  const handleOpenEditModal = (post: BlogPost, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingPostId(post.id);
    setTitle(post.title);
    setCategory(post.category);
    setExcerpt(post.excerpt);
    setContent(post.content);
    setReadTime(post.readTime);
    setIsDraft(!!post.draft);
    setIsModalOpen(true);
    setShowAddCategoryInput(false);
    setNewCategoryInput('');
  };

  const handleAddCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    if (categories.includes(trimmed)) {
      setCategory(trimmed);
      setNewCategoryInput('');
      setShowAddCategoryInput(false);
      return;
    }
    const updated = [...categories, trimmed];
    saveCategoriesToStorage(updated);
    setCategory(trimmed);
    setNewCategoryInput('');
    setShowAddCategoryInput(false);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authPassword) {
      setAuthError('Enter the admin password.');
      return;
    }
    const ok = await adminLogin(authPassword);
    setAuthPassword('');
    if (ok) {
      setIsAdminLoggedIn(true);
      setIsAuthModalOpen(false);
    } else {
      setAuthError('Invalid password.');
    }
  };

  const handleSavePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !excerpt || !content) return;

    // Pick visual themes dynamically
    const theme = getCategoryTheme(category);

    if (editingPostId) {
      // EDIT MODE
      const updated = posts.map(p => {
        if (p.id === editingPostId) {
          return {
            ...p,
            title,
            excerpt,
            content,
            category,
            categoryColor: theme.categoryColor,
            gradient: theme.gradient,
            readTime: readTimeLabel(content),
            draft: isDraft
          };
        }
        return p;
      });
      savePostsToStorage(updated);
    } else {
      // CREATE MODE
      const newPost: BlogPost = {
        id: Date.now().toString(),
        title,
        excerpt,
        content,
        date: new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        }),
        readTime: readTimeLabel(content),
        category,
        categoryColor: theme.categoryColor,
        gradient: theme.gradient,
        draft: isDraft
      };
      const updated = [newPost, ...posts];
      savePostsToStorage(updated);
    }

    // Reset fields & close modal
    setTitle('');
    setExcerpt('');
    setContent('');
    setReadTime('5 min read');
    setIsModalOpen(false);
    setEditingPostId(null);
  };

  const handleDeletePost = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this post?')) {
      const updated = posts.filter(post => post.id !== id);
      savePostsToStorage(updated);
      if (selectedPost?.id === id) {
        setSelectedPost(null);
      }
    }
  };

  const isAdmin = isAdminLoggedIn;
  const sorted = [...posts]
    .filter((p) => isAdmin || !p.draft)
    .sort((x, y) => postTime(y.date) - postTime(x.date));
  const catList = ['All', ...Array.from(new Set(sorted.map((p) => p.category)))];
  const q = query.trim().toLowerCase();
  const filtered = sorted.filter(
    (p) =>
      (activeCat === 'All' || p.category === activeCat) &&
      (!q || (p.title + ' ' + p.excerpt + ' ' + p.content).toLowerCase().includes(q))
  );
  const shown = teaser ? sorted.slice(0, 2) : filtered;
  const selIndex = selectedPost ? sorted.findIndex((p) => p.id === selectedPost.id) : -1;
  const newer = selIndex > 0 ? sorted[selIndex - 1] : null;
  const older = selIndex >= 0 && selIndex < sorted.length - 1 ? sorted[selIndex + 1] : null;

  const openPost = (post: BlogPost) => {
    setSelectedPost(post);
    setProgress(0);
    const url = new URL(window.location.href);
    url.searchParams.set('post', post.id);
    window.history.replaceState({}, '', url.toString());
  };
  const closePost = () => {
    setSelectedPost(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('post');
    window.history.replaceState({}, '', url.toString());
  };
  const copyPostLink = async (post: BlogPost) => {
    const url = new URL(window.location.origin + '/journal');
    url.searchParams.set('post', post.id);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch { /* clipboard unavailable */ }
  };

  // Deep link: /journal?post=<id> opens that entry once posts have loaded.
  useEffect(() => {
    if (posts.length === 0 || selectedPost) return;
    const id = new URLSearchParams(window.location.search).get('post');
    const hit = id ? posts.find((p) => p.id === id && (!p.draft || isAdminLoggedIn)) : null;
    if (hit) setSelectedPost(hit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts]);

  // Esc closes, arrows move between entries.
  useEffect(() => {
    if (!selectedPost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePost();
      if (e.key === 'ArrowLeft' && newer) openPost(newer);
      if (e.key === 'ArrowRight' && older) openPost(older);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPost, newer, older]);

  return (
    <section id="journal" className={`py-20 bg-blueprint-grid bg-[#121316] border-t border-sky-950/40 relative ${!teaser ? 'pt-28' : ''}`}>
      <div className="absolute inset-0 bg-dot-grid opacity-30 pointer-events-none"></div>

      <div className="container mx-auto px-4 md:px-6 z-10 relative">
        {/* Full Journal Back Button / Header Breadcrumb */}
        {!teaser && (
          <div className="max-w-6xl mx-auto mb-8 flex justify-between items-center font-mono-tech">
            <a 
              href="/#" 
              className="inline-flex items-center text-xs uppercase tracking-wide text-sky-400 hover:text-white transition-colors"
            >
              <ArrowRight size={14} className="mr-2 rotate-180" />
              Back to portfolio
            </a>
            {hasCredentials && (
              <button 
                onClick={() => {
                  if (isAdminLoggedIn) {
                    adminLogout();
                    setIsAdminLoggedIn(false);
                  } else {
                    setIsAuthModalOpen(true);
                  }
                }}
                className="text-[10px] uppercase font-bold border border-sky-500/20 bg-slate-900 text-sky-400 px-3 py-1.5 rounded-lg hover:bg-slate-800 transition-all"
              >
                {isAdminLoggedIn ? "Exit Console" : "Terminal Auth"}
              </button>
            )}
          </div>
        )}

        <div className="mb-12 border-b border-sky-950/80 pb-6 flex flex-col md:flex-row md:items-end justify-between relative">
          <div>
            <span className="font-mono-tech text-xs text-sky-500 uppercase tracking-widest cursor-pointer" onDoubleClick={() => setIsAuthModalOpen(true)}>
              Journal
            </span>
            <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight mt-1">
              Engineering <span className="text-sky-400">Journal</span>
            </h2>
          </div>
          <p className="text-slate-400 text-sm max-w-md mt-2 md:mt-0 font-sans">
            {teaser 
              ? "Chronological snippets documenting hardware iterations, testing failures, and active technical logs." 
              : "A running technical diary. Focuses on quick, natural entries about systems failures, research parameters, and micro-prototypes."}
          </p>
          
          {/* Admin Bar */}
          {isAdminLoggedIn && (
            <div className="absolute top-full left-0 right-0 mt-4 z-20 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900 border border-sky-500/20 rounded-xl p-4 shadow-2xl font-mono-tech">
              <span className="text-xs text-sky-400 flex items-center">
                <Lock size={14} className="mr-1.5 text-sky-400 animate-pulse" />
                CONSOLE_MODE: ADMINISTRATOR
              </span>
              <div className="flex gap-2">
                <button
                  onClick={handleOpenCreateModal}
                  className="bg-sky-500 hover:bg-sky-400 text-slate-950 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wide transition-all"
                >
                  <Plus size={12} className="inline mr-1" />
                  New Log Entry
                </button>
                <button
                  onClick={() => {
                    adminLogout();
                    setIsAdminLoggedIn(false);
                  }}
                  className="bg-slate-950 border border-red-500/20 hover:border-red-500/55 text-red-400 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wide transition-all"
                >
                  Close Console
                </button>
              </div>
            </div>
          )}
        </div>
        
        {!teaser && (
          <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between font-mono-tech">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by category">
              {catList.map((c) => (
                <button
                  key={c}
                  role="tab"
                  aria-selected={activeCat === c}
                  onClick={() => setActiveCat(c)}
                  className={`rounded-full border px-3 py-1 text-[11px] uppercase tracking-wide transition-colors ${
                    activeCat === c ? 'border-sky-400 bg-sky-500/20 text-sky-200' : 'border-sky-950 text-slate-400 hover:text-sky-300'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <label className="relative block md:w-64">
              <span className="sr-only">Search the journal</span>
              <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search entries…"
                className="w-full rounded-lg border border-sky-950 bg-slate-950 py-2 pl-8 pr-3 text-xs text-white focus:border-sky-400 focus:outline-none"
              />
            </label>
          </div>
        )}

        {/* Posts Grid */}
        <div className={`grid grid-cols-1 ${teaser ? 'md:grid-cols-2' : 'md:grid-cols-3'} gap-8 ${isAdminLoggedIn ? 'pt-20' : ''}`}>
          {shown.map((post) => (
            <div 
              key={post.id} 
              onClick={() => openPost(post)}
              className="group panel-workshop p-6 rounded-xl border-sky-500/10 hover:border-sky-400/40 transition-all duration-300 hover:-translate-y-1.5 cursor-pointer flex flex-col justify-between"
            >
              <div className="space-y-4">
                <PostCover content={post.content} category={post.category} />
                <div className="flex justify-between items-start">
                  <span className="font-mono-tech text-[10px] text-sky-400 bg-sky-950/40 border border-sky-900/50 px-2 py-0.5 rounded uppercase">
                    {post.category}
                  </span>
                  {post.draft && <span className="font-mono-tech text-[10px] text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded">DRAFT</span>}
                  {isAdminLoggedIn && (
                    <div className="flex gap-1 text-slate-800" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleOpenEditModal(post, e)}
                        className="bg-slate-900 border border-sky-950 text-sky-400 hover:text-white p-1.5 rounded transition-colors"
                        title="Edit Log"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button
                        onClick={(e) => handleDeletePost(post.id, e)}
                        className="bg-slate-900 border border-red-950 text-red-400 hover:text-white p-1.5 rounded transition-colors"
                        title="Delete Log"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-white group-hover:text-sky-400 transition-colors leading-snug">
                    {post.title}
                  </h3>
                  <p className="text-slate-400 text-xs font-sans leading-relaxed line-clamp-2">
                    {post.excerpt}
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-sky-950/60 flex justify-between items-center text-[10px] font-mono-tech text-slate-500">
                <div className="flex items-center">
                  <Calendar size={12} className="mr-1 text-sky-500/50" />
                  {post.date}
                </div>
                <span className="text-sky-400 group-hover:underline flex items-center">
                  Read Log <ArrowRight size={10} className="ml-1" />
                </span>
              </div>
            </div>
          ))}
        </div>
        
        {!teaser && posts.length > 0 && filtered.length === 0 && (
          <p className="py-10 text-center font-mono-tech text-xs text-slate-500">No entries match. Try a different search or category.</p>
        )}

        {posts.length === 0 && (
          <div className="text-center py-12 bg-slate-950/50 rounded-xl border border-dashed border-sky-950/30 font-mono-tech text-xs text-slate-500">
            <p className="mb-2">No journal logs available.{!teaser && " Double-click header to enter admin mode and write one!"}</p>
          </div>
        )}

        {/* View All / Teaser Navigation Button */}
        {teaser && posts.length > 0 && (
          <div className="text-center mt-12 font-mono-tech">
            <a 
              href="/journal" 
              className="border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 px-5 py-3 rounded-lg text-xs uppercase tracking-wide flex items-center justify-center transition-all w-fit mx-auto"
            >
              Explore Full Journal Log
              <ArrowRight size={14} className="ml-2" />
            </a>
          </div>
        )}
        {!teaser && (
          <div className="mt-16 rounded-xl border border-sky-950/60 bg-slate-900/40 p-8 text-center">
            <h3 className="mb-2 text-xl font-bold text-white">Got a thought on one of these?</h3>
            <p className="mx-auto mb-5 max-w-xl text-sm text-slate-400">
              I read every message. Tell me what I got wrong, or what you would build differently.
            </p>
            <a
              href="mailto:albertbaidenamissah@gmail.com"
              className="inline-block rounded-lg bg-sky-500 px-5 py-2.5 font-mono-tech text-xs font-bold uppercase text-slate-950 hover:bg-sky-400"
            >
              Email Albert
            </a>
          </div>
        )}
      </div>

      {/* Secret Auth Modal */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="panel-workshop max-w-md w-full rounded-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-sky-950/60 flex justify-between items-center bg-slate-900 rounded-t-2xl">
              <h3 className="text-sm font-bold text-white flex items-center font-mono-tech uppercase">
                <Key size={16} className="text-sky-400 mr-2" />
                Console Auth
              </h3>
              <button 
                onClick={() => {
                  setIsAuthModalOpen(false);
                  setAuthError('');
                }}
                className="text-slate-400 hover:text-white p-1 bg-slate-950 border border-sky-950 rounded-lg transition-colors"
              >
                <X size={14} />
              </button>
            </div>
            
            <form onSubmit={handleAuthSubmit} className="p-6 space-y-4 text-slate-300 font-mono-tech text-xs">
              {authError && (
                <div className="bg-rose-500/10 text-rose-400 text-xs px-3 py-2 rounded-lg border border-rose-500/20">
                  {authError}
                </div>
              )}


              <div>
                <label className="block text-slate-400 mb-1.5 uppercase">Password</label>
                <input 
                  type="password" 
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full px-4 py-2.5 rounded-lg border border-sky-950 bg-slate-950 text-white focus:outline-none focus:border-sky-400"
                  required
                />
              </div>

              {!hasCredentials && (
                <div>
                  <label className="block text-slate-400 mb-1.5 uppercase">Confirm Password</label>
                  <input 
                    type="password" 
                    value={authConfirmPassword}
                    onChange={(e) => setAuthConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
                    className="w-full px-4 py-2.5 rounded-lg border border-sky-950 bg-slate-950 text-white focus:outline-none focus:border-sky-400"
                    required
                  />
                  <p className="text-[10px] text-slate-500 mt-2">
                    Creating developer console credentials. The passphrase is encrypted and salted locally.
                  </p>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-4 border-t border-sky-950/60">
                <button 
                  type="button"
                  onClick={() => {
                    setIsAuthModalOpen(false);
                    setAuthError('');
                  }}
                  className="px-4 py-2 border border-sky-950 text-slate-400 rounded-lg hover:bg-slate-800 transition-colors uppercase text-[10px] font-bold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-lg transition-all uppercase text-[10px] font-bold"
                >
                  {hasCredentials ? 'Authenticate' : 'Save Credentials'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* modal - Create / Edit Post */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="panel-workshop rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-sky-500/20 animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-sky-950/60 flex justify-between items-center bg-slate-900 rounded-t-2xl">
              <h3 className="text-sm font-bold text-white flex items-center font-mono-tech uppercase">
                <Plus size={16} className="text-sky-400 mr-2" />
                {editingPostId ? 'Edit Log Entry' : 'Append Workshop Log'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 bg-slate-950 border border-sky-950 rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            
            <form onSubmit={handleSavePost} className="p-6 space-y-4 text-slate-300 font-mono-tech text-xs">
              <div>
                <label className="block text-slate-400 mb-1.5 uppercase">Log Title</label>
                <input 
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Getting the fingerprint sensor working"
                  className="w-full px-4 py-2.5 rounded-lg border border-sky-950 bg-slate-950 text-white focus:outline-none focus:border-sky-400 font-sans"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-slate-400 uppercase">Category</label>
                    <button
                      type="button"
                      onClick={() => setShowAddCategoryInput(!showAddCategoryInput)}
                      className="text-[10px] text-sky-400 hover:text-sky-300 font-bold"
                    >
                      {showAddCategoryInput ? 'Cancel' : '+ Add Custom'}
                    </button>
                  </div>

                  {showAddCategoryInput ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newCategoryInput}
                        onChange={(e) => setNewCategoryInput(e.target.value)}
                        placeholder="New category name"
                        className="flex-1 px-3 py-1.5 rounded-lg border border-sky-950 bg-slate-950 text-white focus:outline-none focus:border-sky-400 font-sans"
                      />
                      <button
                        type="button"
                        onClick={handleAddCategory}
                        className="px-3 py-1.5 bg-sky-500 text-slate-950 rounded-lg text-[10px] font-bold uppercase"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <select 
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-lg border border-sky-950 bg-slate-950 text-white focus:outline-none focus:border-sky-400"
                    >
                      {categories.map((cat, idx) => (
                        <option key={idx} value={cat}>{cat}</option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block text-slate-400 mb-1.5 uppercase">Status</label>
                  <label className="flex items-center gap-2 rounded-lg border border-sky-950 bg-slate-950 px-4 py-2.5 text-white">
                    <input type="checkbox" checked={isDraft} onChange={(e) => setIsDraft(e.target.checked)} />
                    Draft (hidden from visitors)
                  </label>
                  <p className="mt-1 text-[10px] text-slate-500">{wordCount(content)} words · {readTimeLabel(content)} (auto)</p>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5 uppercase">Short Abstract</label>
                <input 
                  type="text" 
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Brief summary of the log..."
                  className="w-full px-4 py-2.5 rounded-lg border border-sky-950 bg-slate-950 text-white focus:outline-none focus:border-sky-400 font-sans"
                  required
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-slate-400 uppercase">Log Content (Markdown support)</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[10px] text-sky-400 hover:text-sky-300 font-bold border border-sky-500/20 bg-slate-950 px-2.5 py-1 rounded"
                    >
                      📎 Upload Image / Video
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileInsert} 
                      className="hidden" 
                      accept="image/*,video/*"
                    />
                  </div>
                </div>
                <textarea 
                  ref={textareaRef}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Input detailed log entries... Support Markdown: ## Headers, **bold**, *italics*, ![Alt](image_url), and ![video](video_url)"
                  rows={8}
                  className="w-full px-4 py-2.5 rounded-lg border border-sky-950 bg-slate-950 text-white focus:outline-none focus:border-sky-400 font-sans"
                  required
                ></textarea>
                <details className="mt-3 rounded-lg border border-sky-950 bg-slate-950/60">
                  <summary className="cursor-pointer px-3 py-2 text-[11px] uppercase text-sky-400">Live preview</summary>
                  <div className="max-h-72 overflow-y-auto border-t border-sky-950 p-4 font-sans text-sm">
                    <Markdown source={content || '*Nothing to preview yet.*'} />
                  </div>
                </details>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-sky-950/60">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 border border-sky-950 text-slate-400 rounded-lg hover:bg-slate-805 transition-colors uppercase text-[10px] font-bold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2.5 bg-sky-500 text-slate-950 rounded-lg hover:bg-sky-400 transition-all uppercase text-[10px] font-bold"
                >
                  {editingPostId ? 'Apply Changes' : 'Append Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reader */}
      {selectedPost && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm" onClick={closePost}>
          <div
            ref={readerRef}
            role="dialog"
            aria-modal="true"
            aria-label={selectedPost.title}
            onClick={(e) => e.stopPropagation()}
            onScroll={(e) => {
              const el = e.currentTarget;
              const max = el.scrollHeight - el.clientHeight;
              setProgress(max > 0 ? el.scrollTop / max : 0);
            }}
            className="absolute inset-x-0 bottom-0 top-0 mx-auto max-w-3xl overflow-y-auto border-x border-sky-950/70 bg-[#17181b] shadow-2xl md:top-4 md:bottom-4 md:rounded-2xl md:border"
          >
            <div className="sticky top-0 z-10 bg-[#17181b]/95 backdrop-blur">
              <div className="h-0.5 bg-sky-950">
                <div className="h-full bg-sky-400 transition-[width] duration-100" style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
              <div className="flex items-center justify-between px-5 py-3">
                <span className="rounded border border-sky-900/50 bg-sky-950/40 px-2.5 py-1 font-mono-tech text-[10px] uppercase text-sky-400">
                  {selectedPost.category}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => copyPostLink(selectedPost)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-950 px-2.5 py-1.5 font-mono-tech text-[10px] uppercase text-slate-300 hover:text-white"
                  >
                    {copiedLink ? <Check size={12} /> : <Link2 size={12} />} {copiedLink ? 'Copied' : 'Copy link'}
                  </button>
                  <button onClick={closePost} aria-label="Close entry" className="rounded-lg border border-sky-950 bg-slate-950 p-1.5 text-slate-400 hover:text-white">
                    <X size={14} />
                  </button>
                </div>
              </div>
            </div>

            <article className="px-5 pb-8 pt-4 md:px-10">
              <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tech text-[11px] text-slate-500">
                <span className="inline-flex items-center"><Calendar size={12} className="mr-1.5" />{selectedPost.date}</span>
                <span className="inline-flex items-center"><Clock size={12} className="mr-1.5" />{readTimeLabel(selectedPost.content)}</span>
                {selectedPost.draft && <span className="text-amber-300">DRAFT (only you can see this)</span>}
              </div>
              <h1 className="mb-2 text-2xl font-bold leading-tight text-white md:text-4xl">{selectedPost.title}</h1>
              <p className="mb-6 border-b border-sky-950/50 pb-6 text-base italic text-slate-400">{selectedPost.excerpt}</p>
              <div className="text-[15px] md:text-base">
                <Markdown source={selectedPost.content} />
              </div>
              <div className="mt-8">
                <SocialShareBar
                  title={selectedPost.title}
                  text={selectedPost.excerpt}
                  url={`${window.location.origin}/journal?post=${selectedPost.id}`}
                />
              </div>

              <nav className="mt-10 grid gap-3 border-t border-sky-950/60 pt-6 font-mono-tech text-xs sm:grid-cols-2" aria-label="More entries">
                {newer ? (
                  <button onClick={() => { openPost(newer); readerRef.current?.scrollTo({ top: 0 }); }} className="rounded-lg border border-sky-950 p-3 text-left hover:border-sky-500/50">
                    <span className="mb-1 flex items-center text-[10px] uppercase text-slate-500"><ArrowLeft size={11} className="mr-1" />Newer</span>
                    <span className="text-slate-200">{newer.title}</span>
                  </button>
                ) : <span />}
                {older ? (
                  <button onClick={() => { openPost(older); readerRef.current?.scrollTo({ top: 0 }); }} className="rounded-lg border border-sky-950 p-3 text-left hover:border-sky-500/50 sm:text-right">
                    <span className="mb-1 flex items-center text-[10px] uppercase text-slate-500 sm:justify-end">Older<ArrowRight size={11} className="ml-1" /></span>
                    <span className="text-slate-200">{older.title}</span>
                  </button>
                ) : <span />}
              </nav>
            </article>
          </div>
        </div>
      )}
    </section>
  );
};

export default Blog;