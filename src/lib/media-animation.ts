// WebP animation frames are full composited canvases. Store each without blending
// so transparent areas replace the previous frame, including after GIF disposal.
function numberLE(value: number, length: number) {
  return Uint8Array.from({ length }, (_, i) => (value >>> (8 * i)) & 255);
}
function chunk(name: string, payload: Blob) {
  return new Blob([
    name,
    numberLE(payload.size, 4),
    payload,
    ...(payload.size % 2 ? [new Uint8Array(1)] : []),
  ]);
}
export async function compressAnimation(
  file: File,
  maxEdge: number,
  signal: AbortSignal,
): Promise<Blob | null> {
  if (typeof ImageDecoder === "undefined" || !(await ImageDecoder.isTypeSupported(file.type)))
    return null;
  const decoder = new ImageDecoder({ data: file.stream(), type: file.type, preferAnimation: true });
  try {
    await decoder.completed;
    await decoder.tracks.ready;
    const track = decoder.tracks.selectedTrack;
    if (!track || track.frameCount > 160) return null;
    const frames: Blob[] = [],
      canvas = document.createElement("canvas");
    let total = 0;
    for (let i = 0; i < track.frameCount; i++) {
      signal.throwIfAborted();
      const { image } = await decoder.decode({ frameIndex: i });
      try {
        if (i === 0) {
          const ratio = Math.min(1, maxEdge / Math.max(image.displayWidth, image.displayHeight));
          canvas.width = Math.max(1, Math.round(image.displayWidth * ratio));
          canvas.height = Math.max(1, Math.round(image.displayHeight * ratio));
          if (canvas.width * canvas.height * track.frameCount > 90_000_000) return null;
        }
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const webp = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.82));
        if (!webp || webp.type !== "image/webp") return null;
        if (track.frameCount === 1) return webp;
        const data = new Uint8Array(await webp.arrayBuffer()),
          view = new DataView(data.buffer);
        const payload: Blob[] = [];
        for (let at = 12; at + 8 <= data.length;) {
          const length = view.getUint32(at + 4, true),
            end = at + 8 + length + (length % 2);
          if (end > data.length) return null;
          if (["ALPH", "VP8 ", "VP8L"].includes(String.fromCharCode(...data.slice(at, at + 4))))
            payload.push(webp.slice(at, end));
          at = end;
        }
        if (!payload.length) return null;
        const duration = Math.min(0xffffff, Math.round((image.duration ?? 100000) / 1000));
        const frame = chunk(
          "ANMF",
          new Blob([
            new Uint8Array(6),
            numberLE(canvas.width - 1, 3),
            numberLE(canvas.height - 1, 3),
            numberLE(duration, 3),
            new Uint8Array([2]),
            ...payload,
          ]),
        );
        total += frame.size;
        if (total >= file.size) return null;
        frames.push(frame);
      } finally {
        image.close();
      }
    }
    if (!frames.length) return null;
    const loops = Number.isFinite(track.repetitionCount)
      ? Math.min(65535, track.repetitionCount + 1)
      : 0;
    const content = new Blob([
      "WEBP",
      chunk(
        "VP8X",
        new Blob([
          new Uint8Array([0x12, 0, 0, 0]),
          numberLE(canvas.width - 1, 3),
          numberLE(canvas.height - 1, 3),
        ]),
      ),
      chunk("ANIM", new Blob([new Uint8Array(4), numberLE(loops, 2)])),
      ...frames,
    ]);
    return new Blob(["RIFF", numberLE(content.size, 4), content], { type: "image/webp" });
  } finally {
    decoder.close();
  }
}
