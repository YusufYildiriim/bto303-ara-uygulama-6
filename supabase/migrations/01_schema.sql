-- ==============================================================================
-- BTÖ-303 ARA UYGULAMA 6: MİNİ DRIVE - SUPABASE DATABASE MIGRATION
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    storage_used BIGINT NOT NULL DEFAULT 0, -- bytes
    storage_limit BIGINT NOT NULL DEFAULT 20971520, -- 20 MB (20 * 1024 * 1024)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for profiles email
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- 3. FOLDERS TABLE
CREATE TABLE IF NOT EXISTS public.folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES public.folders(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    is_trashed BOOLEAN NOT NULL DEFAULT FALSE,
    trashed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Unique folder name constraint per user, parent, active (not trashed)
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_folder_name_active 
ON public.folders (user_id, COALESCE(parent_id, '00000000-0000-0000-0000-000000000000'::UUID), LOWER(name))
WHERE is_trashed = FALSE;

CREATE INDEX IF NOT EXISTS idx_folders_user_parent ON public.folders(user_id, parent_id);
CREATE INDEX IF NOT EXISTS idx_folders_trashed ON public.folders(user_id, is_trashed);

-- 4. FILES TABLE
CREATE TABLE IF NOT EXISTS public.files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    folder_id UUID REFERENCES public.folders(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    size BIGINT NOT NULL, -- in bytes, max 3,145,728 (3 MB)
    mime_type TEXT NOT NULL,
    is_trashed BOOLEAN NOT NULL DEFAULT FALSE,
    trashed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_files_user_folder ON public.files(user_id, folder_id);
CREATE INDEX IF NOT EXISTS idx_files_trashed ON public.files(user_id, is_trashed);

-- 5. SHARES TABLE
CREATE TABLE IF NOT EXISTS public.shares (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    target_email TEXT NOT NULL,
    target_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    item_type TEXT NOT NULL CHECK (item_type IN ('file', 'folder')),
    folder_id UUID REFERENCES public.folders(id) ON DELETE CASCADE,
    file_id UUID REFERENCES public.files(id) ON DELETE CASCADE,
    permission TEXT NOT NULL CHECK (permission IN ('viewer', 'editor')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT check_item_reference CHECK (
        (item_type = 'folder' AND folder_id IS NOT NULL AND file_id IS NULL) OR
        (item_type = 'file' AND file_id IS NOT NULL AND folder_id IS NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_shares_target_email ON public.shares(target_email);
CREATE INDEX IF NOT EXISTS idx_shares_target_user ON public.shares(target_user_id);
CREATE INDEX IF NOT EXISTS idx_shares_owner ON public.shares(owner_id);
CREATE INDEX IF NOT EXISTS idx_shares_folder ON public.shares(folder_id);
CREATE INDEX IF NOT EXISTS idx_shares_file ON public.shares(file_id);

-- 6. STARRED ITEMS TABLE
CREATE TABLE IF NOT EXISTS public.starred_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL CHECK (item_type IN ('file', 'folder')),
    folder_id UUID REFERENCES public.folders(id) ON DELETE CASCADE,
    file_id UUID REFERENCES public.files(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT check_starred_reference CHECK (
        (item_type = 'folder' AND folder_id IS NOT NULL AND file_id IS NULL) OR
        (item_type = 'file' AND file_id IS NOT NULL AND folder_id IS NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_starred_file ON public.starred_items(user_id, file_id) WHERE file_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_starred_folder ON public.starred_items(user_id, folder_id) WHERE folder_id IS NOT NULL;

-- 7. RECENT ACCESS TABLE (Son Açılan Dosyalar)
CREATE TABLE IF NOT EXISTS public.recent_access (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    file_id UUID NOT NULL REFERENCES public.files(id) ON DELETE CASCADE,
    accessed_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_recent_user_file ON public.recent_access(user_id, file_id);

-- 8. PUBLIC LINKS TABLE (Bonus: Salt okunur bağlantı paylaşımı)
CREATE TABLE IF NOT EXISTS public.public_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL CHECK (item_type IN ('file', 'folder')),
    folder_id UUID REFERENCES public.folders(id) ON DELETE CASCADE,
    file_id UUID REFERENCES public.files(id) ON DELETE CASCADE,
    share_token TEXT NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT check_public_link_reference CHECK (
        (item_type = 'folder' AND folder_id IS NOT NULL AND file_id IS NULL) OR
        (item_type = 'file' AND file_id IS NOT NULL AND folder_id IS NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_public_links_token ON public.public_links(share_token);

-- ==============================================================================
-- 9. FUNCTIONS & TRIGGERS
-- ==============================================================================

-- A) Handle new user profile creation from auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, storage_used)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        0
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name);
    
    -- Auto-link any pending shares sent to this email
    UPDATE public.shares
    SET target_user_id = NEW.id
    WHERE LOWER(target_email) = LOWER(NEW.email) AND target_user_id IS NULL;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT OR UPDATE ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- B) Prevent circular folder hierarchy
CREATE OR REPLACE FUNCTION public.check_folder_circular_dependency()
RETURNS TRIGGER AS $$
DECLARE
    curr_parent UUID;
BEGIN
    IF NEW.parent_id IS NULL THEN
        RETURN NEW;
    END IF;

    IF NEW.id = NEW.parent_id THEN
        RAISE EXCEPTION 'Bir klasör kendi içine taşınamaz.';
    END IF;

    curr_parent := NEW.parent_id;
    WHILE curr_parent IS NOT NULL LOOP
        IF curr_parent = NEW.id THEN
            RAISE EXCEPTION 'Bir klasör kendi alt klasörüne taşınamaz.';
        END IF;
        SELECT parent_id INTO curr_parent FROM public.folders WHERE id = curr_parent;
    END LOOP;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_check_folder_circular ON public.folders;
CREATE TRIGGER trg_check_folder_circular
    BEFORE INSERT OR UPDATE OF parent_id ON public.folders
    FOR EACH ROW EXECUTE FUNCTION public.check_folder_circular_dependency();

-- C) Update storage_used trigger function
CREATE OR REPLACE FUNCTION public.update_storage_usage()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.profiles
        SET storage_used = storage_used + NEW.size,
            updated_at = timezone('utc'::text, now())
        WHERE id = NEW.user_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.profiles
        SET storage_used = GREATEST(0, storage_used - OLD.size),
            updated_at = timezone('utc'::text, now())
        WHERE id = OLD.user_id;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_update_storage_on_file_change ON public.files;
CREATE TRIGGER trg_update_storage_on_file_change
    AFTER INSERT OR DELETE ON public.files
    FOR EACH ROW EXECUTE FUNCTION public.update_storage_usage();

-- ==============================================================================
-- 10. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.starred_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recent_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_links ENABLE ROW LEVEL SECURITY;

-- Profiles:
CREATE POLICY "Users can read own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- Folders:
CREATE POLICY "Folders select policy" ON public.folders
    FOR SELECT USING (
        auth.uid() = user_id OR
        EXISTS (
            SELECT 1 FROM public.shares s 
            WHERE s.folder_id = folders.id 
            AND (s.target_user_id = auth.uid() OR LOWER(s.target_email) = LOWER(auth.jwt() ->> 'email'))
        )
    );

CREATE POLICY "Folders insert policy" ON public.folders
    FOR INSERT WITH CHECK (
        auth.uid() = user_id OR
        EXISTS (
            SELECT 1 FROM public.shares s 
            WHERE s.folder_id = folders.parent_id 
            AND s.permission = 'editor'
            AND (s.target_user_id = auth.uid() OR LOWER(s.target_email) = LOWER(auth.jwt() ->> 'email'))
        )
    );

CREATE POLICY "Folders update policy" ON public.folders
    FOR UPDATE USING (
        auth.uid() = user_id OR
        EXISTS (
            SELECT 1 FROM public.shares s 
            WHERE s.folder_id = folders.id 
            AND s.permission = 'editor'
            AND (s.target_user_id = auth.uid() OR LOWER(s.target_email) = LOWER(auth.jwt() ->> 'email'))
        )
    );

CREATE POLICY "Folders delete policy" ON public.folders
    FOR DELETE USING (auth.uid() = user_id);

-- Files:
CREATE POLICY "Files select policy" ON public.files
    FOR SELECT USING (
        auth.uid() = user_id OR
        EXISTS (
            SELECT 1 FROM public.shares s 
            WHERE (s.file_id = files.id OR s.folder_id = files.folder_id)
            AND (s.target_user_id = auth.uid() OR LOWER(s.target_email) = LOWER(auth.jwt() ->> 'email'))
        )
    );

CREATE POLICY "Files insert policy" ON public.files
    FOR INSERT WITH CHECK (
        auth.uid() = user_id OR
        EXISTS (
            SELECT 1 FROM public.shares s 
            WHERE s.folder_id = files.folder_id 
            AND s.permission = 'editor'
            AND (s.target_user_id = auth.uid() OR LOWER(s.target_email) = LOWER(auth.jwt() ->> 'email'))
        )
    );

CREATE POLICY "Files update policy" ON public.files
    FOR UPDATE USING (
        auth.uid() = user_id OR
        EXISTS (
            SELECT 1 FROM public.shares s 
            WHERE (s.file_id = files.id OR s.folder_id = files.folder_id)
            AND s.permission = 'editor'
            AND (s.target_user_id = auth.uid() OR LOWER(s.target_email) = LOWER(auth.jwt() ->> 'email'))
        )
    );

CREATE POLICY "Files delete policy" ON public.files
    FOR DELETE USING (auth.uid() = user_id);

-- Shares:
CREATE POLICY "Shares select policy" ON public.shares
    FOR SELECT USING (
        auth.uid() = owner_id OR 
        target_user_id = auth.uid() OR 
        LOWER(target_email) = LOWER(auth.jwt() ->> 'email')
    );

CREATE POLICY "Shares owner insert policy" ON public.shares
    FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Shares owner update policy" ON public.shares
    FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY "Shares owner delete policy" ON public.shares
    FOR DELETE USING (auth.uid() = owner_id);

-- Starred items:
CREATE POLICY "Starred items all policy" ON public.starred_items
    FOR ALL USING (auth.uid() = user_id);

-- Recent access:
CREATE POLICY "Recent access all policy" ON public.recent_access
    FOR ALL USING (auth.uid() = user_id);

-- Public links:
CREATE POLICY "Public links owner manage" ON public.public_links
    FOR ALL USING (auth.uid() = owner_id);

CREATE POLICY "Public links view anyone" ON public.public_links
    FOR SELECT USING (is_active = TRUE);

-- ==============================================================================
-- 11. SUPABASE STORAGE BUCKET CONFIGURATION & RLS
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'mini_drive_files',
    'mini_drive_files',
    FALSE,
    3145728, -- 3 MB
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
    public = FALSE,
    file_size_limit = 3145728,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

-- Storage RLS
CREATE POLICY "MiniDrive Storage Auth Read" ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'mini_drive_files');

CREATE POLICY "MiniDrive Storage Auth Insert" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'mini_drive_files');

CREATE POLICY "MiniDrive Storage Auth Update" ON storage.objects
    FOR UPDATE TO authenticated
    USING (bucket_id = 'mini_drive_files');

CREATE POLICY "MiniDrive Storage Auth Delete" ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'mini_drive_files');
