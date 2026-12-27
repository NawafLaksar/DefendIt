export interface Project {
  name: string;
  owner: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  size: number;
  url: string;
  defaultBranch: string;
}