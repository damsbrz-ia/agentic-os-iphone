import type { Dot, Link } from "./mapData";
export type Camera = {
  yaw: number;
  pitch: number;
  scale: number;
  x: number;
  y: number;
};
export function project(nodes: Dot[], cam: Camera, flat: boolean) {
  const { yaw, pitch, scale } = cam;
  return nodes
    .map((d) => {
      const x = d.x * Math.cos(yaw) - d.z * Math.sin(yaw),
        z = d.x * Math.sin(yaw) + d.z * Math.cos(yaw);
      const depth = flat ? 0 : z * Math.cos(pitch) + d.y * Math.sin(pitch);
      const zoom = (scale * 550) / (550 - depth);
      return {
        ...d,
        x: 180 + cam.x + (flat ? d.x : x) * zoom,
        y:
          180 +
          cam.y +
          (flat ? d.y : d.y * Math.cos(pitch) - z * Math.sin(pitch)) * zoom,
        r: d.r * Math.min(2, Math.max(0.7, zoom)),
        z: depth,
      };
    })
    .sort((a, b) => a.z - b.z);
}
// CPU projection is shared with picking and SVG. Two draw calls for the graph.
export function gpu(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    depth: false,
  });
  if (!gl) throw Error("WebGL");
  const program = gl.createProgram()!;
  for (const [type, src] of [
    [
      gl.VERTEX_SHADER,
      `attribute vec3 p;attribute vec4 color; varying vec4 tint;
 void main(){gl_Position=vec4(p.x/180.-1.,1.-p.y/180.,0.,1.); gl_PointSize=p.z;tint=color;}`,
    ],
    [
      gl.FRAGMENT_SHADER,
      `precision mediump float;varying vec4 tint; uniform bool dotMode;
 void main(){if(!dotMode){gl_FragColor=tint;return;}
 vec2 v=gl_PointCoord*2.-1.;float d=length(v);
 float a=1.-smoothstep(.26,.35,d)+.45*exp(-4.*d*d);
 gl_FragColor=vec4(mix(tint.rgb,vec3(1.),.78*(1.-smoothstep(0.,.32,length(v+vec2(.09,.1))))),min(a,1.));}`,
    ],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error("Shader");
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [name, n, offset] of [
    ["p", 3, 0],
    ["color", 4, 12],
  ] as const) {
    const index = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, n, gl.FLOAT, false, 28, offset);
  }
  const mode = gl.getUniformLocation(program, "dotMode");
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  );
  return {
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
    draw(nodes: Dot[], edges: Link[], selected: string) {
      const points = new Map(nodes.map((d) => [d.id, d]));
      const values: number[] = [];
      function vertex(d: Dot, color: string, a: number, r = 1) {
        const c = parseInt(color.slice(1), 16);
        values.push(
          d.x,
          d.y,
          r,
          (c >> 16) / 255,
          ((c >> 8) & 255) / 255,
          (c & 255) / 255,
          a,
        );
      }
      for (const e of edges) {
        const active = e.a === selected || e.b === selected;
        for (const id of [e.a, e.b])
          vertex(
            points.get(id)!,
            active ? "#ffe5ab" : "#ffd7dc",
            active ? 0.95 : 0.33,
          );
      }
      for (const d of nodes)
        vertex(
          d,
          d.id === selected ? "#ffffff" : d.color,
          Math.min(1, 0.92 + d.z / 450),
          (d.r * 6 * canvas.width) / 360,
        );
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.DYNAMIC_DRAW);
      gl.uniform1i(mode, 0);
      gl.drawArrays(gl.LINES, 0, edges.length * 2);
      gl.uniform1i(mode, 1);
      gl.drawArrays(gl.POINTS, edges.length * 2, nodes.length);
      if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR)
        throw Error("Contexte perdu");
    },
  };
}
