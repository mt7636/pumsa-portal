import { google } from "googleapis";
import { Readable } from "stream";

// Uses a Google Service Account (JSON key) stored in env vars.
// The service account must be granted access to the target Drive folder
// (share the "PUMSA Event Photos" folder with the service account's email,
// or use a Shared Drive and add it as a member).
function getAuth() {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL!;
  const privateKey = (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || "").replace(/\\n/g, "\n");

  if (!clientEmail || !privateKey) {
    throw new Error(
      "Missing GOOGLE_SERVICE_ACCOUNT_EMAIL or GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY"
    );
  }

  return new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/drive"],
  });
}

/**
 * Uploads a file buffer to the configured Google Drive folder
 * (Princeton MSA Funding Portal > PUMSA Event Photos), renamed to
 * include the event name and date.
 */
export async function uploadEventPhoto(opts: {
  buffer: Buffer;
  mimeType: string;
  eventName: string;
  eventDate: string; // YYYY-MM-DD
  originalFilename: string;
}): Promise<{ fileId: string; webViewLink: string }> {
  const folderId = process.env.GOOGLE_DRIVE_PHOTOS_FOLDER_ID!;
  if (!folderId) {
    throw new Error("Missing GOOGLE_DRIVE_PHOTOS_FOLDER_ID environment variable");
  }

  const auth = getAuth();
  const drive = google.drive({ version: "v3", auth });

  const ext = opts.originalFilename.includes(".")
    ? opts.originalFilename.split(".").pop()
    : "jpg";
  const safeName = opts.eventName.replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "_");
  const filename = `${safeName}_${opts.eventDate}.${ext}`;

  const res = await drive.files.create({
    requestBody: {
      name: filename,
      parents: [folderId],
    },
    media: {
      mimeType: opts.mimeType,
      body: Readable.from(opts.buffer),
    },
    fields: "id, webViewLink",
  });

  return {
    fileId: res.data.id!,
    webViewLink: res.data.webViewLink!,
  };
}
