/**
 * Prepares photos for the site: makes them smaller, removes the camera data and
 * the location, and writes the author and the ban on AI use into each file.
 *
 *   npm run photos -- <name of the set> <photo or folder>...
 *
 * The results go to public/photos/<name of the set>/. Astro does not touch that
 * folder; its own image optimisation would remove the metadata. Keep the
 * originals outside of this repository, which is public.
 */
import { mkdir, readdir, stat } from "node:fs/promises";
import { basename, extname, join, resolve, sep } from "node:path";
import sharp from "sharp";

const MAX_SIZE = 2000;
const QUALITY = 82;
const PHOTO = /\.(jpe?g|png|tiff?|webp|avif)$/i;

const ROOT = resolve(import.meta.dirname, "..");
const TERMS = "https://esender.me/terms/";
const RIGHTS = "© Marat Abdulin. All rights reserved.";
const USAGE =
  "No use without written permission. No text and data mining, no AI training and no use as input for AI.";

const text = (value) =>
  `<rdf:Alt><rdf:li xml:lang="x-default">${value}</rdf:li></rdf:Alt>`;

const XMP = `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about=""
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
  xmlns:plus="http://ns.useplus.org/ldf/xmp/1.0/"
  xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/">
<dc:creator><rdf:Seq><rdf:li>Marat Abdulin</rdf:li></rdf:Seq></dc:creator>
<dc:rights>${text(RIGHTS)}</dc:rights>
<photoshop:Credit>Marat Abdulin</photoshop:Credit>
<xmpRights:Marked>True</xmpRights:Marked>
<xmpRights:WebStatement>${TERMS}</xmpRights:WebStatement>
<xmpRights:UsageTerms>${text(USAGE)}</xmpRights:UsageTerms>
<plus:DataMining>http://ns.useplus.org/ldf/vocab/DMI-PROHIBITED-EXCEPTSEARCHENGINEINDEXING</plus:DataMining>
<plus:OtherConstraints>${text(USAGE)}</plus:OtherConstraints>
<plus:Licensor><rdf:Seq><rdf:li rdf:parseType="Resource">
<plus:LicensorName>Marat Abdulin</plus:LicensorName>
<plus:LicensorURL>${TERMS}</plus:LicensorURL>
</rdf:li></rdf:Seq></plus:Licensor>
</rdf:Description>
</rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

async function photosIn(path) {
  if (!(await stat(path)).isDirectory()) return [path];
  const names = await readdir(path);
  return names
    .filter((name) => PHOTO.test(name))
    .sort()
    .map((name) => join(path, name));
}

const [set, ...paths] = process.argv.slice(2);
if (!/^[a-z0-9-]+$/.test(set ?? "") || paths.length === 0) {
  console.error(
    "Usage: npm run photos -- <name-of-the-set> <photo or folder>...\nThe name may have small letters, digits and hyphens."
  );
  process.exit(1);
}

const sources = (await Promise.all(paths.map(photosIn))).flat();
const inside = sources.filter((path) => resolve(path).startsWith(ROOT + sep));
if (inside.length > 0) {
  console.error(
    `Keep the originals outside of the repository:\n${inside.join("\n")}`
  );
  process.exit(1);
}

const slug = (path) =>
  basename(path, extname(path))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const names = sources.map(slug);
const clash = names.find((name, i) => !name || names.indexOf(name) !== i);
if (clash !== undefined) {
  console.error(`Two photos would get the same name, or none: "${clash}"`);
  process.exit(1);
}

const folder = join(ROOT, "public", "photos", set);
await mkdir(folder, { recursive: true });
for (const [i, source] of sources.entries()) {
  const { width, height } = await sharp(source)
    .autoOrient()
    .resize(MAX_SIZE, MAX_SIZE, { fit: "inside", withoutEnlargement: true })
    // sharp drops all metadata of the original, also the GPS position.
    .withXmp(XMP)
    .jpeg({ quality: QUALITY, mozjpeg: true })
    .toFile(join(folder, `${names[i]}.jpg`));
  console.log(`/photos/${set}/${names[i]}.jpg  ${width}×${height}`);
}
