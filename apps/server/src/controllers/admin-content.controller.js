import { PortfolioContent } from '../models/index.js';
import { env } from '../config/env.js';

function publicApiOrigin(req) {
  const requestOrigin = `${req.protocol}://${req.get('host')}`.replace(/\/+$/, '');
  const configuredOrigin = (env.PUBLIC_API_URL || '').replace(/\/api\/?$/i, '').replace(/\/+$/, '');
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?$/i.test(configuredOrigin);
  const origin = configuredOrigin && !(env.NODE_ENV === 'production' && isLocal) ? configuredOrigin : requestOrigin;
  return env.NODE_ENV === 'production' ? origin.replace(/^http:/i, 'https:') : origin;
}

function normalizeMediaUrl(url, origin) {
  if (!url || typeof url !== 'string') return url;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?/i.test(url)) {
    return url.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?/i, origin);
  }
  if (url.startsWith('/uploads/')) return `${origin}${url}`;
  if (origin.startsWith('https://') && /^http:/i.test(url)) return url.replace(/^http:/i, 'https:');
  return url;
}

function normalizeContent(content, req) {
  if (!content) return content;
  const origin = publicApiOrigin(req);
  return {
    ...content,
    profilePhotoUrl: normalizeMediaUrl(content.profilePhotoUrl, origin),
    resumeUrl: normalizeMediaUrl(content.resumeUrl, origin),
  };
}

export async function getContent(req, res) {
  const content = await PortfolioContent.findOne({ key: 'main' }).lean();
  res.json({ success: true, data: normalizeContent(content, req) });
}

export async function updateContent(req, res) {
  const content = await PortfolioContent.findOneAndUpdate(
    { key: 'main' },
    { $set: req.body, $setOnInsert: { key: 'main' } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean();

  res.json({ success: true, data: normalizeContent(content, req) });
}
