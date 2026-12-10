import { useEffect, useState } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { fetchText } from '../domain/data';

marked.setOptions({ gfm: true, breaks: false });

/** Markdown body fetched from the public content copy and sanitised before render. */
export default function Markdown({ path, className = 'md' }: { path: string; className?: string }) {
  const [state, setState] = useState<{ html: string; error: string | null }>({ html: '', error: null });

  useEffect(() => {
    let alive = true;
    setState({ html: '', error: null });
    fetchText(path)
      .then((source) => {
        if (!alive) return;
        const html = DOMPurify.sanitize(marked.parse(source, { async: false }) as string, {
          FORBID_TAGS: ['script', 'style', 'iframe', 'form'],
        });
        setState({ html, error: null });
      })
      .catch((error: Error) => {
        if (alive) setState({ html: '', error: error.message });
      });
    return () => {
      alive = false;
    };
  }, [path]);

  if (state.error) {
    return (
      <p className="hint" data-testid="markdown-error">
        본문을 불러오지 못했습니다 — {state.error}
      </p>
    );
  }
  if (!state.html) return <p className="hint">본문을 불러오는 중…</p>;
  return <div className={className} data-testid="markdown" dangerouslySetInnerHTML={{ __html: state.html }} />;
}
