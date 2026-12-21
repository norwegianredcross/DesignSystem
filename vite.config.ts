import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import dts from 'vite-plugin-dts';

export default defineConfig({
  plugins: [
    react(),
    dts({
      tsconfigPath: './tsconfig.dts.json',
      outDir: 'dist',
      insertTypesEntry: true,
      rollupTypes: true,
      bundledPackages: [],
      copyDtsFiles: false,
      strictOutput: false,
      compilerOptions: {
        skipLibCheck: true,
        noEmit: true,
      },
    }),
  ],
  // npm ships everything in dist, so copying public would include Storybook images.
  publicDir: false,
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'ComponentLibrary',
      cssFileName: 'rk-designsystem',
      // Node treats .js files in this package as ES modules. A UMD file cannot provide a CommonJS entry.
      formats: ['es'],
    },
    rollupOptions: {
      // Keep subpaths external or preserveModules emits dependencies under dist/node_modules.
      external: (id: string) =>
        [
          'react',
          'react-dom',
          '@digdir/designsystemet',
          '@digdir/designsystemet-css',
          '@digdir/designsystemet-react',
          '@navikt/aksel-icons',
          'date-fns',
          'embla-carousel-react',
        ].some((pkg) => id === pkg || id.startsWith(`${pkg}/`)),
      output: {
        // Preserve module boundaries so consumer bundlers can drop unused components.
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
        // Next.js needs a client boundary on each module so Server Components can import it directly.
        banner: "'use client';",
      },
    },
  },
});