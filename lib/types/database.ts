export type ItemType = 'file' | 'folder';
export type SharePermission = 'viewer' | 'editor';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  storage_used: number; // in bytes
  storage_limit: number; // 20 MB = 20,971,520 bytes
  created_at: string;
  updated_at: string;
}

export interface FolderItem {
  id: string;
  user_id: string;
  parent_id: string | null;
  name: string;
  is_trashed: boolean;
  trashed_at: string | null;
  created_at: string;
  updated_at: string;
  // Computed / Joined fields
  is_starred?: boolean;
  permission?: SharePermission | 'owner';
  owner_email?: string;
  item_count?: number;
}

export interface FileItem {
  id: string;
  user_id: string;
  folder_id: string | null;
  name: string;
  storage_path: string;
  size: number;
  mime_type: string;
  is_trashed: boolean;
  trashed_at: string | null;
  created_at: string;
  updated_at: string;
  // Computed / Joined fields
  is_starred?: boolean;
  permission?: SharePermission | 'owner';
  owner_email?: string;
}

export interface ShareItem {
  id: string;
  owner_id: string;
  target_email: string;
  target_user_id: string | null;
  item_type: ItemType;
  folder_id: string | null;
  file_id: string | null;
  permission: SharePermission;
  created_at: string;
  updated_at: string;
  // Joined item info
  folder?: FolderItem;
  file?: FileItem;
  owner_name?: string;
  owner_email?: string;
}

export interface StarredItem {
  id: string;
  user_id: string;
  item_type: ItemType;
  file_id: string | null;
  folder_id: string | null;
  created_at: string;
  file?: FileItem;
  folder?: FolderItem;
}

export interface PublicLink {
  id: string;
  owner_id: string;
  item_type: ItemType;
  file_id: string | null;
  folder_id: string | null;
  share_token: string;
  is_active: boolean;
  created_at: string;
}

export interface BreadcrumbStep {
  id: string | null; // null for Root (Ana Dizin)
  name: string;
}
