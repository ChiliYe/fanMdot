import { Application, Container, Graphics } from "pixi.js";
import { useEffect, useRef, useState } from "react";

function PixiCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let initialized = false;
    let resizeObserver: ResizeObserver | undefined;
    const app = new Application();

    app
      .init({
        background: "#171a24",
        resizeTo: host,
        antialias: true,
      })
      .then(() => {
        if (disposed) {
          app.destroy(true, { children: true });
          return;
        }

        initialized = true;
        host.appendChild(app.canvas);

        const scene = new Container();
        const ring = new Graphics()
          .circle(0, 0, 72)
          .stroke({ color: 0x816bff, width: 2, alpha: 0.8 });
        const dot = new Graphics().circle(0, 0, 10).fill(0xb4a7ff);
        scene.addChild(ring, dot);
        app.stage.addChild(scene);

        const centerScene = () => {
          const x = host.clientWidth / 2;
          const y = host.clientHeight / 2;
          ring.position.set(x, y);
          dot.position.set(x, y);
        };

        centerScene();
        resizeObserver = new ResizeObserver(centerScene);
        resizeObserver.observe(host);
      })
      .catch((initializationError: unknown) => {
        if (!disposed) {
          setError(
            initializationError instanceof Error
              ? initializationError.message
              : "PixiJS 初始化失败",
          );
        }
      });

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      if (initialized) {
        app.destroy(true, { children: true });
      }
    };
  }, []);

  return (
    <section className="pixi-panel" aria-label="PixiJS 画布">
      <div className="pixi-toolbar">
        <span>PIXIJS</span>
        <span>WebGL / WebGPU</span>
      </div>
      <div className="pixi-canvas" ref={hostRef}>
        {error && <p className="pixi-error">PixiJS 初始化失败：{error}</p>}
      </div>
    </section>
  );
}

export default PixiCanvas;
