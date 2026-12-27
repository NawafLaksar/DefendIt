export interface RepositoryFile {
  path: string;
  type: "blob" | "tree" | "commit";
  sha: string;
  size?: number;
}

export interface RepositoryTree {
  files: RepositoryFile[];
  totalFiles: number;
  totalFolders: number;
  truncated: boolean;
  treeSha: string;
}