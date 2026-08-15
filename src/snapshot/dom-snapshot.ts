import { toCanvas } from "html-to-image";

async function waitForImages(root: HTMLElement) {
  const images = Array.from(root.querySelectorAll("img"));
  await Promise.all(
    images.map(async (image) => {
      if (image.complete) {
        try {
          await image.decode();
        } catch {
          // html-to-image will surface an actionable error if it cannot embed it.
        }
        return;
      }
      await new Promise<void>((resolve) => {
        const settle = () => resolve();
        image.addEventListener("load", settle, { once: true });
        image.addEventListener("error", settle, { once: true });
      });
    }),
  );
}

export interface DomSnapshotOptions {
  pixelRatio?: number;
}

export async function snapshotDomElement(
  element: HTMLElement,
  options: DomSnapshotOptions = {},
) {
  const bounds = element.getBoundingClientRect();
  if (bounds.width < 1 || bounds.height < 1) {
    throw new Error(
      "Sticker Forge cannot snapshot an element without a visible size.",
    );
  }
  if ("fonts" in document) await document.fonts.ready;
  await waitForImages(element);
  return toCanvas(element, {
    cacheBust: true,
    pixelRatio:
      options.pixelRatio ?? Math.min(window.devicePixelRatio || 1, 2),
    skipAutoScale: false,
    // The live cover becomes transparent after WebGL is ready. Force only the
    // cloned root visible so later resize/snapshotKey captures remain valid
    // without flashing the DOM cover back onto the page.
    style: {
      opacity: "1",
      visibility: "visible",
    },
  });
}
