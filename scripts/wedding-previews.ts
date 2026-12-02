import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { WEDDING_TEMPLATES } from "../src/core/wedding/catalog";
import { templatePreviewSvg } from "../src/core/wedding/art";
mkdirSync("public/wedding/templates", { recursive: true });
for (const template of WEDDING_TEMPLATES) writeFileSync("public/wedding/templates/" + template.id + ".svg", templatePreviewSvg(template,template.artwork?"data:image/webp;base64,"+readFileSync("public"+template.artwork.src).toString("base64"):undefined,template.modern?{PreviewDisplay:"data:font/ttf;base64,"+readFileSync("src/assets/fonts/wedding/Anton-Regular.ttf").toString("base64"),PreviewSans:"data:font/ttf;base64,"+readFileSync("src/assets/fonts/ui/Inter-SemiBold.ttf").toString("base64")} : {}));

