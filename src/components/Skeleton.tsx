// Squelettes de chargement (effet shimmer) affichés pendant les requêtes.

export function Skeleton({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`skeleton ${className}`} style={style} aria-hidden />;
}

export function RaceCardSkeleton() {
  return (
    <div className="race-card skeleton-card">
      <Skeleton className="sk-round" />
      <div className="sk-lines">
        <Skeleton className="sk-line w60" />
        <Skeleton className="sk-line w40" />
      </div>
      <Skeleton className="sk-badge" />
    </div>
  );
}

export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="table-skeleton">
      {Array.from({ length: rows }).map((_, i) => (
        <div className="table-skeleton-row" key={i}>
          <Skeleton className="sk-cell w20" />
          <Skeleton className="sk-cell w70" />
          <Skeleton className="sk-cell w40" />
        </div>
      ))}
    </div>
  );
}

export function GridSkeleton({ cards = 8 }: { cards?: number }) {
  return (
    <div className="drivers-grid">
      {Array.from({ length: cards }).map((_, i) => (
        <div className="driver-card skeleton-card" key={i}>
          <Skeleton className="sk-avatar" />
          <Skeleton className="sk-line w60" />
          <Skeleton className="sk-line w40" />
        </div>
      ))}
    </div>
  );
}
