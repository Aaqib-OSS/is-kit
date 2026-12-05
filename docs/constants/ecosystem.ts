export const ECOSYSTEM_PROJECTS = [
  {
    id: 'playground',
    name: 'is-kit Playground',
    author: '@skmoniri',
    authorUrl: 'https://github.com/skmoniri',
    url: 'https://skmoniri.github.io/is-kit-playground/',
    sourceUrl: 'https://github.com/skmoniri/is-kit-playground'
  }
] as const;

export type EcosystemProjectId = (typeof ECOSYSTEM_PROJECTS)[number]['id'];
