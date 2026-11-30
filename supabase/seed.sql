-- ==============================================================================
-- BTÖ-303 ARA UYGULAMA 6: MİNİ DRIVE - DEMO ACCOUNTS AND DATA SEED (IDEMPOTENT)
-- ==============================================================================

DO $$
DECLARE
    user_a_id UUID := 'a0000000-0000-0000-0000-000000000001'::UUID;
    user_b_id UUID := 'b0000000-0000-0000-0000-000000000002'::UUID;
    
    root_folder_a UUID := 'f0000000-0000-0000-0000-000000000001'::UUID;
    sub_folder_a1 UUID := 'f0000000-0000-0000-0000-000000000002'::UUID;
    sub_folder_a2 UUID := 'f0000000-0000-0000-0000-000000000003'::UUID;
    shared_folder_a UUID := 'f0000000-0000-0000-0000-000000000004'::UUID;
    
    file_sample_1 UUID := 'd0000000-0000-0000-0000-000000000001'::UUID;
    file_sample_2 UUID := 'd0000000-0000-0000-0000-000000000002'::UUID;
    file_sample_3 UUID := 'd0000000-0000-0000-0000-000000000003'::UUID;
    
    encrypted_pw TEXT := crypt('Demo1234', gen_salt('bf'));
BEGIN
    -- 1. Create or update User A in auth.users
    INSERT INTO auth.users (
        id, instance_id, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        role, aud, confirmation_token
    )
    VALUES (
        user_a_id, '00000000-0000-0000-0000-000000000000', 'a@demo.com', encrypted_pw, now(),
        '{"provider":"email","providers":["email"]}', '{"full_name":"Ahmet Yılmaz"}', now(), now(),
        'authenticated', 'authenticated', ''
    )
    ON CONFLICT (id) DO UPDATE SET
        email = 'a@demo.com',
        encrypted_password = encrypted_pw,
        email_confirmed_at = now(),
        raw_user_meta_data = '{"full_name":"Ahmet Yılmaz"}';

    -- 2. Create or update User B in auth.users
    INSERT INTO auth.users (
        id, instance_id, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        role, aud, confirmation_token
    )
    VALUES (
        user_b_id, '00000000-0000-0000-0000-000000000000', 'b@demo.com', encrypted_pw, now(),
        '{"provider":"email","providers":["email"]}', '{"full_name":"Burak Demir"}', now(), now(),
        'authenticated', 'authenticated', ''
    )
    ON CONFLICT (id) DO UPDATE SET
        email = 'b@demo.com',
        encrypted_password = encrypted_pw,
        email_confirmed_at = now(),
        raw_user_meta_data = '{"full_name":"Burak Demir"}';

    -- Ensure profiles exist
    INSERT INTO public.profiles (id, email, full_name, storage_used, storage_limit)
    VALUES 
        (user_a_id, 'a@demo.com', 'Ahmet Yılmaz', 450000, 20971520),
        (user_b_id, 'b@demo.com', 'Burak Demir', 0, 20971520)
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name;

    -- 3. Create Folder structure for User A (at least 2-3 levels nested)
    -- Level 1: "Ders Notları & Projeler"
    INSERT INTO public.folders (id, user_id, parent_id, name, is_trashed)
    VALUES (root_folder_a, user_a_id, NULL, 'Ders Notları & Projeler', FALSE)
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, parent_id = EXCLUDED.parent_id;

    -- Level 2: "BTÖ-303 Web Programlama" inside Level 1
    INSERT INTO public.folders (id, user_id, parent_id, name, is_trashed)
    VALUES (sub_folder_a1, user_a_id, root_folder_a, 'BTÖ-303 Web Programlama', FALSE)
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, parent_id = EXCLUDED.parent_id;

    -- Level 3: "Hafta 6 Uygulama Kaynakları" inside Level 2
    INSERT INTO public.folders (id, user_id, parent_id, name, is_trashed)
    VALUES (sub_folder_a2, user_a_id, sub_folder_a1, 'Hafta 6 Uygulama Kaynakları', FALSE)
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, parent_id = EXCLUDED.parent_id;

    -- Level 1: "Ortak Çalışma Klasörü" (shared with B)
    INSERT INTO public.folders (id, user_id, parent_id, name, is_trashed)
    VALUES (shared_folder_a, user_a_id, NULL, 'Ortak Çalışma Klasörü (B ile Paylaşılan)', FALSE)
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, parent_id = EXCLUDED.parent_id;

    -- 4. Sample files for User A
    INSERT INTO public.files (id, user_id, folder_id, name, storage_path, size, mime_type, is_trashed)
    VALUES 
        (file_sample_1, user_a_id, sub_folder_a1, 'Ders_Izlencesi_2026.pdf', 'demo/sample_doc.pdf', 184320, 'application/pdf', FALSE),
        (file_sample_2, user_a_id, sub_folder_a2, 'Proje_Mimari_Semasi.png', 'demo/sample_architecture.png', 143360, 'image/png', FALSE),
        (file_sample_3, user_a_id, shared_folder_a, 'Grup_Gorev_Dagilimi.pdf', 'demo/sample_tasks.pdf', 122880, 'application/pdf', FALSE)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        storage_path = EXCLUDED.storage_path;

    -- 5. Share shared_folder_a with User B (Editor permission)
    DELETE FROM public.shares WHERE folder_id = shared_folder_a AND target_email = 'b@demo.com';
    INSERT INTO public.shares (owner_id, target_email, target_user_id, item_type, folder_id, file_id, permission)
    VALUES (user_a_id, 'b@demo.com', user_b_id, 'folder', shared_folder_a, NULL, 'editor');

    -- Star one sample item for user A
    INSERT INTO public.starred_items (user_id, item_type, file_id)
    VALUES (user_a_id, 'file', file_sample_1)
    ON CONFLICT DO NOTHING;

    -- Recalculate storage used for user A
    UPDATE public.profiles
    SET storage_used = (SELECT COALESCE(SUM(size), 0) FROM public.files WHERE user_id = user_a_id AND is_trashed = FALSE)
    WHERE id = user_a_id;

END $$;
