/**
 * Fast Cached Interactive SVG Floor Map Renderer.
 *
 * Caches each floor's base SVG geometry once so switching floors,
 * selecting rooms, zooming, and panning run in under 1ms at 60fps.
 */

const CATEGORY_COLORS = {
  classroom: { fill: "#f4dcc2", stroke: "#8a6d4b" },
  lab: { fill: "#e6d2b5", stroke: "#7c603c" },
  office: { fill: "#e2e8f0", stroke: "#475569" },
  facility: { fill: "#dbeafe", stroke: "#1d4ed8" },
  washroom: { fill: "#fae8ff", stroke: "#86198f" }
};

class FloorMapViewer {
  constructor(containerEl, onSelectLocation) {
    this.container = containerEl;
    this.onSelectLocation = onSelectLocation;
    this.scale = 1;
    this.panX = 0;
    this.panY = 0;
    this.isDragging = false;
    this.movedDistance = 0;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.svgEl = null;
    this.rafPending = false;
    this.floorCache = {};

    this.setupPanAndWheel();
  }

  setupPanAndWheel() {
    this.container.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      this.isDragging = true;
      this.movedDistance = 0;
      this.dragStartX = e.clientX - this.panX;
      this.dragStartY = e.clientY - this.panY;
      if (this.svgEl) this.svgEl.classList.remove("zoom-anim");
    });

    window.addEventListener("pointermove", (e) => {
      if (!this.isDragging) return;
      const nextX = e.clientX - this.dragStartX;
      const nextY = e.clientY - this.dragStartY;
      this.movedDistance += Math.hypot(nextX - this.panX, nextY - this.panY);
      this.panX = nextX;
      this.panY = nextY;
      this.scheduleTransform();
    });

    window.addEventListener("pointerup", () => {
      this.isDragging = false;
    });

    this.container.addEventListener("wheel", (e) => {
      e.preventDefault();
      if (this.svgEl) this.svgEl.classList.remove("zoom-anim");
      const delta = e.deltaY < 0 ? 0.18 : -0.18;
      this.setZoom(this.scale + delta, false);
    }, { passive: false });
  }

  setZoom(nextScale, animate = true) {
    this.scale = Math.min(3, Math.max(0.8, Number(nextScale.toFixed(2))));
    if (this.svgEl) {
      this.svgEl.classList.toggle("zoom-anim", animate);
    }
    this.scheduleTransform();
  }

  resetView() {
    this.scale = 1;
    this.panX = 0;
    this.panY = 0;
    if (this.svgEl) this.svgEl.classList.add("zoom-anim");
    this.scheduleTransform();
  }

  scheduleTransform() {
    if (this.rafPending) return;
    this.rafPending = true;
    requestAnimationFrame(() => {
      this.rafPending = false;
      this.applyTransform();
    });
  }

  applyTransform() {
    if (!this.svgEl) return;
    this.svgEl.style.transform = `translate3d(${this.panX}px, ${this.panY}px, 0) scale(${this.scale})`;
  }

  getOrBuildFloorCache(floorNumber) {
    if (this.floorCache[floorNumber]) return this.floorCache[floorNumber];

    const floor = COLLEGE_DATA.floors.find((f) => f.number === floorNumber);
    if (!floor) return null;

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${MAP_CONFIG.width} ${MAP_CONFIG.height}`);
    svg.setAttribute("class", "floor-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `${floor.name} indoor floor map`);

    const clickableRects = {};

    // 1. Fire Escape Balcony
    const b = SHARED_ZONES.balcony;
    svg.appendChild(this.el("rect", {
      x: b.x, y: b.y, width: b.w, height: b.h, rx: 10,
      fill: "#d9ead3", stroke: "#5b7a53", "stroke-width": 2.5
    }));
    svg.appendChild(this.el("rect", {
      x: b.innerX, y: b.innerY, width: b.innerW, height: b.innerH,
      fill: "#edf2f7", stroke: "#475569", "stroke-width": 2
    }));
    svg.appendChild(this.text(500, 41, "FIRE ESCAPE BALCONY", "balcony-label"));
    svg.appendChild(this.text(500, 588, "FIRE ESCAPE BALCONY", "balcony-label"));

    // 2. Corridors
    SHARED_ZONES.corridors.forEach((c) => {
      svg.appendChild(this.el("rect", {
        x: c.x, y: c.y, width: c.w, height: c.h,
        fill: "#d9ead3", stroke: "#94a3b8", "stroke-width": 1
      }));
      if (c.label) {
        const cx = c.x + c.w / 2;
        const cy = c.y + c.h / 2 + 4;
        const label = this.text(cx, cy, c.label, "corridor-label");
        if (c.vertical) label.setAttribute("transform", `rotate(-90 ${cx} ${cy})`);
        svg.appendChild(label);
      }
    });

    // 3. Open Shaft
    const sh = SHARED_ZONES.shaft;
    svg.appendChild(this.el("rect", {
      x: sh.x, y: sh.y, width: sh.w, height: sh.h,
      fill: "#f8fafc", stroke: "#475569", "stroke-width": 1.5
    }));
    svg.appendChild(this.el("line", {
      x1: sh.x, y1: sh.y, x2: sh.x + sh.w, y2: sh.y + sh.h,
      stroke: "#94a3b8", "stroke-width": 1.5
    }));
    svg.appendChild(this.el("line", {
      x1: sh.x + sh.w, y1: sh.y, x2: sh.x, y2: sh.y + sh.h,
      stroke: "#94a3b8", "stroke-width": 1.5
    }));

    // 4. Rooms
    floor.rooms.forEach((rm) => {
      const palette = CATEGORY_COLORS[rm.category] || CATEGORY_COLORS.classroom;
      const group = this.el("g", { class: "map-clickable" });
      const rect = this.el("rect", {
        x: rm.x, y: rm.y, width: rm.w, height: rm.h,
        fill: palette.fill, stroke: palette.stroke, "stroke-width": 1.6
      });
      group.appendChild(rect);

      clickableRects[rm.id] = {
        rect,
        defaultStroke: palette.stroke,
        x: rm.x,
        y: rm.y
      };

      const cx = rm.x + rm.w / 2;
      const cy = rm.y + rm.h / 2;
      const lines = this.wrapRoomLabel(rm.name, rm.w);
      const lineHeight = 13;
      const startY = cy - ((lines.length - 1) * lineHeight) / 2 + 4;

      lines.forEach((lineText, idx) => {
        const txt = this.text(cx, startY + idx * lineHeight, lineText, "room-label");
        if (rm.w < 75 || rm.h < 50) txt.setAttribute("font-size", "9");
        group.appendChild(txt);
      });

      group.appendChild(this.el("circle", {
        cx: rm.doorX, cy: rm.doorY, r: 3.5, fill: "#475569", opacity: 0.6
      }));

      group.addEventListener("click", () => {
        if (this.movedDistance > 6) return;
        this.onSelectLocation(rm.id);
      });

      svg.appendChild(group);
    });

    // 5. Staircases
    SHARED_ZONES.stairs.forEach((st) => {
      const id = `F${floorNumber}-${st.idKey}`;
      const group = this.el("g", { class: "map-clickable" });
      const rect = this.el("rect", {
        x: st.x, y: st.y, width: st.w, height: st.h,
        fill: "#cbd5e1", stroke: "#334155", "stroke-width": 1.6
      });
      group.appendChild(rect);
      clickableRects[id] = { rect, defaultStroke: "#334155", x: st.x, y: st.y };

      for (let s = 1; s < 6; s += 1) {
        const sx = st.x + (st.w / 6) * s;
        group.appendChild(this.el("line", {
          x1: sx, y1: st.y, x2: sx, y2: st.y + st.h,
          stroke: "#64748b", "stroke-width": 1
        }));
      }

      group.appendChild(this.text(st.x + st.w / 2, st.y + st.h / 2 + 4, "STAIRS", "connector-label"));
      group.addEventListener("click", () => {
        if (this.movedDistance > 6) return;
        this.onSelectLocation(id);
      });
      svg.appendChild(group);
    });

    // 6. Lifts
    SHARED_ZONES.lifts.forEach((lf) => {
      const id = `F${floorNumber}-${lf.idKey}`;
      const group = this.el("g", { class: "map-clickable" });
      const rect = this.el("rect", {
        x: lf.x, y: lf.y, width: lf.w, height: lf.h, rx: 4,
        fill: "#fef08a", stroke: "#a16207", "stroke-width": 1.6
      });
      group.appendChild(rect);
      clickableRects[id] = { rect, defaultStroke: "#a16207", x: lf.x, y: lf.y };

      group.appendChild(this.text(lf.x + lf.w / 2, lf.y + lf.h / 2 + 3.5, "LIFT", "lift-label"));
      group.addEventListener("click", () => {
        if (this.movedDistance > 6) return;
        this.onSelectLocation(id);
      });
      svg.appendChild(group);
    });

    // 7. Dynamic Overlay Layer (badges + route path)
    const overlay = this.el("g", { class: "dynamic-overlay" });
    svg.appendChild(overlay);

    const entry = { svg, clickableRects, overlay };
    this.floorCache[floorNumber] = entry;
    return entry;
  }

  render(floorNumber, state) {
    const cached = this.getOrBuildFloorCache(floorNumber);
    if (!cached) return;

    const { svg, clickableRects, overlay } = cached;

    // Reset & update room highlight strokes directly on cached rects
    Object.entries(clickableRects).forEach(([id, meta]) => {
      if (state.startId === id) {
        meta.rect.setAttribute("stroke", "#16a34a");
        meta.rect.setAttribute("stroke-width", "3.5");
      } else if (state.endId === id) {
        meta.rect.setAttribute("stroke", "#dc2626");
        meta.rect.setAttribute("stroke-width", "3.5");
      } else if (state.selectedId === id) {
        meta.rect.setAttribute("stroke", "#1d4ed8");
        meta.rect.setAttribute("stroke-width", "3");
      } else {
        meta.rect.setAttribute("stroke", meta.defaultStroke);
        meta.rect.setAttribute("stroke-width", "1.6");
      }
    });

    // Rebuild only the tiny overlay layer (badges + route polyline)
    overlay.innerHTML = "";

    [state.startId, state.endId].forEach((targetId, idx) => {
      if (!targetId || !clickableRects[targetId]) return;
      const meta = clickableRects[targetId];
      const badgeColor = idx === 0 ? "#16a34a" : "#dc2626";
      const badgeText = idx === 0 ? "START" : "DEST";
      overlay.appendChild(this.el("rect", {
        x: meta.x + 4, y: meta.y + 4, width: 38, height: 15, rx: 4, fill: badgeColor
      }));
      overlay.appendChild(this.text(meta.x + 23, meta.y + 15, badgeText, "badge-label"));
    });

    if (state.route && state.route.segmentsByFloor[floorNumber]) {
      const pts = state.route.segmentsByFloor[floorNumber];
      if (pts.length >= 2) {
        const pointStr = pts.map((p) => `${p.x},${p.y}`).join(" ");
        overlay.appendChild(this.el("polyline", {
          points: pointStr,
          fill: "none",
          stroke: "#ffffff",
          "stroke-width": 9,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          opacity: 0.85
        }));
        overlay.appendChild(this.el("polyline", {
          points: pointStr,
          fill: "none",
          stroke: "#2563eb",
          "stroke-width": 5,
          "stroke-dasharray": "10 6",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          class: "route-path-animated"
        }));
      }

      const firstPt = pts[0];
      const lastPt = pts[pts.length - 1];
      const startFloor = COLLEGE_DATA.graph.nodes[state.startId]?.floor;
      const endFloor = COLLEGE_DATA.graph.nodes[state.endId]?.floor;

      if (floorNumber === startFloor) {
        overlay.appendChild(this.el("circle", {
          cx: firstPt.x, cy: firstPt.y, r: 8, fill: "#16a34a", stroke: "#ffffff", "stroke-width": 2.5
        }));
      }

      if (floorNumber === endFloor) {
        overlay.appendChild(this.el("circle", {
          cx: lastPt.x, cy: lastPt.y, r: 8, fill: "#dc2626", stroke: "#ffffff", "stroke-width": 2.5
        }));
      } else {
        const nextFloorIdx = state.route.floors.indexOf(floorNumber) + 1;
        const nextFloor = state.route.floors[nextFloorIdx];
        if (nextFloor) {
          const arrow = nextFloor > floorNumber ? `▲ Go to F${nextFloor}` : `▼ Go to F${nextFloor}`;
          overlay.appendChild(this.el("rect", {
            x: lastPt.x - 42, y: lastPt.y - 26, width: 84, height: 20, rx: 6, fill: "#1e293b"
          }));
          overlay.appendChild(this.text(lastPt.x, lastPt.y - 12, arrow, "badge-label"));
        }
      }
    }

    if (this.svgEl !== svg) {
      this.container.innerHTML = "";
      this.container.appendChild(svg);
      this.svgEl = svg;
    }
    this.applyTransform();
  }

  wrapRoomLabel(text, boxWidth) {
    const maxChars = boxWidth < 80 ? 9 : boxWidth < 130 ? 13 : 18;
    const words = text.split(" ");
    const lines = [];
    let current = "";

    words.forEach((word) => {
      const test = current ? `${current} ${word}` : word;
      if (test.length > maxChars && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    });
    if (current) lines.push(current);
    return lines.slice(0, 3);
  }

  el(tag, attrs) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
    return node;
  }

  text(x, y, content, className) {
    const node = this.el("text", { x, y, class: className, "text-anchor": "middle" });
    node.textContent = content;
    return node;
  }
}
