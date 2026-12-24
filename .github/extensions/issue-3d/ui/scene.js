/* Issue in 3D. One function: IssueScene(element, { onSelect }) -> { update(board), view(name), stop() } */
(function () {
  const C = { ink: 0x0c0f1e, panel: 0x1c2242, line: 0x3a4380, text: 0xeef0fa, mint: 0x4be3ac, violet: 0xa394ff, coral: 0xff7e6b, amber: 0xffc857, sky: 0x7fd4ff, dim: 0x4a5386, orange: 0xf0883e, green: 0x3fb950 };
  const OWNER = { A: C.orange, B: C.green, You: C.coral };
  const PLACE = { rg: [0, 0, 0], logs: [-4.6, 0, -0.6], env: [1.9, 0, -0.4], app: [1.9, 0, -0.4] };
  const css = (n) => "#" + n.toString(16).padStart(6, "0");

  window.IssueScene = function (host, { onSelect = () => {}, labels = true, ratio = Math.min(devicePixelRatio, 2) } = {}) {
    const T = THREE, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(ratio);
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:none;cursor:grab";
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    host.appendChild(renderer.domElement);
    const layer = document.createElement("div");
    layer.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
    host.appendChild(layer);

    const scene = new T.Scene();
    scene.fog = new T.Fog(C.ink, 30, 62);
    const camera = new T.PerspectiveCamera(34, 1, 0.1, 120);
    scene.add(new T.HemisphereLight(0xb9c4ff, 0x141a35, 1.5));
    const sun = new T.DirectionalLight(0xffffff, 1.7); sun.position.set(7, 14, 9); scene.add(sun);

    const box = (w, h, d, color, o = {}) => new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, ...o }));
    const edges = (mesh, color, opacity = 1) => { const l = new T.LineSegments(new T.EdgesGeometry(mesh.geometry), new T.LineBasicMaterial({ color, transparent: true, opacity })); mesh.add(l); return l; };

    // ---- floor and snow
    const grid = new T.GridHelper(70, 50, 0x2b3260, 0x1a2046); grid.position.y = -0.62; scene.add(grid);
    const flakes = new T.BufferGeometry(), N = 420, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 34; pos[i * 3 + 1] = Math.random() * 15; pos[i * 3 + 2] = (Math.random() - 0.5) * 28; }
    flakes.setAttribute("position", new T.BufferAttribute(pos, 3));
    const dot = document.createElement("canvas"); dot.width = dot.height = 32;
    const dc = dot.getContext("2d"), gr = dc.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#fff0"); dc.fillStyle = gr; dc.fillRect(0, 0, 32, 32);
    scene.add(new T.Points(flakes, new T.PointsMaterial({ map: new T.CanvasTexture(dot), size: 0.16, transparent: true, opacity: 0.8, depthWrite: false })));

    // ---- one builder per kind of thing in the issue
    const things = new Map(); // id -> { group, parts, item, top }
    const pick = [];
    const solid = (mesh, line) => ({ mesh, line });

    function makeSlab() {
      const g = new T.Group(), m = box(14.4, 0.5, 8.6, 0x323b7d); m.position.y = -0.3; g.add(m);
      const lights = [];
      for (let i = 0; i < 44; i++) {
        const t = i / 44 * 46, [x, z] = t < 14.4 ? [t - 7.2, 4.3] : t < 23 ? [7.2, 4.3 - (t - 14.4)] : t < 37.4 ? [7.2 - (t - 23), -4.3] : [-7.2, -4.3 + (t - 37.4)];
        const b = new T.Mesh(new T.SphereGeometry(0.1, 12, 8), new T.MeshBasicMaterial({ color: C.dim })); b.position.set(x, -0.02, z); g.add(b); lights.push(b);
      }
      return { g, parts: [solid(m, edges(m, C.line))], top: [6.3, 0.5, -4.3], lights };
    }
    function makeLogs() {
      const g = new T.Group(), parts = [];
      for (let i = 0; i < 3; i++) {
        const m = new T.Mesh(new T.CylinderGeometry(1.25, 1.25, 0.72, 40), new T.MeshStandardMaterial({ color: C.sky, roughness: 0.45 }));
        m.position.y = 0.36 + i * 0.86; const l = new T.LineSegments(new T.EdgesGeometry(m.geometry, 40), new T.LineBasicMaterial({ color: C.sky, transparent: true })); m.add(l); g.add(m); parts.push(solid(m, l));
      }
      return { g, parts, top: [0, 3.2, 0] };
    }
    function makeEnv() {
      const g = new T.Group(), floor = box(6.6, 0.22, 5.6, C.violet); floor.position.y = 0.08; g.add(floor);
      const glass = box(6.6, 3.9, 5.6, C.violet, { transparent: true, opacity: 0.07, depthWrite: false }); glass.position.y = 2.1; g.add(glass);
      glass.userData.glass = true;
      return { g, parts: [solid(floor, edges(floor, C.violet)), solid(glass, edges(glass, C.violet))], top: [-2.4, 4.6, -2.8] };
    }
    function makeApp() {
      const g = new T.Group(), parts = [], body = box(3.9, 1.9, 1.9, C.mint); body.position.y = 1.2; g.add(body); parts.push(solid(body, edges(body, C.mint)));
      for (let i = -5; i <= 5; i++) { const r = box(0.12, 1.6, 2.02, C.mint); r.position.set(i * 0.33, 1.2, 0); g.add(r); parts.push(solid(r, null)); }
      const star = new T.Mesh(new T.OctahedronGeometry(0.42), new T.MeshStandardMaterial({ color: C.amber, emissive: C.amber, emissiveIntensity: 0.9 })); star.position.y = 2.75; star.visible = false; g.add(star);
      return { g, parts, top: [0, 3.35, 0], star };
    }
    function makeGate(i) {
      const g = new T.Group(), parts = [];
      for (const x of [-0.95, 0.95]) { const p = box(0.24, 2, 0.3, C.violet); p.position.set(x, 0.42, 0); g.add(p); parts.push(solid(p, edges(p, C.violet))); }
      const top = box(2.14, 0.26, 0.3, C.violet); top.position.y = 1.5; g.add(top); parts.push(solid(top, edges(top, C.violet)));
      g.position.set(-6.6 + i * 3.7, 0, 7.6); g.rotation.y = Math.PI / 2 * 0.55;
      return { g, parts, top: [0, 2.15, 0] };
    }
    function makeBlock(i) {
      const g = new T.Group(), m = box(1.7, 1.7, 1.7, C.sky); m.position.y = 0.9; g.add(m); g.position.set(-5.8 + i * 2.4, 0, 2.8);
      return { g, parts: [solid(m, edges(m, C.sky))], top: [0, 2.2, 0] };
    }

    // ---- the internet, its visitors, and the two agents
    const globe = new T.Mesh(new T.IcosahedronGeometry(1.35, 2), new T.MeshStandardMaterial({ color: 0x1f3a66, roughness: 0.6, flatShading: true })); globe.position.set(10.4, 1.5, 3.4);
    globe.add(new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(1.4, 1)), new T.LineBasicMaterial({ color: C.sky, transparent: true, opacity: 0.55 }))); scene.add(globe);
    const road = new T.QuadraticBezierCurve3(new T.Vector3(10.4, 1.6, 3.4), new T.Vector3(6.8, 5.2, 2.6), new T.Vector3(3.4, 1.5, 0.6));
    const roadLine = new T.Line(new T.BufferGeometry().setFromPoints(road.getPoints(40)), new T.LineBasicMaterial({ color: C.mint, transparent: true, opacity: 0.55 })); scene.add(roadLine);
    const visitors = Array.from({ length: 7 }, () => { const m = new T.Mesh(new T.SphereGeometry(0.15, 14, 10), new T.MeshBasicMaterial({ color: C.mint })); scene.add(m); return m; });

    const agents = {};
    for (const [name, x, z] of [["A", -1.8, -4.6], ["B", -9.6, 6.6]]) {
      // a small robot: the builder wears a helmet, the inspector carries a magnifier
      const g = new T.Group(), dark = new T.MeshBasicMaterial({ color: 0x1f2328 });
      const add = (geo, color, x, y, z, glow = 0.25) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: 0.5 })); m.position.set(x, y, z); g.add(m); return m; };
      add(new T.BoxGeometry(1.5, 1.2, 1.1), OWNER[name], 0, 0, 0);
      add(new T.BoxGeometry(1.12, 0.62, 0.08), 0xffffff, 0, 0.1, 0.56, 0.5);
      for (const ex of [-0.25, 0.25]) { const eye = new T.Mesh(new T.SphereGeometry(0.12, 14, 10), dark); eye.position.set(ex, 0.1, 0.6); g.add(eye); }
      const smile = new T.Mesh(new T.TorusGeometry(0.17, 0.035, 8, 16, Math.PI), dark); smile.rotation.z = Math.PI; smile.position.set(0, -0.34, 0.56); g.add(smile);
      for (const ex of [-0.84, 0.84]) add(new T.BoxGeometry(0.18, 0.42, 0.42), OWNER[name], ex, 0, 0);
      if (name === "A") { const hat = add(new T.SphereGeometry(0.72, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0xf2cc60, 0, 0.6, 0); hat.scale.set(1, 0.75, 0.85); add(new T.BoxGeometry(1.75, 0.12, 1.4), 0xf2cc60, 0, 0.62, 0.05); }
      else { add(new T.CylinderGeometry(0.03, 0.03, 0.4, 8), 0x57606a, 0, 0.78, 0); add(new T.SphereGeometry(0.13, 14, 10), OWNER[name], 0, 1, 0); add(new T.TorusGeometry(0.27, 0.06, 10, 24), 0xddf4ff, 0.95, 0.55, 0.4); add(new T.CylinderGeometry(0.05, 0.05, 0.42, 8), 0xddf4ff, 1.17, 0.2, 0.4).rotation.z = 0.6; }
      const beam = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()]), new T.LineBasicMaterial({ color: OWNER[name], transparent: true, opacity: 0.9 })); scene.add(beam);
      g.position.set(x, name === "A" ? 6.7 : 4.6, z); scene.add(g); agents[name] = { g, beam, base: g.position.clone() };
    }

    // ---- labels
    const tags = [];
    function tag(getPos, html, color, onClick) {
      const el = document.createElement(onClick ? "button" : "span");
      el.style.cssText = `position:absolute;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;font:600 var(--tag,13px)/1.25 "Instrument Sans","Segoe UI",sans-serif;color:#EEF0FA;background:#0C0F1Ee0;border:1px solid ${color};border-radius:8px;padding:.35em .65em;pointer-events:${onClick ? "auto" : "none"};cursor:pointer;text-align:left`;
      el.innerHTML = html; if (onClick) el.onclick = onClick; layer.appendChild(el);
      const t = { el, getPos }; tags.push(t); return t;
    }

    let board = null, built = "", links = [];
    function build() {
      for (const { group } of things.values()) scene.remove(group);
      things.clear(); pick.length = 0; tags.splice(0).forEach((t) => t.el.remove()); links.forEach((l) => scene.remove(l)); links = [];
      let gate = 0, extra = 0;
      for (const item of board.items) {
        const made = item.kind === "gate" ? makeGate(gate++) : item.id === "rg" ? makeSlab() : item.id === "logs" ? makeLogs() : item.id === "env" ? makeEnv() : item.id === "app" ? makeApp() : makeBlock(extra++);
        if (PLACE[item.id]) made.g.position.set(...PLACE[item.id]);
        made.g.traverse((o) => { if (o.isMesh) { o.userData.id = item.id; if (!o.userData.glass) pick.push(o); } });
        scene.add(made.g); const t = { ...made, group: made.g, item, bump: 0 }; things.set(item.id, t);
        if (labels) t.tag = tag(() => made.g.localToWorld(new T.Vector3(...made.top)), "", css(C.line), () => onSelect(item.id));
      }
      const from = things.get("env"), to = things.get("logs");
      if (from && to) { const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-3.35, 0.4, -0.6), new T.Vector3(-1.4, 0.4, -0.5)]), new T.LineDashedMaterial({ color: C.sky, dashSize: 0.2, gapSize: 0.14 })); l.computeLineDistances(); scene.add(l); links.push(l); }
      if (labels) {
        tag(() => globe.position.clone().add(new T.Vector3(0, 1.8, 0)), "Visitors", css(C.sky));
        for (const n of ["A", "B"]) tag(() => agents[n].g.position.clone().add(new T.Vector3(0, 1.5, 0)), n === "A" ? "Agent A · builder" : "Agent B · inspector", css(OWNER[n]));
      }
    }

    const WORD = { todo: "to do", building: "building", ready: "ready", live: "live", failed: "failed" };
    const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    function paint() {
      const done = board.items.filter((i) => i.status === "ready" || i.status === "live").length / board.items.length;
      for (const item of board.items) {
        const t = things.get(item.id); if (!t) continue;
        if (t.item.status !== item.status) t.bump = 1;
        t.item = item;
        const own = OWNER[item.owner] || C.sky, tone = item.status === "failed" ? C.coral : item.status === "building" ? C.amber : item.status === "todo" ? C.dim : null;
        for (const { mesh, line } of t.parts) {
          mesh.userData.tone ??= mesh.material.color.getHex();
          const m = mesh.material, base = mesh.userData.tone, glass = mesh.userData.glass, slab = item.id === "rg";
          m.color.setHex(tone && !slab ? tone : base);
          m.transparent = glass || item.status === "todo" || item.status === "building";
          m.opacity = glass ? (item.status === "todo" ? 0.03 : 0.09) : item.status === "todo" ? 0.16 : item.status === "building" ? 0.55 : 1;
          m.depthWrite = !m.transparent;
          m.emissive.setHex(item.status === "live" ? base : 0); m.emissiveIntensity = item.status === "live" ? 0.45 : 0;
          if (line) { line.material.color.setHex(board.selected === item.id ? C.text : slab ? C.line : tone && item.status !== "todo" ? tone : item.status === "todo" ? 0x7682c4 : 0xffffff); line.material.opacity = item.status === "todo" || board.selected === item.id ? 1 : 0.35; }
        }
        if (t.star) t.star.visible = item.status === "live";
        if (t.lights) t.lights.forEach((b, i) => b.material.color.setHex(i / t.lights.length < done ? [C.mint, C.coral, C.amber, C.violet][i % 4] : 0x2b3260));
        if (t.tag) {
          const col = item.status === "failed" ? C.coral : item.status === "building" ? C.amber : item.status === "todo" ? C.dim : C.mint;
          t.tag.el.innerHTML = `${esc(item.label)} <span style="color:${css(item.status === "todo" ? 0xa6adce : col)};font-weight:500">${WORD[item.status] || esc(item.status)}</span>`;
          t.tag.el.style.borderColor = board.selected === item.id ? "#EEF0FA" : css(col);
        }
      }
    }

    // ---- camera: drag to turn, wheel to zoom
    const cam = { yaw: 0.42, pitch: 0.52, dist: 31, tx: 0.9, ty: 2, tz: 1.8 }, goal = { ...cam };
    const VIEWS = { home: { yaw: 0.42, pitch: 0.52, dist: 31, tx: 0.9, ty: 2, tz: 1.8 }, top: { yaw: 0, pitch: 1.35, dist: 31, tx: 0.4, ty: 0, tz: 1.6 }, gates: { yaw: 0.05, pitch: 0.36, dist: 21, tx: -1, ty: 1.4, tz: 6 }, app: { yaw: 0.6, pitch: 0.4, dist: 21, tx: 2.6, ty: 1.5, tz: 0.2 } };
    let drag = null, touched = 0;
    const el = renderer.domElement;
    el.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; });
    el.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      goal.yaw -= dx * 0.006; goal.pitch = Math.min(1.45, Math.max(0.12, goal.pitch + dy * 0.005)); touched = performance.now();
    });
    el.addEventListener("pointerup", (e) => {
      el.style.cursor = "grab"; const click = drag && drag.moved < 5; drag = null; if (!click) return;
      const r = el.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
      const hit = ray.intersectObjects(pick, false)[0]; onSelect(hit ? hit.object.userData.id : null);
    });
    el.addEventListener("wheel", (e) => { e.preventDefault(); goal.dist = Math.min(52, Math.max(9, goal.dist * (1 + e.deltaY * 0.001))); touched = performance.now(); }, { passive: false });

    let W = 0, H = 0, raf = 0, last = performance.now(), prevSel = null;
    function frame(now, once) {
      const dt = Math.min(0.05, (now - last) / 1000), t = now / 1000; last = now;
      const w = host.clientWidth, h = host.clientHeight;
      if (w && h) {
        if (w !== W || h !== H) { W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
        const k = once ? 1 : 1 - Math.exp(-dt * 5);
        for (const p in cam) cam[p] += (goal[p] - cam[p]) * k;
        const sway = still || now - touched < 6000 ? 0 : Math.sin(t * 0.25) * 0.09, fit = Math.max(1, 1.45 / camera.aspect);
        const y = cam.yaw + sway, d = cam.dist * fit;
        camera.position.set(cam.tx + Math.sin(y) * Math.cos(cam.pitch) * d, cam.ty + Math.sin(cam.pitch) * d, cam.tz + Math.cos(y) * Math.cos(cam.pitch) * d);
        camera.lookAt(cam.tx, cam.ty, cam.tz);
        scene.fog.near = d + 6; scene.fog.far = d + 40;

        if (!still) { for (let i = 0; i < N; i++) { pos[i * 3 + 1] -= dt * (0.5 + (i % 5) * 0.12); pos[i * 3] += Math.sin(t + i) * dt * 0.12; if (pos[i * 3 + 1] < -0.5) pos[i * 3 + 1] = 14; } flakes.attributes.position.needsUpdate = true; globe.rotation.y += dt * 0.2; }
        if (board) {
          const app = things.get("app"), open = board.traffic && app && app.item.status === "live";
          roadLine.visible = open; visitors.forEach((v, i) => { v.visible = open; if (open) v.position.copy(road.getPoint((t * 0.32 + i / visitors.length) % 1)); });
          for (const [id, th] of things) {
            th.bump = Math.max(0, th.bump - dt * 1.6);
            const s = 1 + Math.sin(th.bump * Math.PI) * (id === "rg" ? 0.01 : 0.12); th.group.scale.setScalar(s);
            if (th.item.status === "building" && id !== "rg") th.parts.forEach(({ mesh }) => { if (!mesh.userData.glass) mesh.material.opacity = 0.45 + Math.sin(t * 5) * 0.2; });
            if (th.star) th.star.rotation.y = t * 1.4;
          }
          for (const n in agents) {
            const a = agents[n], work = board.items.find((i) => i.owner === n && i.status === "building"), target = work && things.get(work.id);
            const p = target ? target.group.position.clone().add(new T.Vector3(work.kind === "gate" ? 0 : -1.4, work.kind === "gate" ? 4.6 : 7.1, work.kind === "gate" ? 0 : -1.6)) : a.base.clone();
            p.y += still ? 0 : Math.sin(t * 1.6 + (n === "B" ? 2 : 0)) * 0.22; a.g.position.lerp(p, once ? 1 : 1 - Math.exp(-dt * 2.4)); a.g.rotation.y = y; a.beam.visible = !!target;
            if (target) { const q = target.group.position.clone(); q.y += 1.6; a.beam.geometry.setFromPoints([a.g.position, q]); a.beam.material.opacity = 0.55 + Math.sin(t * 9) * 0.35; }
          }
        }
        renderer.render(scene, camera);
        for (const tg of tags) { const v = tg.getPos().project(camera); tg.el.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H).toFixed(1)}px)`; tg.el.style.visibility = v.z < 1 ? "visible" : "hidden"; }
      }
      if (!once) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    const api = {
      update(next) {
        board = structuredClone(next);
        const shape = JSON.stringify(board.items.map((i) => [i.id, i.kind]));
        if (shape !== built) { built = shape; build(); }
        paint();
        if (board.selected !== prevSel) { prevSel = board.selected; const i = board.items.find((x) => x.id === prevSel); if (i) api.view(i.kind === "gate" ? "gates" : i.id === "rg" ? "home" : "app"); }
      },
      view(name) { Object.assign(goal, VIEWS[name] || VIEWS.home); touched = performance.now(); },
      still() { cancelAnimationFrame(raf); frame(performance.now(), true); },
      play() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); },
      stop() { cancelAnimationFrame(raf); },
    };
    return api;
  };
})();
