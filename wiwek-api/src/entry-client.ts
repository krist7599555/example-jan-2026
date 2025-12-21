import { hydrate } from 'svelte'; // for vite resolve correctly
const app = document.getElementById('app');
(window as any).hydrate = hydrate;
(window as any).app = app;

export { app, hydrate }