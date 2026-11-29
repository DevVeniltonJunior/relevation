// Builds one isolated production bundle per gender configuration for the
// end-to-end tests. Each uses the GitHub Pages repository subpath so asset
// URLs are exercised exactly as they will be when deployed.
import { spawnSync } from 'node:child_process';

const E2E_BASE_PATH = '/revelacao/';
const GENDERS = ['unknown', 'boy', 'girl'];

for (const gender of GENDERS) {
  const result = spawnSync(
    'npx',
    ['vite', 'build', '--outDir', `dist-e2e/${gender}`, '--emptyOutDir', '--logLevel', 'warn'],
    {
      stdio: 'inherit',
      env: { ...process.env, VITE_BABY_GENDER: gender, BASE_PATH: E2E_BASE_PATH },
    },
  );
  if (result.status !== 0) process.exit(result.status ?? 1);
  console.log(`Built dist-e2e/${gender}`);
}
