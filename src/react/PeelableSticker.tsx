import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import {
  createSticker,
  type StickerBackOptions,
  type StickerInstance,
  type StickerInteractionOptions,
  type StickerOptions,
  type StickerPoint,
  type StickerSoundOptions,
  type StickerState,
} from "../../lib/sticker-forge";
import { snapshotDomElement } from "../snapshot/dom-snapshot";

export interface PeelProgressDetail {
  amount: number;
  progress: number;
  origin?: StickerPoint;
  direction?: StickerPoint;
  willReset?: boolean;
}

export interface StickerReadyDetail {
  width: number;
  height: number;
  hasTransparency: boolean;
}

export interface StickerErrorDetail {
  message: string;
}

export interface PeelableStickerHandle {
  reset(): void;
  recapture(): Promise<void>;
  getState(): Readonly<StickerState>;
  getInstance(): StickerInstance | null;
}

type DivProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children" | "onError" | "onChange"
>;

export interface PeelableStickerProps extends DivProps {
  children: ReactNode;
  /** Explicitly refresh the DOM snapshot when this value changes. */
  snapshotKey?: string | number;
  options?: Omit<StickerOptions, "source">;
  interaction?: StickerInteractionOptions;
  back?: StickerBackOptions;
  sound?: StickerSoundOptions;
  pixelRatio?: number;
  ariaLabel?: string;
  peeled?: boolean;
  defaultPeeled?: boolean;
  onPeeledChange?: (peeled: boolean) => void;
  onReady?: (detail: StickerReadyDetail) => void;
  onPeelStart?: (detail: PeelProgressDetail) => void;
  onPeelChange?: (detail: PeelProgressDetail) => void;
  onPeelEnd?: (detail: PeelProgressDetail) => void;
  onPeelComplete?: () => void;
  onError?: (detail: StickerErrorDetail) => void;
}

const EMPTY_STATE: Readonly<StickerState> = {
  ready: false,
  dragging: false,
  progress: 0,
  grabPoint: null,
  pointer: null,
};

function mergeRendererOptions(
  props: Pick<
    PeelableStickerProps,
    "options" | "interaction" | "back" | "sound"
  >,
): Omit<StickerOptions, "source"> {
  const options = props.options ?? {};
  return {
    tilt: 0,
    wind: 0,
    ...options,
    outline: { width: 0, ...options.outline },
    peel: { release: "snap", ...options.peel },
    back: { ...options.back, ...props.back },
    sound: { enabled: false, ...options.sound, ...props.sound },
    interaction: { ...options.interaction, ...props.interaction },
    layout: { fit: "fill", ...options.layout },
  };
}

export const PeelableSticker = forwardRef<
  PeelableStickerHandle,
  PeelableStickerProps
