const MARKER = '/image/upload/';

/**
 * Injects Cloudinary delivery transformations (f_auto, q_auto) into an existing URL.
 * Non-Cloudinary URLs (local files, data URIs, empty values) are returned untouched.
 *
 * optimizeImage(url)                 -> f_auto,q_auto
 * optimizeImage(url, { width: 400 }) -> f_auto,q_auto,w_400,c_limit
 */
const optimizeImage = (url, { width, height, crop = 'limit' } = {}) => {
  if (typeof url !== 'string' || !url.includes('res.cloudinary.com')) return url;

  const idx = url.indexOf(MARKER);
  if (idx === -1) return url;

  const base = url.slice(0, idx + MARKER.length);
  const rest = url.slice(idx + MARKER.length);

  // Already optimized (e.g. new uploads or double call) -> leave as is
  const firstSegment = rest.split('/')[0];
  if (/(^|,)f_auto(,|$)/.test(firstSegment)) return url;

  const transforms = ['f_auto', 'q_auto'];
  if (width) transforms.push(`w_${width}`);
  if (height) transforms.push(`h_${height}`);
  if (width || height) transforms.push(`c_${crop}`);

  return `${base}${transforms.join(',')}/${rest}`;
};

export default optimizeImage;
