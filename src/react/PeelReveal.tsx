import {
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import {
  PeelableSticker,
  type PeelableStickerProps,
} from "./PeelableSticker";

type DivProps = Omit<HTMLAttributes<HTMLDivElement>, "children">;

export interface PeelRevealProps extends DivProps {
  cover: ReactNode;
  children: ReactNode;
  revealed?: boolean;
  defaultRevealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  onReveal?: () => void;
  stickerProps?: Omit<
    PeelableStickerProps,
    "children" | "peeled" | "defaultPeeled" | "onPeeledChange"
  >;
}

export function PeelReveal({
  cover,
  children,
  revealed,
  defaultRevealed = false,
  onRevealedChange,
  onReveal,
  stickerProps,
  style,
  ...divProps
}: PeelRevealProps) {
  const [internalRevealed, setInternalRevealed] =
    useState(defaultRevealed);
  const contentRef = useRef<HTMLDivElement>(null);
  const isRevealed = revealed ?? internalRevealed;

  useEffect(() => {
    if (contentRef.current) contentRef.current.inert = !isRevealed;
  }, [isRevealed]);

  const handleComplete = () => {
    if (revealed === undefined) setInternalRevealed(true);
    onRevealedChange?.(true);
    onReveal?.();
    stickerProps?.onPeelComplete?.();
  };

  return (
    <div
      {...divProps}
      style={{ position: "relative", ...style }}
      data-revealed={isRevealed ? "true" : "false"}
    >
      <div ref={contentRef} aria-hidden={!isRevealed}>
        {children}
      </div>
      {!isRevealed && (
        <PeelableSticker
          {...stickerProps}
          peeled={false}
          onPeelComplete={handleComplete}
          style={{
            position: "absolute",
            display: "grid",
            inset: 0,
            width: "100%",
            height: "100%",
            ...stickerProps?.style,
          }}
        >
          <div style={{ width: "100%", height: "100%" }}>{cover}</div>
        </PeelableSticker>
      )}
    </div>
  );
}
