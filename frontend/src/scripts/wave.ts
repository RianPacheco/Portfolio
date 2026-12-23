// Letras que ondulam onde o ponteiro passa (ref.: rodapé do template "Michel"). [data-wave] em CADA palavra: só a palavra tocada se mexe.
// Só enquanto há movimento: o texto real fica transparente e um canvas WebGL desenha a foto dele com a distorção (lisa, sem emendas).
const PAD = 28;
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x+1.,1.-p.y)*.5;gl_Position=vec4(p,0.,1.);}';
const FS = `precision mediump float;varying vec2 v;uniform sampler2D t;uniform vec2 res,m;uniform float time,power,fs;
void main(){vec2 px=v*res,d=(px-m)/(fs*.7);float g=exp(-dot(d,d));
float dx=sin(px.y/fs*11.-time*6.)*fs*.085*g*power;
gl_FragColor=texture2D(t,(px-vec2(dx,0.))/res);}`;

export function initWave(el: HTMLElement) {
  const canvas = document.createElement('canvas'), art = document.createElement('canvas'), g = art.getContext('2d')!;
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const sh = gl.createShader(type)!; gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const uRes = u('res'), uM = u('m'), uTime = u('time'), uPower = u('power'), uFs = u('fs');

  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = `position:absolute;left:-${PAD}px;top:0;pointer-events:none;display:none`;
  el.style.position = 'relative'; el.append(canvas);
  let x = 0, y = 0, tx = 0, ty = 0, power = 0, target = 0, raf = 0, idle = 0;

  // fotografa as letras nas posições reais (cores e maiúsculas do CSS)
  const snapshot = () => {
    const box = el.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2), w = box.width + PAD * 2, h = box.height;
    for (const c of [art, canvas]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textBaseline = 'alphabetic';
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode as Text, cs = getComputedStyle(node.parentElement!), text = node.nodeValue!;
      g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.fillStyle = cs.color;
      for (let i = 0; i < text.length; i++) {
        if (!text[i].trim()) continue;
        range.setStart(node, i); range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect(), ch = cs.textTransform === 'uppercase' ? text[i].toUpperCase() : text[i];
        const m = g.measureText(ch), asc = m.fontBoundingBoxAscent ?? r.height * .8, desc = m.fontBoundingBoxDescent ?? r.height * .2;
        g.fillText(ch, r.left - box.left + PAD, r.top - box.top + (r.height - asc - desc) / 2 + asc);
      }
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
    gl.uniform2f(uRes, w, h); gl.uniform1f(uFs, parseFloat(getComputedStyle(el).fontSize));
  };

  const stop = () => { raf = 0; power = 0; canvas.style.display = 'none'; el.style.removeProperty('-webkit-text-fill-color'); };
  const frame = (now: number) => {
    if (now - idle > 220) target = 0; // ponteiro parado: a onda assenta
    power += (target - power) * (target ? .12 : .07);
    x += (tx - x) * .18; y += (ty - y) * .18; // o centro da onda segue o ponteiro com um pouco de atraso
    if (target === 0 && power < .01) { stop(); return; }
    gl.uniform2f(uM, x, y); gl.uniform1f(uTime, now / 1000); gl.uniform1f(uPower, power);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = requestAnimationFrame(frame);
  };

  el.addEventListener('pointermove', (e) => {
    const box = el.getBoundingClientRect();
    tx = e.clientX - box.left + PAD; ty = e.clientY - box.top; target = 1; idle = performance.now();
    if (raf || gl.isContextLost()) return;
    x = tx; y = ty; snapshot(); frame(idle); canvas.style.display = 'block'; el.style.setProperty('-webkit-text-fill-color', 'transparent');
  });
  el.addEventListener('pointerleave', () => { target = 0; });
  // sem GPU ou contexto perdido: volta o texto normal, nunca uma caixa em branco
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); stop(); canvas.remove(); });
}
