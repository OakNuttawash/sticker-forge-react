import { describe, expect, it } from "vitest";
import {
  DEFAULT_STICKER_OPTIONS,
  resolveStickerOptions,
} from "../lib/types";

describe("resolveStickerOptions", () => {
  it("deep-merges interaction and layout policies", () => {
    const options = resolveStickerOptions(undefined, {
      interaction: {
        grabFrom: "left",
        peelToward: "right",
        threshold: 0.6,
      },
      layout: { fit: "fill" },
    });

    expect(options.interaction).toEqual({
      grabFrom: "left",
      peelToward: "right",
      threshold: 0.6,
    });
    expect(options.layout.fit).toBe("fill");
  });

  it("keeps sound opt-in by default", () => {
    expect(DEFAULT_STICKER_OPTIONS.sound.enabled).toBe(false);
  });
});
