import { useEffect, useRef } from "react";
import { FRAGMENT, FieldKind, KINDS, VERTEX, monthHeights, yearTexture } from "@/lib/fields";
import type { Stats } from "@/lib/stats";

interface Props {
  kind: FieldKind;
  /** Three colours, each as red, green, blue from 0 to 255. */
  inks: number[][];
  stats: Stats;
  /** Draw one frame and stop, for people who ask for less motion. */
  still?: boolean;
  /** Hold the picture where it is until this is false again. */
  paused?: boolean;
}

/** A moving backdrop, drawn on the graphics card so it stays smooth. */
export default function LiveField({ kind, inks, stats, still = false, paused = false }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const held = useRef(paused);
  held.current = paused;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl || gl.isContextLost()) {
      canvas.style.display = "none";
      return;
    }

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    gl.uniform1i(uniform("kind"), KINDS.indexOf(kind));
    inks.slice(0, 3).forEach((ink, i) => gl.uniform3f(uniform(`ink${i}`), ink[0] / 255, ink[1] / 255, ink[2] / 255));
    gl.uniform1fv(uniform("months"), new Float32Array(monthHeights(stats)));
    gl.uniform1f(uniform("rays"), Math.max(9, Math.min(28, stats.longestStreak || 9)));

    const year = yearTexture(stats);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, year.width, year.height, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, year.data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(uniform("cal"), 0);

    const size = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(canvas.clientWidth * scale));
      const h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uniform("res"), w, h);
    };

    let frame = 0;
    let last = performance.now();
    let played = 0; // seconds of motion shown so far, which stops counting while held
    const draw = (now: number) => {
      size();
      if (!held.current) played += (now - last) / 1000;
      last = now;
      gl.uniform1f(uniform("t"), still ? 3 : played);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    // The context is left alone on cleanup: asking for it again returns the same one.
    return () => cancelAnimationFrame(frame);
  }, [kind, inks, stats, still]);

  return <canvas ref={ref} />;
}
