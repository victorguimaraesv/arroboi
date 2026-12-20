import { CommentIcon, EyeIcon, HeartIcon } from './Icons';
import { formatCompact } from '../lib/format';

export function EngagementBar({
  likes,
  comments,
  views,
  liked,
  onLike,
  onComments,
}: {
  likes: number;
  comments: number;
  views: number;
  liked: boolean;
  onLike: () => void;
  onComments: () => void;
}) {
  return (
    <div className="mt-2.5 flex items-center gap-4 px-3 text-[10.5px] text-muted">
      <button
        type="button"
        onClick={onLike}
        aria-pressed={liked}
        aria-label={liked ? 'Remover curtida' : 'Curtir lote'}
        className={`flex items-center gap-1.5 transition-colors ${liked ? 'text-ink' : ''}`}
      >
        <HeartIcon size={15} filled={liked} />
        <span className="tabular-nums">{formatCompact(likes)}</span>
      </button>
      <button
        type="button"
        onClick={onComments}
        aria-label="Ver comentários"
        className="flex items-center gap-1.5"
      >
        <CommentIcon size={15} />
        <span className="tabular-nums">{formatCompact(comments)}</span>
      </button>
      <span className="ml-auto flex items-center gap-1.5" aria-label="Visualizações">
        <EyeIcon size={15} />
        <span className="tabular-nums">{formatCompact(views)}</span>
      </span>
    </div>
  );
}
