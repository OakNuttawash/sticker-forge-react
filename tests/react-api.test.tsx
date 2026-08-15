import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PeelableSticker, PeelReveal } from "../src/react";

describe("React API", () => {
  it("renders revealed content without the cover", () => {
    const markup = renderToStaticMarkup(
      createElement(
        PeelReveal,
        {
          cover: createElement("div", null, "locked"),
          revealed: true,
        },
        createElement("button", null, "enter"),
      ),
    );

    expect(markup).toContain("data-revealed=\"true\"");
    expect(markup).toContain("enter");
    expect(markup).not.toContain("locked");
  });

  it("renders nothing when a peelable sticker starts peeled", () => {
    const markup = renderToStaticMarkup(
      createElement(
        PeelableSticker,
        { defaultPeeled: true },
        createElement("div", null, "cover"),
      ),
    );

    expect(markup).toBe("");
  });
});
