import { mkdirSync, copyFileSync } from 'node:fs';

mkdirSync('dist', { recursive: true });
copyFileSync('manifest.yml', 'dist/manifest.yml');
console.log('Manifest staged for Forge deployment.');
