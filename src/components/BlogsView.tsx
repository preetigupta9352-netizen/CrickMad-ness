import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Film,
  Flame,
  Hash,
  Heart,
  ImagePlus,
  LayoutGrid,
  MapPin,
  MessageCircle,
  PenLine,
  Plus,
  Rows3,
  Search,
  Send,
  Share2,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BlogCategory,
  BlogComment,
  BlogLikeDoc,
  BlogPost,
  BlogSaveDoc,
  FollowDoc,
  Match,
  PlayerProfile,
  Team,
} from '../types';
import { getInitials, uid as makeId } from '../utils/id';
import {
  compressImageFile,
  getYouTubeEmbedUrl,
  isSafeDisplayImage,
  isSafeDisplayVideo,
  readVideoClipFile,
} from '../utils/media';
import { assertNoBlockedMarkup } from '../utils/security';

interface BlogsViewProps {
  isSignedIn: boolean;
  isGuest: boolean;
  isStaff: boolean;
  profile: PlayerProfile | null;
  blogs: BlogPost[];
  blogLikes: BlogLikeDoc[];
  blogSaves: BlogSaveDoc[];
  follows: FollowDoc[];
  teams: Team[];
  matches: Match[];
  onCreateBlog: (data: {
    title: string;
    body: string;
    category: BlogCategory;
    imageUrl: string;
    galleryUrls: string[];
    videoUrl: string;
    location: string;
    linkedMatchId: string;
    linkedMatchTitle: string;
    hashtags: string[];
    taggedTeamId: string;
    taggedTeamName: string;
  }) => Promise<void>;
  onDeleteBlog: (blogId: string) => Promise<void>;
  onToggleBlogLike: (blog: BlogPost) => Promise<void>;
  onToggleBlogSave: (blog: BlogPost) => Promise<void>;
  onToggleFollow: (target: {
    uid: string;
    name: string;
    cricketId: string;
  }) => Promise<void>;
  onOpenMatch?: (matchId: string) => void;
  onMessageUser?: (targetUid: string) => void;
  onRequireAuth: () => void;
}

type SortMode = 'latest' | 'trending' | 'following' | 'saved' | 'mine';
type FeedLayout = 'feed' | 'grid';

const CATEGORIES: BlogCategory[] = [
  'Match Day',
  'Turf Highlights',
  'Batting Tips',
  'Bowling Clips',
  'Gear & Bats',
  'Squad Story',
  'Umpire Call',
];

const QUICK_STARTERS: {
  label: string;
  category: BlogCategory;
  title: string;
  body: string;
  hashtags: string;
}[] = [
  {
    label: 'Match Recap',
    category: 'Match Day',
    title: 'Last-over thriller under the lights',
    body: 'Chasing down the target in the final over:\n\n• Turning point: \n• Star performer: \n• Next challenge: ',
    hashtags: '#LastOver #NightTurf #CrickMadness',
  },
  {
    label: 'Player Bio',
    category: 'Squad Story',
    title: 'Season goals & player update',
    body: 'My focus this season:\n\n• Favorite role & position: \n• Best recent knock / spell: \n• Open for matches in: ',
    hashtags: '#PlayerBio #TurfSeason',
  },
  {
    label: 'Best Spell',
    category: 'Bowling Clips',
    title: 'Key wickets & death-over plan',
    body: 'How we locked down the run rate:\n\n• Variations used: \n• Field setup: \n• Figures: ',
    hashtags: '#DeathBowling #Yorkers',
  },
  {
    label: 'Gear Review',
    category: 'Gear & Bats',
    title: 'My turf kit & bat pick',
    body: 'Quick review of my current setup:\n\n• Bat / weight: \n• Grip & balance: \n• Verdict: ',
    hashtags: '#CricketGear #TurfKit',
  },
];

function formatRelativeTime(ms: number): string {
  if (!ms) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  try {
    return new Date(ms).toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

function estimateReadTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 180));
  return `${mins} min read`;
}

function getBlogPhotos(blog: BlogPost): string[] {
  const list: string[] = [];
  if (Array.isArray(blog.galleryUrls) && blog.galleryUrls.length > 0) {
    for (const u of blog.galleryUrls) {
      if (isSafeDisplayImage(u) && !list.includes(u)) list.push(u);
    }
  }
  if (isSafeDisplayImage(blog.imageUrl) && !list.includes(blog.imageUrl)) {
    list.unshift(blog.imageUrl);
  }
  return list.slice(0, 4);
}

