import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        cart: resolve(import.meta.dirname, 'cart.html'),
        checkout: resolve(import.meta.dirname, 'checkout.html'),
        contact: resolve(import.meta.dirname, 'contact.html'),
      },
    },
  },
});
