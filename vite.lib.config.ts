import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const entry = {
  core: fileURLToPath(new URL("./src/core.ts", import.meta.url)),
  react: fileURLToPath(new URL("./src/react.ts", import.meta.url)),
};

export default defineConfig({
  publicDir: false,
  build: {
    target: "es2020",
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true,
    minify: "esbuild",
    lib: {
      entry,
      formats: ["es"],
    },
    rollupOptions: {
      external: [
        "html-to-image",
        "react",
        "react-dom",
        "react/jsx-runtime",
        "three",
      ],
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "chunks/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]",
      },
    },
  },
});
