import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function privateCompanionPlugin(enabled: boolean): Plugin {
  return {
    name: 'private-companion-assets',
    configureServer(server) {
      if (!enabled) return;
      const privateRoot = path.resolve(process.cwd(), '.private/companions');

      server.middlewares.use('/@private/companions', (request, response, next) => {
        const requestedFile = decodeURIComponent(request.url ?? '').replace(/^\/+/, '');
        const resolved = path.resolve(privateRoot, requestedFile);
        if (!resolved.startsWith(privateRoot) || !fs.existsSync(resolved)) {
          next();
          return;
        }

        response.setHeader('Content-Type', 'model/gltf-binary');
        response.setHeader('Cache-Control', 'no-store');
        fs.createReadStream(resolved).pipe(response);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const privateCompanions = env.VITE_PRIVATE_COMPANIONS === '1';

  return {
    plugins: [react(), privateCompanionPlugin(privateCompanions)],
    define: {
      __PRIVATE_COMPANIONS__: JSON.stringify(privateCompanions),
    },
    server: {
      fs: {
        strict: true,
      },
    },
  };
});
