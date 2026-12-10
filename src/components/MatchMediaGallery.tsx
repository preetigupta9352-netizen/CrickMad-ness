import { useRef, useState } from 'react';
import {
  Camera,
  Film,
  ImagePlus,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { MatchMedia, PlayerProfile } from '../types';
import {
  compressImageFile,
  getYouTubeEmbedUrl,
  isSafeDisplayImage,
  isSafeDisplayVideo,
  readVideoClipFile,
} from '../utils/media';

interface MatchMediaGalleryProps {
  matchId: string;
  hostUid: string;
  isSignedIn: boolean;
  isStaff: boolean;
  isSuspended: boolean;
  profile: PlayerProfile | null;
  mediaList: MatchMedia[];
  onUploadMedia: (data: {
    matchId: string;
    mediaType: 'image' | 'video';
    mediaUrl: string;
    caption: string;
  }) => Promise<boolean>;
  onDeleteMedia: (matchId: string, mediaId: string) => Promise<void>;
  onRequireProfile: () => void;
}

export default function MatchMediaGallery({
  matchId,
  hostUid,
  isSignedIn,
  isStaff,
  isSuspended,
  profile,
  mediaList,
  onUploadMedia,
  onDeleteMedia,
  onRequireProfile,
}: MatchMediaGalleryProps) {
  const [showUploader, setShowUploader] = useState(false);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [mediaUrl, setMediaUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'image' | 'video'>('all');
  const [lightboxItem, setLightboxItem] = useState<MatchMedia | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const photosCount = mediaList.filter((m) => m.mediaType === 'image').length;
  const videosCount = mediaList.filter((m) => m.mediaType === 'video').length;

  const filtered = mediaList.filter((m) =>
    filter === 'all' ? true : m.mediaType === filter
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      if (mediaType === 'image') {
        if (!file.type.startsWith('image/')) {
          setError('Please pick a JPEG, PNG, or WebP photo.');
          return;
        }
        const compressed = await compressImageFile(file, {
          maxSide: 1280,
          maxChars: 520000,
        });
        setMediaUrl(compressed);
      } else {
        const clip = await readVideoClipFile(file);
        setMediaUrl(clip);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read media file.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn || !profile) {
      onRequireProfile();
      return;
    }
    if (isSuspended || uploading) return;
    const clean = mediaUrl.trim();
    if (!clean) {
      setError(
        mediaType === 'image'
          ? 'Upload a photo or paste an https:// image link.'
          : 'Upload a short clip or paste an https:// video / YouTube link.'
      );
      return;
    }
    if (mediaType === 'image' && !isSafeDisplayImage(clean)) {
      setError('Image must be a valid upload or start with https://');
      return;
    }
    if (mediaType === 'video' && !isSafeDisplayVideo(clean)) {
      setError('Video must be an MP4/WebM upload or start with https://');
      return;
    }

    setError('');
    setUploading(true);
    try {
      const ok = await onUploadMedia({
        matchId,
        mediaType,
        mediaUrl: clean,
        caption: caption.trim().slice(0, 180),
      });
      if (ok) {
        setMediaUrl('');
        setCaption('');
        setShowUploader(false);
        if (fileRef.current) fileRef.current.value = '';
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#14101C] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF5E9C]">
            <Camera className="h-4 w-4" />
            Match Photos &amp; Video Clips
          </p>
          <h2 className="mt-0.5 text-base font-bold text-white">
            Match Media Gallery ({mediaList.length})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#0B0810] p-1 text-[11px]">
            {(
              [
                { id: 'all', label: `All (${mediaList.length})` },
                { id: 'image', label: `Photos (${photosCount})` },
                { id: 'video', label: `Videos (${videosCount})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                  filter === t.id
                    ? 'bg-[#261D33] text-white'
                    : 'text-[#A69BB3] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={isSuspended}
            onClick={() => {
              if (!isSignedIn || !profile) {
                onRequireProfile();
                return;
              }
              setShowUploader((prev) => !prev);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {showUploader ? 'Close' : 'Upload Photo / Video'}
          </button>
        </div>
      </div>

      {showUploader && (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-[#FF2E7E]/30 bg-[#0B0810] p-4 space-y-4"
        >
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMediaType('image');
                setMediaUrl('');
                setError('');
              }}
              className={`flex h-10 items-center justify-center gap-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                mediaType === 'image'
                  ? 'border-[#FF2E7E] bg-[#FF2E7E]/15 text-white'
                  : 'border-white/10 bg-[#14101C] text-[#A69BB3] hover:text-white'
              }`}
            >
              <ImagePlus className="h-4 w-4 text-[#FF5E9C]" />
              Match Photo
            </button>
            <button
              type="button"
              onClick={() => {
                setMediaType('video');
                setMediaUrl('');
                setError('');
              }}
              className={`flex h-10 items-center justify-center gap-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                mediaType === 'video'
                  ? 'border-[#FFB156] bg-[#FFB156]/15 text-white'
                  : 'border-white/10 bg-[#14101C] text-[#A69BB3] hover:text-white'
              }`}
            >
              <Film className="h-4 w-4 text-[#FFB156]" />
              Match Video / Clip
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <input
                ref={fileRef}
                type="file"
                accept={
                  mediaType === 'image'
                    ? 'image/jpeg,image/png,image/webp'
                    : 'video/mp4,video/webm,video/quicktime'
                }
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-white/25 bg-[#14101C] px-3 text-xs font-semibold text-white hover:border-[#FF2E7E] cursor-pointer"
              >
                <Upload className="h-4 w-4 text-[#FFB156]" />
                {mediaType === 'image'
                  ? 'Pick Photo from Device'
                  : 'Upload Short Video (≤ 500 KB)'}
              </button>
            </div>

            <input
              type="url"
              value={mediaUrl.startsWith('data:') ? '' : mediaUrl}
              onChange={(e) => {
                setMediaUrl(e.target.value);
                setError('');
              }}
              placeholder={
                mediaType === 'image'
                  ? 'Or paste https:// image URL...'
                  : 'Or paste YouTube / Shorts / https:// .mp4 URL...'
              }
              className="h-11 w-full rounded-lg border border-white/10 bg-[#14101C] px-3.5 text-xs text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
            />
          </div>

          {mediaUrl && (
            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#14101C]">
              {mediaType === 'image' && isSafeDisplayImage(mediaUrl) && (
                <img
                  src={mediaUrl}
                  alt="Match upload preview"
                  referrerPolicy="no-referrer"
                  className="max-h-64 w-full object-cover"
                />
              )}
              {mediaType === 'video' && isSafeDisplayVideo(mediaUrl) && (
                getYouTubeEmbedUrl(mediaUrl) ? (
                  <iframe
                    src={getYouTubeEmbedUrl(mediaUrl)!}
                    title="YouTube preview"
                    className="h-60 w-full"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={mediaUrl}
                    controls
                    playsInline
                    className="max-h-64 w-full bg-black"
                  />
                )
              )}
              <button
                type="button"
                onClick={() => {
                  setMediaUrl('');
                  if (fileRef.current) fileRef.current.value = '';
                }}
                aria-label="Clear selected media"
                className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-black/75 text-white hover:bg-black cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              maxLength={180}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add caption (e.g. Winning six over mid-wicket, Night turf toss)"
              className="h-10 flex-1 rounded-lg border border-white/10 bg-[#14101C] px-3.5 text-xs text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
            />
            <button
              type="submit"
              disabled={uploading || !mediaUrl.trim()}
              className="h-10 rounded-lg px-5 text-xs font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              {uploading ? 'Uploading...' : 'Post to Match'}
            </button>
          </div>

          {error && <p className="text-xs text-rose-300">{error}</p>}
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-[#0B0810]/60 py-8 text-center">
          <p className="text-xs text-[#A69BB3]">
            {mediaList.length === 0
              ? 'No match photos or videos yet — upload highlights, toss moments, or sixes!'
              : 'No items match this filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const yt =
              item.mediaType === 'video' ? getYouTubeEmbedUrl(item.mediaUrl) : null;
            const canDelete =
              isStaff ||
              (profile?.uid &&
                (item.uploaderUid === profile.uid || hostUid === profile.uid));
            return (
              <div
                key={item.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B0810]"
              >
                <div className="relative aspect-video bg-black overflow-hidden">
                  {item.mediaType === 'image' && isSafeDisplayImage(item.mediaUrl) ? (
                    <button
                      type="button"
                      onClick={() => setLightboxItem(item)}
                      className="h-full w-full cursor-pointer"
                    >
                      <img
                        src={item.mediaUrl}
                        alt={item.caption || 'Match photo'}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>
                  ) : yt ? (
                    <iframe
                      src={yt}
                      title={item.caption || 'Match video'}
                      className="h-full w-full"
                      allowFullScreen
                    />
                  ) : isSafeDisplayVideo(item.mediaUrl) ? (
                    <video
                      src={item.mediaUrl}
                      controls
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-[#A69BB3]">
                      Media unavailable
                    </div>
                  )}

                  <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white">
                    {item.mediaType === 'video' ? (
                      <>
                        <Play className="h-3 w-3 text-[#FFB156]" />
                        Video
                      </>
                    ) : (
                      <>
                        <Camera className="h-3 w-3 text-[#FF5E9C]" />
                        Photo
                      </>
                    )}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2 p-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-white line-clamp-2">
                      {item.caption || (item.mediaType === 'video' ? 'Match highlight clip' : 'Match moment')}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#A69BB3] truncate">
                      {item.uploaderName} · {item.uploaderCricketId}
                    </p>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void onDeleteMedia(matchId, item.id)}
                      aria-label="Delete match media"
                      className="p-1 text-[#A69BB3] hover:text-rose-300 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {lightboxItem && lightboxItem.mediaType === 'image' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative max-w-4xl w-full rounded-2xl border border-white/15 bg-[#14101C] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Close photo"
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-lg bg-black/75 text-white hover:bg-black cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightboxItem.mediaUrl}
              alt={lightboxItem.caption || 'Match photo'}
              referrerPolicy="no-referrer"
              className="max-h-[80vh] w-full object-contain bg-black"
            />
            <div className="p-4 text-xs">
              <p className="font-semibold text-white">
                {lightboxItem.caption || 'Match photo'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#A69BB3]">
                Uploaded by {lightboxItem.uploaderName} ({lightboxItem.uploaderCricketId})
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