function MediaCarousel({
  photos,
  videoUrl,
  title,
  onDoubleTapLike,
  compactHeight,
}: {
  photos: string[];
  videoUrl?: string;
  title: string;
  onDoubleTapLike?: () => void;
  compactHeight?: boolean;
}) {
  const hasVideo = Boolean(videoUrl && isSafeDisplayVideo(videoUrl));
  const totalSlides = photos.length + (hasVideo ? 1 : 0);
  const [idx, setIdx] = useState(0);
  const [heartPop, setHeartPop] = useState(false);

  if (totalSlides === 0) return null;
  const safeIdx = Math.min(idx, totalSlides - 1);
  const showingVideo = hasVideo && safeIdx === totalSlides - 1;
  const yt = showingVideo && videoUrl ? getYouTubeEmbedUrl(videoUrl) : null;

  const triggerDoubleTap = () => {
    setHeartPop(true);
    window.setTimeout(() => setHeartPop(false), 680);
    onDoubleTapLike?.();
  };

  return (
    <div
      onDoubleClick={showingVideo ? undefined : triggerDoubleTap}
      className="relative overflow-hidden bg-[#0B0810] select-none"
    >
      {showingVideo && videoUrl ? (
        yt ? (
          <iframe
            src={yt}
            title={title}
            className={`w-full ${compactHeight ? 'h-64 sm:h-72' : 'h-80 sm:h-96'}`}
            allowFullScreen
          />
        ) : (
          <video
            src={videoUrl}
            controls
            playsInline
            preload="metadata"
            className={`w-full bg-black ${compactHeight ? 'max-h-72' : 'max-h-96'}`}
          />
        )
      ) : (
        <img
          src={photos[safeIdx]}
          alt={`${title} (${safeIdx + 1}/${photos.length})`}
          referrerPolicy="no-referrer"
          className={`w-full object-cover ${compactHeight ? 'h-64 sm:h-72' : 'max-h-[460px]'}`}
        />
      )}

      {heartPop && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
          <Heart className="h-20 w-20 fill-[#FF2E7E] text-white drop-shadow-[0_0_24px_rgba(255,46,126,0.9)] animate-ping" />
        </div>
      )}

      {totalSlides > 1 && (
        <>
          <span className="pointer-events-none absolute right-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
            {safeIdx + 1}/{totalSlides}
          </span>
          {safeIdx > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIdx((v) => Math.max(0, v - 1));
              }}
              aria-label="Previous slide"
              className="absolute left-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          {safeIdx < totalSlides - 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIdx((v) => Math.min(totalSlides - 1, v + 1));
              }}
              aria-label="Next slide"
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
          <div className="absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5">
            {Array.from({ length: totalSlides }).map((_, dotIdx) => (
              <button
                key={dotIdx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIdx(dotIdx);
                }}
                aria-label={`Slide ${dotIdx + 1}`}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  dotIdx === safeIdx
                    ? 'w-5 bg-[#FF4DC4]'
                    : 'w-1.5 bg-white/45 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function BlogsView({
  isSignedIn,
  isGuest,
  isStaff,
  profile,
  blogs,
  blogLikes,
  blogSaves,
  follows,
  teams,
  matches,
  onCreateBlog,
  onDeleteBlog,
  onToggleBlogLike,
  onToggleBlogSave,
  onToggleFollow,
  onOpenMatch,
  onMessageUser,
  onRequireAuth,
}: BlogsViewProps) {
  const [showComposer, setShowComposer] = useState(false);
  const [composerTab, setComposerTab] = useState<'write' | 'preview'>('write');
  const [categoryFilter, setCategoryFilter] = useState<'all' | BlogCategory>('all');
  const [sortMode, setSortMode] = useState<SortMode>('latest');
  const [feedLayout, setFeedLayout] = useState<FeedLayout>('feed');
  const [mediaOnly, setMediaOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedBlogId, setSelectedBlogId] = useState<string | null>(null);
  const [copiedBlogId, setCopiedBlogId] = useState<string | null>(null);
  const [draggingFile, setDraggingFile] = useState(false);

  // Composer form fields
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<BlogCategory>('Match Day');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [location, setLocation] = useState(profile?.city ?? '');
  const [linkedMatchId, setLinkedMatchId] = useState('');
  const [hashtagsInput, setHashtagsInput] = useState('');
  const [mediaError, setMediaError] = useState('');
  const [taggedTeamId, setTaggedTeamId] = useState('');
  const [posting, setPosting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const videoFileRef = useRef<HTMLInputElement | null>(null);

  // Live comments for active selected blog
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [replyToName, setReplyToName] = useState('');
  const [commentSending, setCommentSending] = useState(false);

  const currentUid = profile?.uid ?? '';
  const isSuspended = Boolean(profile?.suspended && !isStaff);

  useEffect(() => {
    if (!selectedBlogId) {
      setComments([]);
      setCommentText('');
      setReplyToName('');
      return;
    }
    const q = query(
      collection(db, 'blogs', selectedBlogId, 'comments'),
      limit(120)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: BlogComment[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BlogComment, 'id'>),
        }));
        list.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
        setComments(list);
      },
      () => {}
    );
    return unsub;
  }, [selectedBlogId]);

  useEffect(() => {
    if (!selectedBlogId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedBlogId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedBlogId]);

  const likesByBlog = useMemo(() => {
    const map = new Map<string, BlogLikeDoc[]>();
    for (const like of blogLikes) {
      const list = map.get(like.blogId);
      if (list) list.push(like);
      else map.set(like.blogId, [like]);
    }
    return map;
  }, [blogLikes]);

  const savedBlogIds = useMemo(() => {
    const set = new Set<string>();
    for (const s of blogSaves) {
      if (s.uid === currentUid) set.add(s.blogId);
    }
    return set;
  }, [blogSaves, currentUid]);

  const likesForBlog = (blogId: string): BlogLikeDoc[] =>
    likesByBlog.get(blogId) ?? [];

  const followingSet = useMemo(() => {
    const set = new Set<string>();
    for (const f of follows) {
      if (f.followerUid === currentUid) set.add(f.targetUid);
    }
    return set;
  }, [follows, currentUid]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const b of blogs) {
      counts[b.category] = (counts[b.category] || 0) + 1;
    }
    return counts;
  }, [blogs]);

  const topWriters = useMemo(() => {
    const map = new Map<
      string,
      {
        uid: string;
        name: string;
        cricketId: string;
        start: string;
        end: string;
        avatarUrl?: string;
        posts: number;
        likes: number;
      }
    >();
    for (const b of blogs) {
      const existing = map.get(b.authorUid);
      const count = likesForBlog(b.id).length;
      if (existing) {
        existing.posts += 1;
        existing.likes += count;
      } else {
        map.set(b.authorUid, {
          uid: b.authorUid,
          name: b.authorName,
          cricketId: b.authorCricketId,
          start: b.authorThemeStart,
          end: b.authorThemeEnd,
          avatarUrl: b.authorAvatarUrl,
          posts: 1,
          likes: count,
        });
      }
    }
    return [...map.values()]
      .sort((a, b) => b.likes - a.likes || b.posts - a.posts)
      .slice(0, 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blogs, likesByBlog]);

  const totalCommunityLikes = blogLikes.length;
  const myReceivedLikes = blogLikes.filter((l) => l.authorUid === currentUid).length;

  const filteredBlogs = useMemo(() => {
    const list = blogs.filter((b) => {
      if (categoryFilter !== 'all' && b.category !== categoryFilter) return false;
      const photos = getBlogPhotos(b);
      const hasMedia = photos.length > 0 || Boolean(b.videoUrl && isSafeDisplayVideo(b.videoUrl));
      if (mediaOnly && !hasMedia) return false;
      if (sortMode === 'following' && !followingSet.has(b.authorUid)) return false;
      if (sortMode === 'saved' && !savedBlogIds.has(b.id)) return false;
      if (sortMode === 'mine' && b.authorUid !== currentUid) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        b.title.toLowerCase().includes(q) ||
        b.body.toLowerCase().includes(q) ||
        b.authorName.toLowerCase().includes(q) ||
        b.authorCricketId.toLowerCase().includes(q) ||
        b.taggedTeamName.toLowerCase().includes(q) ||
        (b.location || '').toLowerCase().includes(q) ||
        (b.linkedMatchTitle || '').toLowerCase().includes(q) ||
        (b.hashtags || []).some((h) => h.toLowerCase().includes(q)) ||
        b.category.toLowerCase().includes(q)
      );
    });

    if (sortMode === 'trending') {
      return [...list].sort(
        (a, b) =>
          likesForBlog(b.id).length - likesForBlog(a.id).length ||
          (b.createdAtMs || 0) - (a.createdAtMs || 0)
      );
    }
    return [...list].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    blogs,
    categoryFilter,
    mediaOnly,
    sortMode,
    followingSet,
    savedBlogIds,
    currentUid,
    search,
    likesByBlog,
  ]);

  const showSpotlight =
    feedLayout === 'grid' &&
    categoryFilter === 'all' &&
    !mediaOnly &&
    !search.trim() &&
    (sortMode === 'latest' || sortMode === 'trending') &&
    filteredBlogs.length >= 2;

  const spotlightBlog = showSpotlight
    ? [...filteredBlogs].sort((a, b) => {
        const aHasImg = getBlogPhotos(a).length > 0 ? 1 : 0;
        const bHasImg = getBlogPhotos(b).length > 0 ? 1 : 0;
        const likeDiff = likesForBlog(b.id).length - likesForBlog(a.id).length;
        if (sortMode === 'trending' && likeDiff !== 0) return likeDiff;
        if (aHasImg !== bHasImg) return bHasImg - aHasImg;
        if (likeDiff !== 0) return likeDiff;
        return (b.createdAtMs || 0) - (a.createdAtMs || 0);
      })[0]
    : null;

  const gridBlogs = spotlightBlog
    ? filteredBlogs.filter((b) => b.id !== spotlightBlog.id)
    : filteredBlogs;

  const selectedBlog = blogs.find((b) => b.id === selectedBlogId) ?? null;

  const addPhotoFiles = async (files: FileList | File[]) => {
    setMediaError('');
    const list = Array.from(files);
    if (galleryUrls.length >= 4) {
      setMediaError('Maximum 4 photos per Crick Blog carousel.');
      return;
    }
    for (const file of list) {
      if (galleryUrls.length >= 4) break;
      if (!file.type.startsWith('image/')) {
        setMediaError('Only JPEG, PNG, or WebP photos are supported.');
        continue;
      }
      try {
        // Keep each carousel image compact so up to 4 images + video stay safely under 1 MB doc cap
        const compressed = await compressImageFile(file, {
          maxSide: 1080,
          maxChars: 155000,
        });
        setGalleryUrls((prev) =>
          prev.length < 4 && !prev.includes(compressed)
            ? [...prev, compressed]
            : prev
        );
      } catch (err) {
        setMediaError(err instanceof Error ? err.message : 'Failed to compress image.');
      }
    }
  };

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!clean) return;
    setMediaError('');
    if (!isSafeDisplayImage(clean)) {
      setMediaError('Photo link must start with https://');
      return;
    }
    if (galleryUrls.length >= 4) {
      setMediaError('Maximum 4 photos per Crick Blog.');
      return;
    }
    if (!galleryUrls.includes(clean)) {
      setGalleryUrls((prev) => [...prev, clean]);
    }
    setImageUrlInput('');
  };

  const handleVideoFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaError('');
    try {
      const clip = await readVideoClipFile(file);
      setVideoUrl(clip);
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Could not load video.');
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggingFile(false);
    if (e.dataTransfer.files?.length) {
      await addPhotoFiles(e.dataTransfer.files);
    }
  };

  const handleShareBlog = async (blog: BlogPost) => {
    const summary = `${blog.title} — by ${blog.authorName} (${blog.authorCricketId}) on CrickMad-ness\n${window.location.origin}/`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopiedBlogId(blog.id);
      window.setTimeout(() => {
        setCopiedBlogId((prev) => (prev === blog.id ? null : prev));
      }, 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const parsedHashtags = useMemo(() => {
    const raw = `${hashtagsInput} ${body}`;
    const matchesTag = raw.match(/#[a-zA-Z0-9_]{2,24}/g) || [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const t of matchesTag) {
      const norm = t.toLowerCase();
      if (!seen.has(norm)) {
        seen.add(norm);
        out.push(t.slice(0, 25));
      }
      if (out.length >= 8) break;
    }
    return out;
  }, [hashtagsInput, body]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn || !profile) {
      onRequireAuth();
      return;
    }
    if (isSuspended || posting) return;

    const cleanVideo = videoUrl.trim();
    if (cleanVideo && !isSafeDisplayVideo(cleanVideo)) {
      setMediaError('Video must be an MP4/WebM upload or an https:// URL.');
      return;
    }

    const tagged = teams.find((t) => t.id === taggedTeamId);
    const linkedMatch = matches.find((m) => m.id === linkedMatchId);
    const finalGallery = [...galleryUrls];
    if (imageUrlInput.trim() && isSafeDisplayImage(imageUrlInput.trim()) && finalGallery.length < 4) {
      finalGallery.push(imageUrlInput.trim());
    }

    setPosting(true);
    try {
      await onCreateBlog({
        title: title.trim().slice(0, 120),
        body: body.trim().slice(0, 1800),
        category,
        imageUrl: finalGallery[0] ?? '',
        galleryUrls: finalGallery,
        videoUrl: cleanVideo,
        location: location.trim().slice(0, 80),
        linkedMatchId: linkedMatch?.id ?? '',
        linkedMatchTitle: linkedMatch?.title ?? '',
        hashtags: parsedHashtags,
        taggedTeamId: tagged?.id ?? '',
        taggedTeamName: tagged?.name ?? '',
      });
      setTitle('');
      setBody('');
      setGalleryUrls([]);
      setImageUrlInput('');
      setVideoUrl('');
      setLocation(profile.city ?? '');
      setLinkedMatchId('');
      setHashtagsInput('');
      setMediaError('');
      setTaggedTeamId('');
      setComposerTab('write');
      setShowComposer(false);
    } finally {
      setPosting(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBlog) return;
    if (!isSignedIn || !profile) {
      onRequireAuth();
      return;
    }
    if (isSuspended || commentSending) return;
    const clean = commentText.trim().slice(0, 400);
    if (!clean) return;
    const blocked = assertNoBlockedMarkup([clean]);
    if (blocked) return;

    const commentId = makeId('cmt');
    setCommentSending(true);
    try {
      await setDoc(doc(db, 'blogs', selectedBlog.id, 'comments', commentId), {
        blogId: selectedBlog.id,
        uid: profile.uid,
        authorName: `${profile.firstName} ${profile.lastName}`,
        authorCricketId: profile.cricketId,
        authorStaffTag: profile.staffTag || '',
        authorThemeStart: profile.themeStart,
        authorThemeEnd: profile.themeEnd,
        text: clean,
        ...(replyToName ? { replyToName: replyToName.slice(0, 80) } : {}),
        createdAtMs: Date.now(),
        createdAt: serverTimestamp(),
      });
      setCommentText('');
      setReplyToName('');
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `blogs/${selectedBlog.id}/comments/${commentId}`
      );
    } finally {
      setCommentSending(false);
    }
  };

  const handleDeleteComment = async (blogId: string, commentId: string) => {
    try {
      await deleteDoc(doc(db, 'blogs', blogId, 'comments', commentId));
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `blogs/${blogId}/comments/${commentId}`
      );
    }
  };

  const renderAuthorAvatar = (
    name: string,
    start: string,
    end: string,
    avatarUrl?: string,
    sizeClass = 'h-10 w-10'
  ) =>
    avatarUrl && isSafeDisplayImage(avatarUrl) ? (
      <img
        src={avatarUrl}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full object-cover ring-2 ring-[#FF2E7E]/50`}
      />
    ) : (
      <div
        className={`flex ${sizeClass} shrink-0 items-center justify-center rounded-full font-display text-xs font-bold text-white ring-2 ring-white/15`}
        style={{
          backgroundImage: `linear-gradient(135deg, ${start}, ${end})`,
        }}
      >
        {getInitials(name)}
      </div>
    );

  const previewTaggedTeam = teams.find((t) => t.id === taggedTeamId);

  return (
    <div className="space-y-8 pb-20 md:pb-16">
      {/* Editorial Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FF4DC4]">
            CrickMad-ness Feed · Carousels, Reels, Comments &amp; Match Scorecards
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Crick Blogs
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#A69BB3]">
            Post multi-photo carousels, cricket highlight reels, tagged match scorecards, turf locations, and live discussions that go beyond standard social posts.
          </p>
        </div>
        <button
          type="button"
          disabled={isSuspended}
          onClick={() => {
            if (!isSignedIn || !profile) {
              onRequireAuth();
              return;
            }
            setShowComposer((prev) => !prev);
          }}
          className="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          {showComposer
            ? 'Close Editor'
            : isGuest || !isSignedIn
            ? 'Sign Up to Post'
            : 'Create Post / Reel'}
        </button>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-white/[0.08] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        <div className="px-4 py-4">
          <p className="text-xs text-[#A69BB3]">Published Posts</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-white">
            {blogs.length}
          </p>
        </div>
        <div className="px-4 py-4">
          <p className="text-xs text-[#A69BB3]">Community Likes</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#FF5E9C]">
            {totalCommunityLikes}
          </p>
        </div>
        <div className="px-4 py-4">
          <p className="text-xs text-[#A69BB3]">Saved Bookmarks</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-white">
            {isSignedIn ? savedBlogIds.size : '—'}
          </p>
        </div>
        <div className="px-4 py-4">
          <p className="text-xs text-[#A69BB3]">Likes On Your Posts</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#FFB156]">
            {isSignedIn ? myReceivedLikes : '—'}
          </p>
        </div>
      </div>

      {isGuest && !isSignedIn && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#FF4DC4]/30 bg-[#14101C] px-5 py-3.5 text-xs text-[#D8CFE2]">
          <span>
            Browsing as <strong className="text-white">Guest</strong>. Sign up with Google to publish multi-photo posts &amp; reels, comment, bookmark, and follow creators.
          </span>
          <button
            type="button"
            onClick={onRequireAuth}
            className="h-8 rounded-lg px-3.5 font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
          >
            Sign Up
          </button>
        </div>
      )}

      {/* Rich Post & Reel Composer */}
      {showComposer && profile && (
        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-white/15 bg-[#14101C] p-6 space-y-5 shadow-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div>
              <h2 className="text-xl font-bold text-white">Create Crick Blog / Reel</h2>
              <p className="text-xs text-[#A69BB3]">
                Up to 4 carousel photos + 1 video reel + match scorecard tag · Double-tap ready
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0B0810] p-1">
              <button
                type="button"
                onClick={() => setComposerTab('write')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  composerTab === 'write'
                    ? 'bg-[#261D33] text-white'
                    : 'text-[#A69BB3] hover:text-white'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                Compose
              </button>
              <button
                type="button"
                onClick={() => setComposerTab('preview')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  composerTab === 'preview'
                    ? 'bg-[#261D33] text-white'
                    : 'text-[#A69BB3] hover:text-white'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Live Preview
              </button>
            </div>
          </div>

          {composerTab === 'write' ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[#A69BB3]">Templates:</span>
                {QUICK_STARTERS.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setCategory(tpl.category);
                      if (!title.trim()) setTitle(tpl.title);
                      if (!body.trim()) setBody(tpl.body);
                      if (!hashtagsInput.trim()) setHashtagsInput(tpl.hashtags);
                    }}
                    className="rounded-md border border-white/10 bg-[#0B0810] px-2.5 py-1 text-[11px] font-medium text-[#D8CFE2] hover:border-[#FFB156] hover:text-white cursor-pointer"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium text-[#A69BB3]">
                    Headline ({title.length}/120)
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Write a sharp cricket headline..."
                    className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-sm text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#A69BB3]">Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as BlogCategory)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-sm text-white focus:border-[#FF2E7E] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <div className="flex items-center justify-between text-xs font-medium text-[#A69BB3]">
                  <span>Caption / Story (use #hashtags inside too)</span>
                  <span className="font-mono tabular-nums">
                    {body.length}/1800 · {estimateReadTime(body)}
                  </span>
                </div>
                <textarea
                  required
                  rows={4}
                  maxLength={1800}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Share your innings breakdown, match highlights, training routine, or team celebration..."
                  className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0810] p-3.5 text-sm leading-relaxed text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                />
              </label>

              {/* Multi-photo Carousel + Video Uploader */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDraggingFile(true);
                  }}
                  onDragLeave={() => setDraggingFile(false)}
                  onDrop={(e) => void handleDrop(e)}
                  className={`rounded-xl border border-dashed p-4 space-y-3 transition-colors ${
                    draggingFile
                      ? 'border-[#FF2E7E] bg-[#FF2E7E]/10'
                      : 'border-white/15 bg-[#0B0810]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      Photos Carousel ({galleryUrls.length}/4)
                    </span>
                    <input
                      ref={fileRef}
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        if (e.target.files) void addPhotoFiles(e.target.files);
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={galleryUrls.length >= 4}
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-semibold text-white hover:border-[#FFB156] disabled:opacity-40 cursor-pointer"
                    >
                      <ImagePlus className="h-3.5 w-3.5 text-[#FFB156]" />
                      Add Photos
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Or paste https:// photo URL..."
                      className="h-9 flex-1 rounded-lg border border-white/10 bg-[#14101C] px-3 text-xs text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="h-9 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-semibold text-white hover:border-[#FF2E7E] cursor-pointer"
                    >
                      Add
                    </button>
                  </div>

                  {galleryUrls.length > 0 && (
                    <div className="grid grid-cols-4 gap-2">
                      {galleryUrls.map((url, idx) => (
                        <div
                          key={`${url.slice(0, 24)}_${idx}`}
                          className="relative aspect-square overflow-hidden rounded-lg border border-white/15"
                        >
                          <img
                            src={url}
                            alt={`Slide ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Remove photo"
                            className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-white hover:bg-rose-600 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Video / Reel box */}
                <div className="rounded-xl border border-white/15 bg-[#0B0810] p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white inline-flex items-center gap-1.5">
                      <Film className="h-4 w-4 text-[#FF5E9C]" />
                      Video / Highlight Reel (Optional)
                    </span>
                    <input
                      ref={videoFileRef}
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      onChange={(e) => void handleVideoFilePick(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => videoFileRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-semibold text-white hover:border-[#FF5E9C] cursor-pointer"
                    >
                      Upload Clip (≤500KB)
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={videoUrl.startsWith('data:') ? 'Video clip ready' : videoUrl}
                      readOnly={videoUrl.startsWith('data:')}
                      onChange={(e) => {
                        setMediaError('');
                        setVideoUrl(e.target.value);
                      }}
                      placeholder="Or paste YouTube / Shorts / https:// .mp4 URL..."
                      className="h-9 flex-1 rounded-lg border border-white/10 bg-[#14101C] px-3 text-xs text-white placeholder:text-white/30 focus:border-[#FF2E7E] focus:outline-none"
                    />
                    {videoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setVideoUrl('');
                          if (videoFileRef.current) videoFileRef.current.value = '';
                        }}
                        aria-label="Clear video"
                        className="h-9 w-9 flex items-center justify-center rounded-lg border border-white/10 bg-[#14101C] text-[#A69BB3] hover:text-white cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {videoUrl && isSafeDisplayVideo(videoUrl) && (
                    <div className="overflow-hidden rounded-lg border border-white/10 bg-black">
                      {getYouTubeEmbedUrl(videoUrl) ? (
                        <iframe
                          src={getYouTubeEmbedUrl(videoUrl)!}
                          title="Video preview"
                          className="h-36 w-full"
                          allowFullScreen
                        />
                      ) : (
                        <video
                          src={videoUrl}
                          controls
                          playsInline
                          className="max-h-36 w-full"
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>

              {mediaError && <p className="text-xs text-rose-300">{mediaError}</p>}

              {/* Location, Hashtags, Team Tag, Match Scorecard Tag */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <label className="block">
                  <span className="text-[11px] font-medium text-[#A69BB3] inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-[#FFB156]" />
                    Ground / Location
                  </span>
                  <input
                    type="text"
                    maxLength={80}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Meerut Night Turf"
                    className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-xs text-white focus:border-[#FF2E7E] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium text-[#A69BB3] inline-flex items-center gap-1">
                    <Hash className="h-3 w-3 text-[#FF5E9C]" />
                    Hashtags
                  </span>
                  <input
                    type="text"
                    maxLength={120}
                    value={hashtagsInput}
                    onChange={(e) => setHashtagsInput(e.target.value)}
                    placeholder="#Yorker #NightTurf"
                    className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-xs text-white focus:border-[#FF2E7E] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium text-[#A69BB3]">
                    Tag Team (Optional)
                  </span>
                  <select
                    value={taggedTeamId}
                    onChange={(e) => setTaggedTeamId(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-xs text-white focus:border-[#FF2E7E] focus:outline-none"
                  >
                    <option value="">No team</option>
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.shortCode})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium text-[#A69BB3] inline-flex items-center gap-1">
                    <Trophy className="h-3 w-3 text-[#FFB156]" />
                    Tag Match Scorecard
                  </span>
                  <select
                    value={linkedMatchId}
                    onChange={(e) => setLinkedMatchId(e.target.value)}
                    className="mt-1 h-10 w-full rounded-lg border border-white/10 bg-[#0B0810] px-3 text-xs text-white focus:border-[#FF2E7E] focus:outline-none"
                  >
                    <option value="">No match linked</option>
                    {matches.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.innings1.runs}/{m.innings1.wickets})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          ) : (
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0B0810]">
              <MediaCarousel
                photos={galleryUrls}
                videoUrl={videoUrl}
                title={title || 'Preview'}
              />
              <div className="p-6 space-y-3">
                <p className="text-xs font-semibold text-[#FFB156]">
                  {category}
                  {location ? ` · ${location}` : ''}
                  {previewTaggedTeam ? ` · Team: ${previewTaggedTeam.name}` : ''} ·{' '}
                  {estimateReadTime(body)}
                </p>
                <h3 className="font-display text-2xl font-bold text-white">
                  {title.trim() || 'Your headline will appear here'}
                </h3>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#E7DFF0]">
                  {body.trim() || 'Start composing to preview your post.'}
                </p>
                {parsedHashtags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {parsedHashtags.map((tag) => (
                      <span key={tag} className="text-xs font-medium text-[#FF5E9C]">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="h-10 rounded-lg border border-white/10 px-4 text-sm font-medium text-[#A69BB3] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={posting || !title.trim() || !body.trim()}
              className="h-10 rounded-lg px-5 text-sm font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 cursor-pointer"
            >
              {posting ? 'Publishing...' : 'Publish Post'}
            </button>
          </div>
        </form>
      )}

      {/* Top Writers Bar */}
      {topWriters.length > 0 && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#14101C] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#FFB156]">
              <Award className="h-4 w-4" />
              Top Crick Blog Creators
            </p>
            <span className="text-[11px] text-[#A69BB3]">
              Ranked by community likes &amp; posts
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {topWriters.map((w) => {
              const following = followingSet.has(w.uid);
              return (
                <div
                  key={w.uid}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-white/[0.08] bg-[#0B0810] p-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {renderAuthorAvatar(w.name, w.start, w.end, w.avatarUrl, 'h-9 w-9')}
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">{w.name}</p>
                      <p className="text-[10px] font-mono text-[#A69BB3]">
                        {w.posts} post{w.posts === 1 ? '' : 's'} · {w.likes} likes
                      </p>
                    </div>
                  </div>
                  {w.uid !== currentUid && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!isSignedIn || !profile) {
                          onRequireAuth();
                          return;
                        }
                        void onToggleFollow({
                          uid: w.uid,
                          name: w.name,
                          cricketId: w.cricketId,
                        });
                      }}
                      className={`h-7 shrink-0 rounded-md border px-2 text-[10px] font-semibold cursor-pointer ${
                        following
                          ? 'border-[#FFB156]/50 bg-[#FFB156]/15 text-[#FFB156]'
                          : 'border-white/15 bg-[#1C1626] text-white hover:border-[#FF2E7E]'
                      }`}
                    >
                      {following ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Feed Tabs + View Mode + Search + Category Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.08] bg-[#14101C] p-1">
            {(
              [
                { id: 'latest', label: 'Latest', icon: Clock },
                { id: 'trending', label: 'Trending', icon: Flame },
                ...(isSignedIn
                  ? [
                      { id: 'following' as const, label: 'Following', icon: Users },
                      {
                        id: 'saved' as const,
                        label: `Saved (${savedBlogIds.size})`,
                        icon: Bookmark,
                      },
                      { id: 'mine' as const, label: 'My Posts', icon: BookOpen },
                    ]
                  : []),
              ] as { id: SortMode; label: string; icon: typeof Clock }[]
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSortMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    sortMode === tab.id
                      ? 'bg-[#261D33] text-white'
                      : 'text-[#A69BB3] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#14101C] p-1">
              <button
                type="button"
                onClick={() => setFeedLayout('feed')}
                title="Instagram-style full feed"
                className={`inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium cursor-pointer ${
                  feedLayout === 'feed'
                    ? 'bg-[#261D33] text-white'
                    : 'text-[#A69BB3] hover:text-white'
                }`}
              >
                <Rows3 className="h-3.5 w-3.5" />
                Feed
              </button>
              <button
                type="button"
                onClick={() => setFeedLayout('grid')}
                title="2-Column grid"
                className={`inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium cursor-pointer ${
                  feedLayout === 'grid'
                    ? 'bg-[#261D33] text-white'
                    : 'text-[#A69BB3] hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Grid
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMediaOnly((v) => !v)}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium cursor-pointer ${
                mediaOnly
                  ? 'border-[#FF2E7E]/60 bg-[#FF2E7E]/15 text-[#FF85C2]'
                  : 'border-white/10 bg-[#14101C] text-[#A69BB3] hover:text-white'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              Photos &amp; Videos
            </button>

            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A69BB3]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search posts, #tags, locations..."
                className="h-10 w-full rounded-lg border border-white/10 bg-[#14101C] pl-9 pr-3 text-sm text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
              categoryFilter === 'all'
                ? 'border-[#FF2E7E] bg-[#FF2E7E]/15 text-white'
                : 'border-white/10 bg-[#14101C] text-[#A69BB3] hover:text-white'
            }`}
          >
            All ({blogs.length})
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategoryFilter(c)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                categoryFilter === c
                  ? 'border-[#FFB156] bg-[#FFB156]/15 text-white'
                  : 'border-white/10 bg-[#14101C] text-[#A69BB3] hover:text-white'
              }`}
            >
              {c} ({categoryCounts[c] || 0})
            </button>
          ))}
        </div>
      </div>

      {/* Blog Feed / Grid */}
      {filteredBlogs.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#14101C] p-12 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[#FF5E9C]" />
          <p className="mt-3 text-base font-semibold text-white">
            {sortMode === 'saved'
              ? 'No saved posts yet'
              : sortMode === 'following'
              ? 'No posts from writers you follow yet'
              : 'No Crick Blogs match your filters'}
          </p>
          <p className="mt-1 text-sm text-[#A69BB3]">
            {sortMode === 'saved'
              ? 'Tap the bookmark icon on any post to save it here.'
              : 'Be the first to share a match story, carousel, or video reel!'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Spotlight Hero Card in Grid View */}
          {spotlightBlog && (
            <article className="overflow-hidden rounded-2xl border border-[#FF2E7E]/30 bg-[#14101C] grid grid-cols-1 lg:grid-cols-12">
              {(() => {
                const photos = getBlogPhotos(spotlightBlog);
                const hasMedia =
                  photos.length > 0 ||
                  Boolean(spotlightBlog.videoUrl && isSafeDisplayVideo(spotlightBlog.videoUrl));
                if (!hasMedia) return null;
                return (
                  <div className="lg:col-span-6 bg-[#0B0810]">
                    <MediaCarousel
                      photos={photos}
                      videoUrl={spotlightBlog.videoUrl}
                      title={spotlightBlog.title}
                      onDoubleTapLike={() => {
                        if (!isSignedIn || !profile) {
                          onRequireAuth();
                          return;
                        }
                        if (!likesForBlog(spotlightBlog.id).some((l) => l.uid === currentUid)) {
                          void onToggleBlogLike(spotlightBlog);
                        }
                      }}
                    />
                  </div>
                );
              })()}
              <div
                className={`p-6 sm:p-8 flex flex-col justify-between gap-4 ${
                  getBlogPhotos(spotlightBlog).length > 0 ||
                  Boolean(spotlightBlog.videoUrl && isSafeDisplayVideo(spotlightBlog.videoUrl))
                    ? 'lg:col-span-6'
                    : 'lg:col-span-12'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-[#FF2E7E]/25 px-2 py-0.5 font-semibold text-[#FF85C2]">
                      Featured Post
                    </span>
                    <span className="font-semibold text-[#FFB156]">
                      {spotlightBlog.category}
                    </span>
                    <span className="text-white/25">·</span>
                    <span className="text-[#A69BB3]">
                      {estimateReadTime(spotlightBlog.body)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedBlogId(spotlightBlog.id)}
                    className="text-left cursor-pointer group"
                  >
                    <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-white group-hover:text-[#FFB156] transition-colors">
                      {spotlightBlog.title}
                    </h2>
                    <p className="mt-2.5 line-clamp-4 text-sm leading-relaxed text-[#D8CFE2]">
                      {spotlightBlog.body}
                    </p>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                  <div className="flex items-center gap-2.5">
                    {renderAuthorAvatar(
                      spotlightBlog.authorName,
                      spotlightBlog.authorThemeStart,
                      spotlightBlog.authorThemeEnd,
                      spotlightBlog.authorAvatarUrl,
                      'h-9 w-9'
                    )}
                    <div>
                      <p className="text-xs font-bold text-white">
                        {spotlightBlog.authorName}
                      </p>
                      <p className="font-mono text-[10px] text-[#FFB156]">
                        {spotlightBlog.authorCricketId}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedBlogId(spotlightBlog.id)}
                      className="h-9 rounded-lg px-4 text-xs font-semibold text-white vice-gradient hover:brightness-110 cursor-pointer"
                    >
                      Open Post &amp; Comments
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Feed (1-Col IG-Beater) vs Grid (2-Col) */}
          <div
            className={
              feedLayout === 'feed'
                ? 'mx-auto max-w-2xl space-y-6'
                : 'grid grid-cols-1 lg:grid-cols-2 gap-6'
            }
          >
            {gridBlogs.map((blog) => {
              const likes = likesForBlog(blog.id);
              const likedByMe = likes.some((l) => l.uid === currentUid);
              const savedByMe = savedBlogIds.has(blog.id);
              const following = followingSet.has(blog.authorUid);
              const canDelete = isStaff || blog.authorUid === currentUid;
              const photos = getBlogPhotos(blog);
              const linkedMatch = blog.linkedMatchId
                ? matches.find((m) => m.id === blog.linkedMatchId)
                : undefined;

              return (
                <article
                  key={blog.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#14101C]"
                >
                  {/* IG-Style Header Row with Location + Role + Follow */}
                  <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-white/[0.06]">
                    <div className="flex items-center gap-3 min-w-0">
                      {renderAuthorAvatar(
                        blog.authorName,
                        blog.authorThemeStart,
                        blog.authorThemeEnd,
                        blog.authorAvatarUrl,
                        'h-10 w-10'
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-bold text-white">
                            {blog.authorName}
                          </p>
                          {blog.authorStaffTag && (
                            <span className="rounded bg-[#FF2E7E]/25 px-1.5 py-0.5 text-[10px] font-semibold text-[#FF85C2]">
                              {blog.authorStaffTag}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11px] text-[#A69BB3]">
                          {blog.location ? `${blog.location} · ` : ''}
                          {blog.authorCricketId}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {blog.authorUid !== currentUid && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!isSignedIn || !profile) {
                              onRequireAuth();
                              return;
                            }
                            void onToggleFollow({
                              uid: blog.authorUid,
                              name: blog.authorName,
                              cricketId: blog.authorCricketId,
                            });
                          }}
                          className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer ${
                            following
                              ? 'border-[#FFB156]/50 bg-[#FFB156]/15 text-[#FFB156]'
                              : 'border-white/15 bg-[#1C1626] text-white hover:border-[#FF2E7E]'
                          }`}
                        >
                          <UserPlus className="h-3 w-3" />
                          {following ? 'Following' : 'Follow'}
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => void onDeleteBlog(blog.id)}
                          aria-label="Delete blog"
                          className="text-xs text-[#A69BB3] hover:text-rose-300 cursor-pointer p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Multi-Photo Carousel + Video + Double-tap Heart */}
                  <MediaCarousel
                    photos={photos}
                    videoUrl={blog.videoUrl}
                    title={blog.title}
                    compactHeight={feedLayout === 'grid'}
                    onDoubleTapLike={() => {
                      if (!isSignedIn || !profile) {
                        onRequireAuth();
                        return;
                      }
                      if (!likedByMe) {
                        void onToggleBlogLike(blog);
                      }
                    }}
                  />

                  <div className="flex flex-1 flex-col p-5 space-y-3">
                    {/* Action Bar: Heart, Comment, Share, Bookmark */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!isSignedIn || !profile) {
                              onRequireAuth();
                              return;
                            }
                            void onToggleBlogLike(blog);
                          }}
                          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                            likedByMe
                              ? 'border-[#FF2E7E]/60 bg-[#FF2E7E]/20 text-[#FF85C2]'
                              : 'border-white/10 bg-[#0B0810] text-[#D8CFE2] hover:border-[#FF2E7E]/50'
                          }`}
                        >
                          <Heart
                            className={`h-3.5 w-3.5 ${likedByMe ? 'fill-current' : ''}`}
                          />
                          <span className="font-mono tabular-nums">{likes.length}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedBlogId(blog.id)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0810] px-2.5 text-xs font-medium text-[#D8CFE2] hover:border-[#FFB156] hover:text-white cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-[#FFB156]" />
                          Comments
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleShareBlog(blog)}
                          aria-label="Share blog"
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-[#0B0810] px-2.5 text-xs text-[#A69BB3] hover:text-white cursor-pointer"
                        >
                          {copiedBlogId === blog.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Share2 className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (!isSignedIn || !profile) {
                            onRequireAuth();
                            return;
                          }
                          void onToggleBlogSave(blog);
                        }}
                        aria-label={savedByMe ? 'Remove bookmark' : 'Save post'}
                        className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium cursor-pointer ${
                          savedByMe
                            ? 'border-[#FFB156]/60 bg-[#FFB156]/15 text-[#FFB156]'
                            : 'border-white/10 bg-[#0B0810] text-[#A69BB3] hover:text-white'
                        }`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${savedByMe ? 'fill-current' : ''}`}
                        />
                        {savedByMe ? 'Saved' : 'Save'}
                      </button>
                    </div>

                    {/* Linked Match Scorecard Card (cricket-native advantage over IG!) */}
                    {(linkedMatch || blog.linkedMatchTitle) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (linkedMatch && onOpenMatch) onOpenMatch(linkedMatch.id);
                          else setSelectedBlogId(blog.id);
                        }}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#FFB156]/30 bg-[#0B0810] px-3 py-2 text-left text-xs hover:border-[#FFB156] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#FFB156] truncate">
                          <Trophy className="h-3.5 w-3.5 shrink-0" />
                          {linkedMatch?.title || blog.linkedMatchTitle}
                        </span>
                        {linkedMatch && (
                          <span className="font-mono text-[11px] text-white shrink-0">
                            {linkedMatch.innings1.runs}/{linkedMatch.innings1.wickets} vs{' '}
                            {linkedMatch.innings2.runs}/{linkedMatch.innings2.wickets} →
                          </span>
                        )}
                      </button>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-medium text-[#FFB156]">{blog.category}</span>
                      {blog.taggedTeamName && (
                        <>
                          <span className="text-white/25">·</span>
                          <span className="inline-flex items-center gap-1 text-[#D8CFE2]">
                            <Users className="h-3 w-3" />
                            {blog.taggedTeamName}
                          </span>
                        </>
                      )}
                      <span className="text-white/25">·</span>
                      <span className="text-[#A69BB3]">
                        {estimateReadTime(blog.body)}
                      </span>
                      {blog.createdAtMs > 0 && (
                        <>
                          <span className="text-white/25">·</span>
                          <span className="text-[#A69BB3]">
                            {formatRelativeTime(blog.createdAtMs)}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedBlogId(blog.id)}
                      className="text-left cursor-pointer group"
                    >
                      <h3 className="font-display text-lg font-bold text-white group-hover:text-[#FFB156] transition-colors">
                        {blog.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-[#D8CFE2]">
                        {blog.body}
                      </p>
                    </button>

                    {blog.hashtags && blog.hashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {blog.hashtags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => setSearch(tag)}
                            className="text-[11px] font-medium text-[#FF5E9C] hover:underline cursor-pointer"
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Rich Reader & Live Comments Modal */}
      {selectedBlog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedBlogId(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#14101C] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <MediaCarousel
              photos={getBlogPhotos(selectedBlog)}
              videoUrl={selectedBlog.videoUrl}
              title={selectedBlog.title}
              onDoubleTapLike={() => {
                if (!isSignedIn || !profile) {
                  onRequireAuth();
                  return;
                }
                if (!likesForBlog(selectedBlog.id).some((l) => l.uid === currentUid)) {
                  void onToggleBlogLike(selectedBlog);
                }
              }}
            />

            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#FFB156]">
                    {selectedBlog.category}
                    {selectedBlog.location ? ` · ${selectedBlog.location}` : ''}
                    {selectedBlog.taggedTeamName
                      ? ` · Team: ${selectedBlog.taggedTeamName}`
                      : ''}{' '}
                    · {estimateReadTime(selectedBlog.body)}
                    {selectedBlog.createdAtMs
                      ? ` · ${formatRelativeTime(selectedBlog.createdAtMs)}`
                      : ''}
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold leading-tight text-white">
                    {selectedBlog.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBlogId(null)}
                  aria-label="Close blog"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#A69BB3] hover:bg-white/5 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0B0810] p-3.5 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  {renderAuthorAvatar(
                    selectedBlog.authorName,
                    selectedBlog.authorThemeStart,
                    selectedBlog.authorThemeEnd,
                    selectedBlog.authorAvatarUrl,
                    'h-10 w-10'
                  )}
                  <div className="min-w-0">
                    <p className="font-semibold text-white">
                      {selectedBlog.authorName}{' '}
                      <span className="font-normal text-[#A69BB3]">
                        ({selectedBlog.authorRole})
                      </span>
                      {selectedBlog.authorStaffTag && (
                        <span className="ml-2 rounded bg-[#FF2E7E]/25 px-1.5 py-0.5 text-[10px] text-[#FF85C2]">
                          {selectedBlog.authorStaffTag}
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[#FFB156] truncate">
                      {selectedBlog.authorCricketId}
                    </p>
                    {selectedBlog.authorBio && (
                      <p className="mt-1 text-[#D8CFE2]">{selectedBlog.authorBio}</p>
                    )}
                  </div>
                </div>

                {selectedBlog.authorUid !== currentUid && (
                  <div className="flex items-center gap-2 shrink-0">
                    {onMessageUser && isSignedIn && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBlogId(null);
                          onMessageUser(selectedBlog.authorUid);
                        }}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-[#1C1626] px-2.5 text-xs font-medium text-white hover:border-[#FFB156] cursor-pointer"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-[#FFB156]" />
                        Message
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (!isSignedIn || !profile) {
                          onRequireAuth();
                          return;
                        }
                        void onToggleFollow({
                          uid: selectedBlog.authorUid,
                          name: selectedBlog.authorName,
                          cricketId: selectedBlog.authorCricketId,
                        });
                      }}
                      className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border px-3 text-xs font-semibold cursor-pointer ${
                        followingSet.has(selectedBlog.authorUid)
                          ? 'border-[#FFB156]/50 bg-[#FFB156]/15 text-[#FFB156]'
                          : 'border-white/15 bg-[#1C1626] text-white hover:border-[#FF2E7E]'
                      }`}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      {followingSet.has(selectedBlog.authorUid) ? 'Following' : 'Follow'}
                    </button>
                  </div>
                )}
              </div>

              <div className="whitespace-pre-line text-[15px] leading-7 text-[#EAE3F2]">
                {selectedBlog.body}
              </div>

              {selectedBlog.hashtags && selectedBlog.hashtags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {selectedBlog.hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-[#0B0810] border border-white/10 px-2.5 py-1 text-xs font-medium text-[#FF5E9C]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Live Comments & Replies */}
              <div className="border-t border-white/[0.08] pt-4 space-y-4">
                <p className="text-sm font-bold text-white inline-flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-[#FFB156]" />
                  Comments &amp; Replies ({comments.length})
                </p>

                <form onSubmit={handleAddComment} className="space-y-2">
                  {replyToName && (
                    <div className="flex items-center justify-between rounded-lg bg-[#0B0810] px-3 py-1.5 text-[11px] text-[#FFB156]">
                      <span>Replying to @{replyToName}</span>
                      <button
                        type="button"
                        onClick={() => setReplyToName('')}
                        className="text-[#A69BB3] hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={400}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder={
                        isSignedIn
                          ? 'Write a comment or cricket breakdown...'
                          : 'Sign in to comment...'
                      }
                      disabled={isSuspended}
                      className="h-10 flex-1 rounded-lg border border-white/10 bg-[#0B0810] px-3.5 text-xs text-white placeholder:text-white/35 focus:border-[#FF2E7E] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={commentSending || !commentText.trim() || isSuspended}
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white vice-gradient hover:brightness-110 disabled:opacity-40 cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Post
                    </button>
                  </div>
                </form>

                {comments.length === 0 ? (
                  <p className="text-xs text-[#A69BB3]">
                    No comments yet — start the conversation!
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                    {comments.map((c) => {
                      const canRemove =
                        isStaff ||
                        c.uid === currentUid ||
                        selectedBlog.authorUid === currentUid;
                      return (
                        <div
                          key={c.id}
                          className="rounded-xl border border-white/[0.08] bg-[#0B0810] p-3 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                              <span className="font-bold text-white">
                                {c.authorName}
                              </span>
                              {c.authorStaffTag && (
                                <span className="rounded bg-[#FF2E7E]/25 px-1.5 py-0.5 text-[9px] font-semibold text-[#FF85C2]">
                                  {c.authorStaffTag}
                                </span>
                              )}
                              <span className="text-[10px] text-[#A69BB3]">
                                {formatRelativeTime(c.createdAtMs)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setReplyToName(c.authorName)}
                                className="text-[11px] font-medium text-[#FFB156] hover:underline cursor-pointer"
                              >
                                Reply
                              </button>
                              {canRemove && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleDeleteComment(selectedBlog.id, c.id)
                                  }
                                  aria-label="Delete comment"
                                  className="text-[#A69BB3] hover:text-rose-300 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-[#EAE3F2] leading-relaxed">
                            {c.replyToName && (
                              <span className="mr-1.5 font-semibold text-[#FF5E9C]">
                                @{c.replyToName}
                              </span>
                            )}
                            {c.text}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Detailed Likes Breakdown */}
              <div className="border-t border-white/[0.08] pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-bold text-white">
                    Liked By ({likesForBlog(selectedBlog.id).length})
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isSignedIn || !profile) {
                          onRequireAuth();
                          return;
                        }
                        void onToggleBlogSave(selectedBlog);
                      }}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium cursor-pointer ${
                        savedBlogIds.has(selectedBlog.id)
                          ? 'border-[#FFB156]/60 bg-[#FFB156]/15 text-[#FFB156]'
                          : 'border-white/15 bg-[#1C1626] text-white hover:border-[#FFB156]'
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          savedBlogIds.has(selectedBlog.id) ? 'fill-current' : ''
                        }`}
                      />
                      {savedBlogIds.has(selectedBlog.id) ? 'Saved' : 'Save'}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleShareBlog(selectedBlog)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#1C1626] px-3 text-xs font-medium text-white hover:border-[#FFB156] cursor-pointer"
                    >
                      {copiedBlogId === selectedBlog.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Share2 className="h-3.5 w-3.5" />
                      )}
                      {copiedBlogId === selectedBlog.id ? 'Copied!' : 'Share'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!isSignedIn || !profile) {
                          onRequireAuth();
                          return;
                        }
                        void onToggleBlogLike(selectedBlog);
                      }}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold cursor-pointer ${
                        likesForBlog(selectedBlog.id).some((l) => l.uid === currentUid)
                          ? 'border-[#FF2E7E]/60 bg-[#FF2E7E]/20 text-[#FF85C2]'
                          : 'border-white/15 bg-[#1C1626] text-white hover:border-[#FF2E7E]'
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          likesForBlog(selectedBlog.id).some((l) => l.uid === currentUid)
                            ? 'fill-current'
                            : ''
                        }`}
                      />
                      {likesForBlog(selectedBlog.id).some((l) => l.uid === currentUid)
                        ? 'Liked'
                        : 'Like Post'}
                    </button>
                  </div>
                </div>

                {likesForBlog(selectedBlog.id).length === 0 ? (
                  <p className="text-xs text-[#A69BB3]">
                    No likes yet — double-tap the photo or hit Like!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                    {likesForBlog(selectedBlog.id).map((like) => (
                      <div
                        key={like.id}
                        className="flex items-center gap-2.5 rounded-lg border border-white/[0.08] bg-[#0B0810] px-3 py-2 text-xs"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#261D33] font-display text-[10px] font-bold text-[#FF85C2]">
                          {getInitials(like.likerName)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">
                            {like.likerName}
                          </p>
                          <p className="font-mono text-[10px] text-[#A69BB3] truncate">
                            {like.likerCricketId}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
