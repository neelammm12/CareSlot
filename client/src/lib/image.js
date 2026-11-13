const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];
const PHOTO_SIZE = 256;
const PHOTO_MAX_LENGTH = 400_000;

export async function prepareProfilePhoto(file) {
  if (!PHOTO_TYPES.includes(file.type)) {
    throw new Error("Choose a PNG, JPEG or WebP image.");
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error("That image could not be opened. Choose another photo.");
    }

    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = PHOTO_SIZE;
    const context = canvas.getContext("2d");
    if (!context || !side) throw new Error("That image could not be resized.");

    context.fillStyle = "#F5F4EF";
    context.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
    context.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      PHOTO_SIZE,
      PHOTO_SIZE,
    );

    let picture = canvas.toDataURL("image/webp", 0.88);
    if (!picture.startsWith("data:image/webp;")) {
      picture = canvas.toDataURL("image/jpeg", 0.86);
    }
    if (picture.length > PHOTO_MAX_LENGTH) throw new Error("The resized photo is too large.");
    return picture;
  } finally {
    URL.revokeObjectURL(url);
  }
}
