/**
 * Browser launch settings for this QA container.
 *
 * The container has no apt access, so Playwright's host validation would fail even though
 * the browsers run fine when the extracted shared libraries in /workspace/.libs are on
 * LD_LIBRARY_PATH. These paths are QA-environment details only, recorded in docs/QA_REPORT.md.
 */
import { existsSync } from 'node:fs';

process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS ??= '1';
const libs = ['/workspace/.libs', '/workspace/.libs/usr/lib/x86_64-linux-gnu'].filter((path) => existsSync(path));
if (libs.length) {
  process.env.LD_LIBRARY_PATH = [...libs, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
}

export const LAUNCH_ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'];
