import EmptyState from './EmptyState';

/** Shown when the generated catalogue is missing or breaks schemas/catalog.schema.json. */
export default function ContractError({ error }: { error: Error }) {
  return (
    <div className="contract-error" data-testid="contract-error">
      <h1>데이터 계약 오류</h1>
      <p>
        생성된 카탈로그를 읽지 못했습니다. 화면에 수치를 추측해 채우지 않고 여기서 멈춥니다.
        <br />
        <code>npm run validate:content</code> → <code>node scripts/build-content-index.mjs</code> → <code>npm run build</code> 순서로
        다시 생성해 주세요.
      </p>
      <pre>{error.message}</pre>
      <p className="hint">자세한 원인: {String((error as Error & { detail?: string }).detail ?? '—')}</p>
      <EmptyState glyph="!" title="빌드 산출물을 확인해 주세요">
        공개 사이트라면 배포 워크플로가 실패했을 수 있습니다. 최근 실행의 로그를 확인해 주세요.
      </EmptyState>
    </div>
  );
}
