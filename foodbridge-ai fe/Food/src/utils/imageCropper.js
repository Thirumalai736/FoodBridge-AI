export function processProfileImage(file, options = {}) {
  const { maxSizeMB = 5, targetSizePx = 400, quality = 0.85 } = options;
  return new Promise((resolve, reject) => {
    if (!file) {
      return reject(new Error("No file selected. Please choose an image file."));
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      return reject(
        new Error(`Image file size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the ${maxSizeMB} MB limit.`)
      );
    }
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    const fileType = file.type.toLowerCase();
    const fileName = file.name.toLowerCase();
    const isAllowedExt = /\.(jpg|jpeg|png|webp)$/i.test(fileName);
    if (!allowedTypes.includes(fileType) && !isAllowedExt) {
      return reject(
        new Error("Invalid image format. Only JPG, JPEG, PNG, and WEBP formats are allowed.")
      );
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Unable to read selected image file. Please try again."));
    reader.onload = (e) => {
      const src = e.target?.result;
      if (!src) {
        return reject(new Error("Empty image content."));
      }
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid or corrupt image content."));
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = targetSizePx;
          canvas.height = targetSizePx;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            return reject(new Error("Failed to initialize canvas graphics engine."));
          }
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, targetSizePx, targetSizePx);
          ctx.drawImage(
            img,
            sx,
            sy,
            minSide,
            minSide,
            0,
            0,
            targetSizePx,
            targetSizePx
          );
          const outputType = fileType === "image/webp" ? "image/webp" : "image/jpeg";
          const dataUrl = canvas.toDataURL(outputType, quality);
          resolve(dataUrl);
        } catch (err) {
          reject(new Error("Failed to crop and process image: " + err.message));
        }
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}