>(function PeelableSticker(
  {
    children,
    snapshotKey,
    options,
    interaction,
    back,
    sound,
    pixelRatio,
    ariaLabel = "Peel sticker",
    peeled,
    defaultPeeled = false,
    onPeeledChange,
    onReady,
    onPeelStart,
    onPeelChange,
    onPeelEnd,
    onPeelComplete,
    onError,
    className,
    style,
    ...divProps
  },
  forwardedRef,
) {
  const captureRef = useRef<HTMLDivElement>(null);
  const rendererHostRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<StickerInstance | null>(null);
  const recaptureRef = useRef<() => Promise<void>>(async () => {});
  const pendingRecaptureRef = useRef(false);
  const ariaLabelRef = useRef(ariaLabel);
  const optionsRef = useRef(
    mergeRendererOptions({ options, interaction, back, sound }),
  );
  const callbacksRef = useRef({
    onReady,
    onPeelStart,
    onPeelChange,
    onPeelEnd,
    onPeelComplete,
    onError,
    onPeeledChange,
  });
  const [internalPeeled, setInternalPeeled] = useState(defaultPeeled);
  const [rendererReady, setRendererReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const isPeeled = peeled ?? internalPeeled;
  const optionsSignature = JSON.stringify(
    mergeRendererOptions({ options, interaction, back, sound }),
  );

  ariaLabelRef.current = ariaLabel;
  optionsRef.current = mergeRendererOptions({
    options,
    interaction,
    back,
    sound,
  });
  callbacksRef.current = {
    onReady,
    onPeelStart,
    onPeelChange,
    onPeelEnd,
    onPeelComplete,
    onError,
    onPeeledChange,
  };

  useEffect(() => {
    instanceRef.current?.setOptions(optionsRef.current);
    const canvas = rendererHostRef.current?.querySelector("canvas");
    if (canvas) canvas.setAttribute("aria-label", ariaLabel);
  }, [ariaLabel, optionsSignature]);

  useLayoutEffect(() => {
    if (isPeeled) return;
    const captureElement = captureRef.current;
    const rendererHost = rendererHostRef.current;
    if (!captureElement || !rendererHost) return;

    let disposed = false;
    let revision = 0;
    let resizeTimer: number | undefined;
    let previousWidth = 0;
    let previousHeight = 0;

    const reportError = (error: unknown) => {
      if (disposed) return;
      const message =
        error instanceof Error
          ? error.message
          : "Sticker Forge could not render this React component.";
      setFailed(true);
      setRendererReady(false);
      callbacksRef.current.onError?.({ message });
    };

    const recapture = async () => {
      if (disposed) return;
      const instance = instanceRef.current;
      if (instance?.getState().dragging) {
        pendingRecaptureRef.current = true;
        return;
      }
      const currentRevision = ++revision;
      try {
        const canvas = await snapshotDomElement(captureElement, {
          pixelRatio,
        });
        if (disposed || currentRevision !== revision) return;
        const source = {
          type: "canvas" as const,
          canvas,
          name: "react-cover",
        };
        if (instanceRef.current) {
          await instanceRef.current.setSource(source);
        } else {
          const created = await createSticker(rendererHost, {
            ...optionsRef.current,
            source,
          });
          if (disposed || currentRevision !== revision) {
            created.destroy();
            return;
          }
          instanceRef.current = created;
          const rendererCanvas = rendererHost.querySelector("canvas");
          rendererCanvas?.setAttribute("aria-label", ariaLabelRef.current);
        }
        if (disposed || currentRevision !== revision) return;
        setFailed(false);
        setRendererReady(true);
      } catch (error) {
        reportError(error);
      }
    };
    recaptureRef.current = recapture;

    const detail = <T,>(event: Event) =>
      (event as CustomEvent<T>).detail;
    const handleReady = (event: Event) => {
      callbacksRef.current.onReady?.(detail<StickerReadyDetail>(event));
    };
    const handlePeelStart = (event: Event) => {
      callbacksRef.current.onPeelStart?.(detail<PeelProgressDetail>(event));
    };
    const handlePeelChange = (event: Event) => {
      callbacksRef.current.onPeelChange?.(detail<PeelProgressDetail>(event));
    };
    const handlePeelEnd = (event: Event) => {
      callbacksRef.current.onPeelEnd?.(detail<PeelProgressDetail>(event));
      if (pendingRecaptureRef.current) {
        pendingRecaptureRef.current = false;
        void recapture();
      }
    };
    const handlePeelComplete = () => {
      if (peeled === undefined) setInternalPeeled(true);
      callbacksRef.current.onPeeledChange?.(true);
      callbacksRef.current.onPeelComplete?.();
    };
    const handleRendererError = (event: Event) => {
      reportError(
        new Error(detail<StickerErrorDetail>(event)?.message || "Render error"),
      );
    };

    const listeners: Array<[string, EventListener]> = [
      ["ready", handleReady],
      ["peelstart", handlePeelStart],
      ["peelchange", handlePeelChange],
      ["peelend", handlePeelEnd],
      ["peelcomplete", handlePeelComplete],
      ["error", handleRendererError],
    ];
    for (const [name, listener] of listeners) {
      rendererHost.addEventListener(name, listener);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const bounds = entries[0]?.contentRect;
      if (!bounds) return;
      if (
        Math.abs(bounds.width - previousWidth) < 1 &&
        Math.abs(bounds.height - previousHeight) < 1
      ) {
        return;
      }
      previousWidth = bounds.width;
      previousHeight = bounds.height;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => void recapture(), 120);
    });
    resizeObserver.observe(captureElement);
    void recapture();

    return () => {
      disposed = true;
      revision += 1;
      window.clearTimeout(resizeTimer);
      resizeObserver.disconnect();
      recaptureRef.current = async () => {};
      for (const [name, listener] of listeners) {
        rendererHost.removeEventListener(name, listener);
      }
      instanceRef.current?.destroy();
      instanceRef.current = null;
      setRendererReady(false);
    };
  }, [isPeeled, peeled, pixelRatio]);

  const firstSnapshotKey = useRef(snapshotKey);
  useEffect(() => {
    if (Object.is(firstSnapshotKey.current, snapshotKey)) return;
    firstSnapshotKey.current = snapshotKey;
    void recaptureRef.current();
  }, [snapshotKey]);

  useImperativeHandle(
    forwardedRef,
    () => ({
      reset() {
        if (peeled === undefined) setInternalPeeled(false);
        callbacksRef.current.onPeeledChange?.(false);
        instanceRef.current?.reset();
      },
      recapture() {
        return recaptureRef.current();
      },
      getState() {
        return instanceRef.current?.getState() ?? EMPTY_STATE;
      },
      getInstance() {
        return instanceRef.current;
      },
    }),
    [peeled],
  );

  if (isPeeled) return null;

  const rootStyle: CSSProperties = {
    position: "relative",
    display: "inline-grid",
    ...style,
  };

  return (
    <div {...divProps} className={className} style={rootStyle}>
      <div
        ref={captureRef}
        aria-hidden={rendererReady && !failed}
        style={{
          gridArea: "1 / 1",
          minWidth: 0,
          minHeight: 0,
          pointerEvents: "none",
          opacity: rendererReady && !failed ? 0 : 1,
          visibility: "visible",
        }}
      >
        {children}
      </div>
      <div
        ref={rendererHostRef}
        aria-hidden={!rendererReady || failed}
        style={{
          position: "absolute",
          inset: 0,
          opacity: rendererReady && !failed ? 1 : 0,
          pointerEvents: rendererReady && !failed ? "auto" : "none",
        }}
      />
    </div>
  );
});
