import { apiClient, publicGet } from '../client';

function normalizeBlog(b) {
  if (!b) return null;
  const coverUrl =
    (typeof b.coverImage === 'string' ? b.coverImage : b.coverImage?.url) || b.img || '';
  return {
    id: b._id || b.id || b.slug,
    _id: b._id || b.id || b.slug,
    slug: b.slug,
    title: b.title,
    summary: b.summary || b.excerpt || '',
    excerpt: b.summary || b.excerpt || '',
    content: b.content || '',
    body: b.body || [],
    sources: Array.isArray(b.sources) ? b.sources : [],
    coverImage: coverUrl,
    img: coverUrl,
    coverImageObj: b.coverImage,
    tag: Array.isArray(b.tags) && b.tags[0] ? b.tags[0] : (b.tag || b.category || 'Workshop News'),
    tags: b.tags || (b.tag ? [b.tag] : []),
    category: b.category || 'Workshop News',
    type: b.type || 'NEWS',
    author: b.author?.name || b.author || 'Aurex Heavy Duty Tech Team',
    authorObj: b.author,
    isPublished: b.isPublished !== false,
    viewsCount: b.viewsCount || 0,
    readTimeMinutes: b.readTimeMinutes || 4,
    readTime: b.readTimeMinutes ? `${b.readTimeMinutes} min read` : '4 min read',
    publishedAt: b.publishedAt || b.createdAt || new Date().toISOString(),
    createdAt: b.createdAt || new Date().toISOString(),
    updatedAt: b.updatedAt || b.publishedAt || b.createdAt || new Date().toISOString(),
    date: b.publishedAt
      ? new Date(b.publishedAt).toLocaleDateString('en-AU', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'Recent',
    seo: {
      metaTitle: b.seo?.metaTitle || '',
      metaDescription: b.seo?.metaDescription || '',
      keywords: b.seo?.keywords || '',
    },
  };
}

export async function getBlogsApi(params = {}) {
  const response = await publicGet('/blogs', { params });
  const rawBlogs = response?.data?.blogs || response?.blogs || [];
  const pagination = response?.data?.pagination || response?.pagination || {};

  return {
    blogs: rawBlogs.map(normalizeBlog),
    pagination,
  };
}

export async function getBlogBySlugApi(slug) {
  if (!slug) throw new Error('Blog slug is required');
  const response = await publicGet(`/blogs/${slug}`);
  const b = response?.data?.blog || response?.blog;
  const rawRelated = response?.data?.related || response?.related || [];

  if (!b) return null;

  return {
    blog: normalizeBlog(b),
    related: rawRelated.map(normalizeBlog),
  };
}

export async function getAdminBlogsApi() {
  const response = await apiClient.get('/admin/blogs');
  const rawBlogs = response?.data?.blogs || response?.blogs || [];
  return {
    blogs: rawBlogs.map(normalizeBlog),
    count: rawBlogs.length,
  };
}

export async function getAdminBlogByIdApi(id) {
  if (!id) throw new Error('Blog ID or slug is required');
  const response = await apiClient.get(`/admin/blogs/${encodeURIComponent(id)}`);
  const b = response?.data?.blog || response?.blog;
  return normalizeBlog(b);
}

export async function createAdminBlogApi(payload) {
  const response = await apiClient.post('/admin/blogs', payload);
  return response?.data?.blog || response?.blog || response;
}

export async function updateAdminBlogApi(id, payload) {
  const response = await apiClient.put(`/admin/blogs/${encodeURIComponent(id)}`, payload);
  return response?.data?.blog || response?.blog || response;
}

export async function deleteAdminBlogApi(id) {
  const response = await apiClient.delete(`/admin/blogs/${encodeURIComponent(id)}`);
  return response?.data || response;
}

export default {
  getBlogsApi,
  getBlogBySlugApi,
  getAdminBlogsApi,
  getAdminBlogByIdApi,
  createAdminBlogApi,
  updateAdminBlogApi,
  deleteAdminBlogApi,
};
