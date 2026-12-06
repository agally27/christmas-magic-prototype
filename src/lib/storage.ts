/**
 * How the server reaches Vercel Blob. Older stores give the project a
 * read-write token; newer ones give only a store ID and sign in with the
 * deployment's own identity (OIDC), which the Blob SDK picks up by itself.
 */
export type StorageMode = "token" | "oidc";

export function storageMode(): StorageMode | null {
  if (process.env.BLOB_READ_WRITE_TOKEN) return "token";
  if (process.env.BLOB_STORE_ID) return "oidc";
  return null;
}
