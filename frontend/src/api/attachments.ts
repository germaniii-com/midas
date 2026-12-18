import { callApi, callApiVoid, uploadFile, isElectron, arrayBufferToBase64 } from './transport';
import { getApiUrl, getServerRequestHeaders } from './serverConfig';

export interface TransactionAttachment {
  id: string;
  fileName: string;
  mimeType: string | null;
  fileSize: number | null;
  createdAt: string | null;
}

export interface AttachmentFile {
  buffer: ArrayBuffer;
  mimeType: string;
  fileName: string;
}

export function getAttachments(
  binderId: string,
  transactionId: string,
): Promise<TransactionAttachment[]> {
  return callApi(
    'getAttachments',
    `/api/binders/${binderId}/transactions/${transactionId}/attachments`,
    undefined,
    binderId,
    transactionId,
  );
}

export function uploadAttachment(
  binderId: string,
  transactionId: string,
  file: File,
): Promise<TransactionAttachment> {
  return uploadFile(
    'uploadAttachment',
    `/api/binders/${binderId}/transactions/${transactionId}/attachments`,
    file,
    binderId,
    transactionId,
  );
}

async function getAttachmentFileData(attachmentId: string): Promise<AttachmentFile | null> {
  return callApi('getAttachmentFile', '', undefined, attachmentId);
}

/**
 * Fetches an attachment URL with the server's request headers (sync password
 * plus any custom headers) and returns a blob object URL. Plain URLs cannot
 * carry headers, so requests through a proxy that requires auth would fail.
 */
async function fetchAttachmentObjectUrl(url: string): Promise<string> {
  const res = await fetch(url, { headers: getServerRequestHeaders() });
  if (!res.ok) throw new Error('Failed to load attachment');
  return URL.createObjectURL(await res.blob());
}

export async function getAttachmentPreviewUrl(
  binderId: string,
  transactionId: string,
  attachmentId: string,
): Promise<string> {
  if (isElectron()) {
    const file = await getAttachmentFileData(attachmentId);
    if (!file) throw new Error('Attachment not found');
    return arrayBufferToBase64(file.buffer, file.mimeType);
  }
  return fetchAttachmentObjectUrl(
    `${getApiUrl()}/api/binders/${binderId}/transactions/${transactionId}/attachments/${attachmentId}?preview=true`,
  );
}

export async function getAttachmentThumbnailUrl(
  binderId: string,
  transactionId: string,
  attachmentId: string,
): Promise<string> {
  if (isElectron()) {
    const file = await getAttachmentFileData(attachmentId);
    if (!file) throw new Error('Attachment not found');
    return arrayBufferToBase64(file.buffer, file.mimeType);
  }
  return fetchAttachmentObjectUrl(
    `${getApiUrl()}/api/binders/${binderId}/transactions/${transactionId}/attachments/${attachmentId}/thumbnail`,
  );
}

export function deleteAttachment(
  binderId: string,
  transactionId: string,
  attachmentId: string,
): Promise<void> {
  return callApiVoid(
    'deleteAttachment',
    `/api/binders/${binderId}/transactions/${transactionId}/attachments/${attachmentId}`,
    { method: 'DELETE' },
    binderId,
    transactionId,
    attachmentId,
  );
}
