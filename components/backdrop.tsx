"use client";

// Light stand-in for the shaders 201, 218 and 202, for phones and browsers without WebGPU. The full one is in lava.tsx.
import { useEffect, useRef } from "react";
import { LAVA, onLook, type Look } from "@/lib/look";

const FRAG = `precision highp float;
uniform vec2 uRes;uniform float uTime;uniform vec3 uColor;uniform vec3 uColor2;uniform float uInt;uniform float uMode;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float blob(vec2 p,float t){
  float a=atan(p.y,p.x),d=length(p);
  d+=.07*sin(a*2.+t)+.05*sin(a*3.-t*1.3)+.03*sin(a*5.+t*.7);
  return smoothstep(.56,.05,d);
}
void main(){
  vec2 r=vec2(uRes.x/uRes.y,1.),q=gl_FragCoord.xy/uRes.y;float t=uTime*.35,l=0.,l2=0.;
  bool phone=r.x<1.;
  if(uMode<.5)l=blob(q-vec2(r.x*.82,phone?.3:.42),t);
  else if(uMode<1.5){l=blob(q-vec2(r.x*.12,.2),t);l2=blob(q-vec2(r.x*.92,.72),4.-t);}
  else{
    float x=q.x/max(r.x,.8);
    l=smoothstep(.3,0.,abs(q.y-.36-.17*sin(x*4.+t)-.05*sin(x*7.-t*1.4)));
    l2=.7*smoothstep(.34,0.,abs(q.y-.5-.2*sin(x*3.-t*.8+2.)));
  }
  float k=(phone?.36:.7)*uInt*(1.-smoothstep(.66,.9,q.y))*smoothstep(0.,.45,q.y);
  float n=(h(gl_FragCoord.xy)-.5)*.02;
  l=clamp(l*k+n,0.,.85);l2=clamp(l2*k+n,0.,.85)*(1.-l);
  gl_FragColor=vec4(uColor*l+uColor2*l2,l+l2);
}`;
const MODES: Partial<Record<Look["effect"], number>> = { lava: 0, dvelavy: 1, vlny: 2 };

export function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(p, 0, "p");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
    gl.useProgram(p);
    const [res, time, color, color2, int, modeAt] = ["uRes", "uTime", "uColor", "uColor2", "uInt", "uMode"].map((n) => gl.getUniformLocation(p, n));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    let clock = 0, prev = 0, raf = 0, visible = true;

    function frame(now: number) {
      raf = 0;
      const root = document.documentElement;
      const scale = Math.min(devicePixelRatio || 1, 1.5) * 0.4; // soft light does not need full resolution
      const w = Math.max(1, Math.round(canvas.clientWidth * scale)), h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl!.viewport(0, 0, w, h);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
      const mode = MODES[root.dataset.effect as Look["effect"]];
      if (mode === undefined || root.dataset.gpu !== "off") return;
      clock += Math.min(0.05, (now - (prev || now)) / 1000);
      prev = now;
      const { a, x } = LAVA[root.dataset.theme as Look["theme"]];
      const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      gl!.uniform1f(modeAt, mode);
      gl!.uniform3fv(color2, rgb(x));
      gl!.uniform2f(res, w, h);
      gl!.uniform1f(time, still.matches ? 8 : clock);
      gl!.uniform3fv(color, rgb(a));
      gl!.uniform1f(int, root.dataset.theme === "bila" ? 0.4 : 0.75);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      // Sleep when nobody can see a change.
      if (visible && !document.hidden && !still.matches) raf = requestAnimationFrame(frame);
      else prev = 0;
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake();
    });
    const size = new ResizeObserver(wake);
    seen.observe(canvas);
    size.observe(canvas);
    document.addEventListener("visibilitychange", wake);
    const offLook = onLook(wake);
    wake();
    return () => {
      cancelAnimationFrame(raf);
      seen.disconnect();
      size.disconnect();
      document.removeEventListener("visibilitychange", wake);
      offLook();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-1 h-[min(100svh,860px)] w-full" />;
}
