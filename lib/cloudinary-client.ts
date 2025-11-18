export type CloudinarySignResponse = {
  signature: string;
  timestamp: number;
  api_key: string;
  cloud_name: string;
  folder: string;
};

export async function uploadUnsigned(
  file: File | string,
  cloudName: string,
  uploadPreset: string,
  folder?: string
) {
  const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
  const fd = new FormData();
  fd.append('file', file as any);
  fd.append('upload_preset', uploadPreset);
  if (folder) fd.append('folder', folder);
  const res = await fetch(url, { method: 'POST', body: fd });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function uploadSigned(
  file: File | string,
  sign: CloudinarySignResponse
) {
  const url = `https://api.cloudinary.com/v1_1/${sign.cloud_name}/image/upload`;
  const fd = new FormData();
  fd.append('file', file as any);
  fd.append('api_key', sign.api_key);
  fd.append('timestamp', String(sign.timestamp));
  fd.append('signature', sign.signature);
  fd.append('folder', sign.folder);
  const res = await fetch(url, { method: 'POST', body: fd });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
