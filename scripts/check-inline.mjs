import { readFile } from "node:fs/promises";

const files = [
  "public/index.html",
  "public/product.html",
  "public/checkout.html",
  "public/admin.html",
  "public/rewards.html"
];
let checked = 0;
for (const file of files) {
  const html = await readFile(file, "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const [index, match] of scripts.entries()) {\n    const source = match[1];
    if (!source.trim()) continue;
    try {
      new Function(source);
      checked++;
    } catch (error) {
      throw new Error(file + " script " + (index + 1) + ": " + error.stack);
    }
  }
}
console.log("Checked " + checked + " inline JavaScript blocks.");
