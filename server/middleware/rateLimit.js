const buckets = new Map();

export function rateLimit({ windowMs = 15 * 60 * 1000, max = 20 } = {}) {
  return (req, res, next) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();

    let bucket = buckets.get(key);
    if (!bucket || now - bucket.start >= windowMs) {
      bucket = { start: now, count: 0 };
      buckets.set(key, bucket);
    }
    bucket.count += 1;

    if (bucket.count > max) {
      return res.status(429).json({ errors: { rateLimit: 'Too many attempts. Please try again later.' } });
    }

    if (buckets.size > 5000) {
      for (const [bucketKey, entry] of buckets) {
        if (now - entry.start >= windowMs) buckets.delete(bucketKey);
      }
    }

    next();
  };
}
