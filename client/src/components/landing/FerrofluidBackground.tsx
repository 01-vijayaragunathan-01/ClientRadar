// ─── FerrofluidBackground ─────────────────────────────────────────────────────
// Animated ferrofluid field rendered on a WebGL canvas.
//
// The look comes from iso-surface extraction rather than from drawing shapes:
// a domain-warped fBm field is evaluated per pixel, and only the thin band
// where that field crosses a threshold is lit. That band reads as the bright
// filament along the crest of a magnetic fluid, and because the warp drifts
// with time the filaments split, merge and whip around on their own.
//
// Deliberately dependency-free — raw WebGL, no three.js — and monochrome, so it
// sits inside the existing palette instead of alongside it.

import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

const VERTEX_SHADER = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

uniform vec2  uResolution;
uniform float uTime;
uniform float uIntensity;

// Cheap hash-based value noise. Good enough here because the domain warping
// below hides the lattice long before it becomes visible.
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 5; i++) {
    value += amplitude * noise(p);
    p *= 2.02;
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  // Aspect-corrected, origin-centred coordinates.
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;

  float t = uTime * 0.06;

  // Two rounds of domain warping. One is enough for organic movement; the
  // second is what produces the long, thin, whipping strands.
  vec2 q = vec2(
    fbm(uv * 1.5 + vec2(0.0, t)),
    fbm(uv * 1.5 + vec2(5.2, 1.3) - t * 0.7)
  );

  vec2 r = vec2(
    fbm(uv * 1.9 + 3.0 * q + vec2(1.7, 9.2) + t * 0.45),
    fbm(uv * 1.9 + 3.0 * q + vec2(8.3, 2.8) - t * 0.35)
  );

  float field = fbm(uv * 1.7 + 2.4 * r);

  // Light only the crossing of the iso-surface: a hard core for the filament
  // itself, and an exponential falloff so it bleeds light into the black.
  float d = abs(field - 0.5);

  float core = smoothstep(0.030, 0.0, d);
  float sheen = smoothstep(0.115, 0.0, d) * 0.30;
  float glow = exp(-d * 16.0) * 0.22;

  // A second, offset iso-level adds the paired highlight that makes the
  // strands read as rounded volumes rather than flat scribbles.
  float d2 = abs(field - 0.62);
  float core2 = smoothstep(0.016, 0.0, d2) * 0.55;

  float v = core + core2 + sheen + glow;

  // Fade toward the edges so the field dissolves instead of ending at a seam.
  float vignette = smoothstep(1.30, 0.20, length(uv * vec2(0.72, 1.0)));
  v *= vignette * uIntensity;

  gl_FragColor = vec4(vec3(v), 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Ferrofluid shader failed to compile:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

interface FerrofluidBackgroundProps {
  className?: string;
  /** Overall brightness of the fluid. */
  intensity?: number;
}

export function FerrofluidBackground({ className, intensity = 1 }: FerrofluidBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      // The field is regenerated every frame, so there is nothing worth keeping.
      preserveDrawingBuffer: false,
      powerPreference: 'low-power',
    });

    // No WebGL means no background — the section already has a solid colour
    // underneath, so there is nothing to fall back to.
    if (!gl) return;

    const vertexShader = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fragmentShader = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vertexShader || !fragmentShader) return;

    const program = gl.createProgram();
    if (!program) return;

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Ferrofluid program failed to link:', gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // One triangle large enough to cover the viewport — cheaper than a quad and
    // avoids the seam a two-triangle quad puts down the diagonal.
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const positionLocation = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const resolutionLocation = gl.getUniformLocation(program, 'uResolution');
    const timeLocation = gl.getUniformLocation(program, 'uTime');
    const intensityLocation = gl.getUniformLocation(program, 'uIntensity');

    gl.uniform1f(intensityLocation, intensity);

    const resize = () => {
      // Half resolution: the field is all soft gradients, so the detail lost is
      // invisible while the fragment count drops by three quarters.
      const scale = Math.min(window.devicePixelRatio || 1, 2) * 0.5;
      const width = Math.max(1, Math.floor(canvas.clientWidth * scale));
      const height = Math.max(1, Math.floor(canvas.clientHeight * scale));

      // Reallocating the drawing buffer is the expensive part, so only do it on
      // an actual size change.
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      // The viewport and resolution uniform are re-asserted every call, not
      // just on a size change. Uniforms belong to a program, and a remount
      // (StrictMode in development, HMR, or navigating back to this page)
      // builds a fresh program whose uniforms start unset — while the canvas
      // often already happens to be the right size. Guarding these behind the
      // size check leaves that new program rendering at resolution 0×0, which
      // is a uniformly black screen.
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
    };

    resize();
    window.addEventListener('resize', resize);

    const reduced = prefersReducedMotion();
    let frame = 0;
    let start = performance.now();

    const render = (now: number) => {
      resize();
      gl.uniform1f(timeLocation, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      frame = requestAnimationFrame(render);
    };

    if (reduced) {
      // Draw one still frame rather than nothing, so the hero is not a blank
      // rectangle for anyone who has asked for less motion.
      start = performance.now();
      gl.uniform1f(timeLocation, 12.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      frame = requestAnimationFrame(render);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);

      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);

      // Deliberately no WEBGL_lose_context here. A lost context is never handed
      // back by getContext(), so forcing it would leave the canvas permanently
      // black on the second mount — which StrictMode causes on every page load
      // in development, and a route change back to this page causes in
      // production. The context is released with the canvas element anyway.
    };
  }, [intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      // The canvas is decorative; nothing in it needs to be interactive.
      style={{ display: 'block', width: '100%', height: '100%' }}
    />
  );
}
