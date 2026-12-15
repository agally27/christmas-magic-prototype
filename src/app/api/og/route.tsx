import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { FORMATS, previewImage, type FormatId } from "@/config/formats";
import { OCCASIONS } from "@/config/occasions";
import { resolveGreeting } from "../../share-metadata";

/**
 * The picture that appears when a greeting link is pasted into WhatsApp,
 * iMessage, email or social apps: the chosen scene, with the recipient's
 * name in gold script.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const format = (params.get("format") ?? "village") as FormatId;
  const safeFormat: FormatId = format in FORMATS ? format : "village";
  const config = await resolveGreeting(params);

  let background: string | null = null;
  try {
    const file = await readFile(join(process.cwd(), "public", previewImage(safeFormat, config)));
    background = `data:image/jpeg;base64,${file.toString("base64")}`;
  } catch {
    // Plain gradient below.
  }

  const name = config.recipientName;
  const kicker = `A ${OCCASIONS[FORMATS[safeFormat].occasion ?? "christmas"].gift} for`.toUpperCase();
  const fonts = (
    await Promise.all([
      googleFont("Pinyon Script", 400, `${name}`),
      googleFont("Cormorant Garamond", 500, `${kicker} from ${config.senderName}`),
    ])
  ).filter((f): f is NonNullable<typeof f> => f !== null);

  const nameSize = Math.max(64, Math.min(150, 1100 / Math.max(6, name.length)));

  const png = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#05071a" }}>
        {background && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={background} alt="" width={1200} height={630} style={{ position: "absolute", inset: 0, width: 1200, height: 630, objectFit: "cover" }} />
        )}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            background: "linear-gradient(90deg, rgba(5,7,26,0.92) 0%, rgba(5,7,26,0.75) 45%, rgba(5,7,26,0.05) 80%)",
          }}
        />
        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 70px",
            width: 720,
            height: "100%",
            color: "#fbf1d9",
          }}
        >
          <div style={{ fontFamily: "Cormorant Garamond", fontSize: 26, letterSpacing: 9, color: "#f3dca6" }}>{kicker}</div>
          <div style={{ fontFamily: "Pinyon Script", fontSize: nameSize, color: "#f6dfa3", lineHeight: 1.25, marginTop: 6 }}>{name}</div>
          <div style={{ width: 200, height: 2, marginTop: 10, background: "linear-gradient(90deg, rgba(231,194,122,0.9), rgba(231,194,122,0))" }} />
          <div style={{ fontFamily: "Cormorant Garamond", fontSize: 38, marginTop: 24, color: "#fbf1d9" }}>
            {`from ${config.senderName}`}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts },
  );
  // WhatsApp ignores preview images much over 300 KB; a JPEG is ~10x smaller.
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 78, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, s-maxage=86400" },
  });
}

/** Fetch just the glyphs we need from Google Fonts (TTF), or fall back. */
async function googleFont(family: string, weight: number, text: string) {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`)
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const data = await (await fetch(url)).arrayBuffer();
    return { name: family, data, weight: weight as 400 | 500, style: "normal" as const };
  } catch {
    return null;
  }
}
