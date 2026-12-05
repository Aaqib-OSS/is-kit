export type EcosystemProject = {
  id: string;
  name: string;
  description: string;
  author: string;
  authorUrl: string;
  url: string;
  sourceUrl: string;
  status?: string;
  notice?: string;
};

export const ECOSYSTEM_PROJECTS: readonly EcosystemProject[] = [
  {
    id: 'playground',
    name: 'is-kit Playground',
    description:
      'An interactive playground for composing type guards, exploring runtime validation, and experimenting with TypeScript.',
    author: '@skmoniri',
    authorUrl: 'https://github.com/skmoniri',
    url: 'https://skmoniri.github.io/is-kit-playground/',
    sourceUrl: 'https://github.com/skmoniri/is-kit-playground',
    status: 'Public alpha',
    notice:
      'Browser code execution is experimental. Do not execute untrusted or sensitive code.'
  }
];
