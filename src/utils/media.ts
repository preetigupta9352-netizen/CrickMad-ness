export function isSafeDisplayImage(url: string): boolean {
  if (!url) return false;
  return (
    url.startsWith('https://') ||
    url.startsWith('data:image/jpeg;base64,') ||
    url.startsWith('data:image/png;base64,') ||
    url.startsWith('data:image/webp;base64,')
  );
}

export function isSafeDisplayVideo(url: string): boolean {
  if (!url) return false;
  return (
    url.startsWith('https://') ||
    url.startsWith('data:video/mp4;base64,') ||
    url.startsWith('data:video/webm;base64,') ||
    url.startsWith('data:video/quicktime;base64,')
  );
}

export function getYouTubeEmbedUrl(url: string): string | null {
  if (!url || !url.startsWith('https://')) return null;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0] || '';
    } else if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com'
    ) {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') || '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      }
    }
    if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) return null;
    return `https://www.youtube.com/embed/${videoId}`;
  } catch {
    return null;
  }
}

export async function compressImageFile(
  file: File,
  options?: { maxSide?: number; maxChars?: number; squareCrop?: boolean }
): Promise<string> {
  const maxSide = options?.maxSide ?? 1200;
  const maxChars = options?.maxChars ?? 520000;
  const squareCrop = Boolean(options?.squareCrop);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }

        if (squareCrop) {
          const size = Math.min(img.width, img.height);
          const sx = Math.floor((img.width - size) / 2);
          const sy = Math.floor((img.height - size) / 2);
          const out = Math.min(maxSide, size);
          canvas.width = out;
          canvas.height = out;
          ctx.drawImage(img, sx, sy, size, size, 0, 0, out, out);
        } else {
          let w = img.width;
          let h = img.height;
          if (w > maxSide || h > maxSide) {
            if (w >= h) {
              h = Math.round((h * maxSide) / w);
              w = maxSide;
            } else {
              w = Math.round((w * maxSide) / h);
              h = maxSide;
            }
          }
          canvas.width = w;
          canvas.height = h;
          ctx.drawImage(img, 0, 0, w, h);
        }

        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > maxChars && quality > 0.3) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > maxChars + 80000) {
          reject(new Error('Image is still too large — choose a smaller photo.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function readVideoClipFile(file: File): Promise<string> {
  const allowed = ['video/mp4', 'video/webm', 'video/quicktime'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please choose an MP4, WebM, or MOV video file (or paste an https:// video/YouTube URL).');
  }
  if (file.size > 510 * 1024) {
    throw new Error(
      `Direct video uploads are capped at 500 KB for instant sync (this file is ${Math.round(
        file.size / 1024
      )} KB). Trim the clip or paste an https:// YouTube/MP4 link!`
    );
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read video file'));
    reader.onload = () => {
      const result = String(reader.result || '');
      if (result.length > 720000) {
        reject(new Error('Encoded video clip exceeds 700 KB limit. Try a shorter clip or https:// URL.'));
        return;
      }
      resolve(result);
    };
    reader.readAsDataURL(file);
  });
}
