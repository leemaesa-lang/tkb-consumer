import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function stagingIdentityPlugin(): Plugin {
  return {
    name: 'consumer-staging-identity',
    apply: 'build',
    transformIndexHtml(html) {
      return html
        .replace(/<title>.*?<\/title>/, '<title>STG 소비자앱</title>')
        .replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*("\s*\/>)/, '$1STG 소비자앱$2');
    },
    async closeBundle() {
      const manifestPath = resolve(process.cwd(), 'dist/manifest.webmanifest');
      const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as {
        name?: string;
        short_name?: string;
      };
      manifest.name = 'STG 소비자앱';
      manifest.short_name = 'STG 소비자앱';
      await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const isInternal = mode === 'internal' || env.VITE_APP_VARIANT === 'internal';
  const isStaging = !isInternal && (mode === 'staging' || env.VITE_APP_VARIANT === 'staging');
  const appVariant = isInternal ? 'internal' : env.VITE_APP_VARIANT || (isStaging ? 'staging' : '');
  const apiBaseUrl = env.VITE_API_BASE_URL || (!isInternal && isStaging ? 'https://stage.tkb.ai.kr' : '');

  return {
    define: {
      'import.meta.env.VITE_APP_VARIANT': JSON.stringify(appVariant),
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBaseUrl),
    },
    plugins: [react(), ...(isStaging ? [stagingIdentityPlugin()] : [])],
    server: {
      port: 3000,
      host: '0.0.0.0',
    },
    preview: {
      port: 3000,
      host: '0.0.0.0',
    },
  };
});
