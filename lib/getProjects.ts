import fs from 'fs';
import path from 'path';
import { Project } from '@/types/project';

export function getProjects(): Project[] {
  const dir = path.join(process.cwd(), 'public', 'projects');
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .filter((slug) => fs.statSync(path.join(dir, slug)).isDirectory())
    .map((slug) => {
      const configPath = path.join(dir, slug, 'config.json');
      if (!fs.existsSync(configPath)) return null;
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      return { slug, ...raw } as Project;
    })
    .filter(Boolean)
    .sort((a, b) => (a!.order ?? 99) - (b!.order ?? 99)) as Project[];
}

export function getFeaturedProjects(): Project[] {
  return getProjects().filter((p) => p.featured);
}
