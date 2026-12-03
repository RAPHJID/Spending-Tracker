import sharp from "sharp";

const icon = "public/icon.svg";

await sharp(icon)
  .resize(192, 192)
  .png()
  .toFile("public/icon-192.png");

await sharp(icon)
  .resize(512, 512)
  .png()
  .toFile("public/icon-512.png");

const maskableIcon = await sharp(icon)
  .resize(320, 320)
  .png()
  .toBuffer();

await sharp({
  create: {
    width: 512,
    height: 512,
    channels: 4,
    background: "#392C25",
  },
})
  .composite([
    {
      input: maskableIcon,
      gravity: "center",
    },
  ])
  .png()
  .toFile("public/icon-maskable.png");

console.log("Margin icons generated successfully.");