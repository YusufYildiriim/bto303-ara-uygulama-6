import { NextRequest, NextResponse } from 'next/server';
import { uploadFile } from '@/lib/actions/files';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const folderId = (formData.get('folderId') as string) || null;

    const result = await uploadFile(formData, folderId);

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      data: result.data,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Bilinmeyen bir hata oluştu.';
    return NextResponse.json(
      { success: false, error: 'Yükleme sırasında hata: ' + message },
      { status: 500 }
    );
  }
}
