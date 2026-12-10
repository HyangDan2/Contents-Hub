import type { ReactNode } from 'react';

export default function EmptyState({
  glyph = '∅',
  title,
  children,
  testId = 'empty-state',
}: {
  glyph?: string;
  title: string;
  children?: ReactNode;
  testId?: string;
}) {
  return (
    <div className="empty" role="status" data-testid={testId}>
      <span className="glyph" aria-hidden="true">{glyph}</span>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}
