export const socials = { Instagram: 'https://www.instagram.com/hana.tsx/', TikTok: '' };

export interface VillageLink {
  title: string;
  description: string;
  url: string;
  building?: 'garden' | 'world' | 'resources' | 'github';
}

export const links: VillageLink[] = [
  { title: 'My world', description: '', url: '/world/', building: 'world' },
  { title: 'Resources', description: 'Things I share on Instagram', url: '/resources/', building: 'resources' },
  { title: 'Blog', description: 'Notes on what I build', url: '/garden/', building: 'garden' },
  { title: 'GitHub', description: 'All my code', url: 'https://github.com/zerosicx', building: 'github' },
];
