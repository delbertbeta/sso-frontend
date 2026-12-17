import { patchImage, postImage } from '$api/request';

export async function uploadImageFile(file: File): Promise<string> {
  const extension = file.name.split('.').pop() || '';
  const postRes = await postImage(extension);
  if (postRes.isErr) {
    throw new Error(postRes.response.msg || '获取图片上传凭证失败');
  }

  const { image_id, token } = postRes.response.data;
  const uploadRes = await fetch(token.presigned_url, {
    method: 'PUT',
    body: file,
  });
  if (!uploadRes.ok) {
    throw new Error(`图片上传失败（${uploadRes.status}）`);
  }

  const patchRes = await patchImage(image_id);
  if (patchRes.isErr) {
    throw new Error(patchRes.response.msg || '确认图片上传失败');
  }

  return image_id;
}
