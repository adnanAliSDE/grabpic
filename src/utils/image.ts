export async function hashFile(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function createImageBitmapFromFile(file: Blob) {
  return createImageBitmap(file, { imageOrientation: "from-image" });
}

export async function makeDerivatives(file: Blob) {
  const bitmap = await createImageBitmapFromFile(file);
  try {
    const scale = Math.min(1, 2048 / Math.max(bitmap.width, bitmap.height));
    const processingCanvas = document.createElement("canvas");
    processingCanvas.width = Math.max(1, Math.round(bitmap.width * scale));
    processingCanvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const processingContext = processingCanvas.getContext("2d");
    if (!processingContext) {
      throw new Error("The browser could not create an image canvas.");
    }
    processingContext.drawImage(bitmap, 0, 0, processingCanvas.width, processingCanvas.height);
    const processingBlob = await new Promise<Blob>((resolve, reject) => {
      processingCanvas.toBlob(
        (blob) => blob ? resolve(blob) : reject(new Error("Could not create processing image.")),
        "image/jpeg",
        0.92,
      );
    });

    const thumbScale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
    const thumbnailCanvas = document.createElement("canvas");
    thumbnailCanvas.width = Math.max(1, Math.round(bitmap.width * thumbScale));
    thumbnailCanvas.height = Math.max(1, Math.round(bitmap.height * thumbScale));
    const thumbnailContext = thumbnailCanvas.getContext("2d");
    if (!thumbnailContext) {
      throw new Error("The browser could not create a thumbnail canvas.");
    }
    thumbnailContext.drawImage(bitmap, 0, 0, thumbnailCanvas.width, thumbnailCanvas.height);
    const thumbnailBlob = await new Promise<Blob>((resolve, reject) => {
      thumbnailCanvas.toBlob(
        (blob) => blob ? resolve(blob) : reject(new Error("Could not create thumbnail.")),
        "image/jpeg",
        0.82,
      );
    });

    return { processingBlob, thumbnailBlob, processingCanvas };
  } finally {
    bitmap.close();
  }
}
