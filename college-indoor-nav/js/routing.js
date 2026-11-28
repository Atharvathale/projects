/**
 * Fast shortest-path routing (Min-Heap Dijkstra) across corridors, stairs, and lifts.
 * Produces per-floor SVG polyline points and human-friendly turn-by-turn steps.
 */

class MinHeap {
  constructor() {
    this.items = [];
  }

  push(node) {
    this.items.push(node);
    let idx = this.items.length - 1;
    while (idx > 0) {
      const parent = (idx - 1) >> 1;
      if (this.items[parent].cost <= this.items[idx].cost) break;
      [this.items[parent], this.items[idx]] = [this.items[idx], this.items[parent]];
      idx = parent;
    }
  }

  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length > 0) {
      this.items[0] = last;
      let idx = 0;
      const len = this.items.length;
      while (true) {
        const left = idx * 2 + 1;
        const right = left + 1;
        let smallest = idx;
        if (left < len && this.items[left].cost < this.items[smallest].cost) smallest = left;
        if (right < len && this.items[right].cost < this.items[smallest].cost) smallest = right;
        if (smallest === idx) break;
        [this.items[idx], this.items[smallest]] = [this.items[smallest], this.items[idx]];
        idx = smallest;
      }
    }
    return top;
  }

  get size() {
    return this.items.length;
  }
}

function getEdgeCost(edge, prevEdgeKind, mode) {
  if (edge.kind === "stairs") {
    return mode === "lift" ? Infinity : edge.weight;
  }
  if (edge.kind === "lift") {
    if (mode === "stairs") return Infinity;
    const boardingPenalty = prevEdgeKind === "lift" ? 0 : 240;
    return edge.weight + boardingPenalty;
  }
  return edge.weight;
}

/**
 * Finds the shortest path from startId to endId using a Min-Heap priority queue.
 */
function findShortestRoute(startId, endId, mode = "any") {
  const { nodes, edges } = COLLEGE_DATA.graph;
  if (!nodes[startId] || !nodes[endId]) return null;

  if (startId === endId) {
    const node = nodes[startId];
    return {
      nodeIds: [startId],
      floors: [node.floor],
      segmentsByFloor: { [node.floor]: [{ x: node.x, y: node.y }] },
      steps: [{ text: `You are already at ${node.label}.`, floor: node.floor, headingDeg: null }],
      distanceMeters: 0,
      estimatedSteps: 0,
      estimatedSeconds: 0
    };
  }

  const dist = { [startId]: 0 };
  const prev = {};
  const prevKind = {};
  const visited = new Set();
  const heap = new MinHeap();
  heap.push({ id: startId, cost: 0 });

  while (heap.size > 0) {
    const { id: current, cost: currentCost } = heap.pop();
    if (visited.has(current)) continue;
    if (current === endId) break;
    visited.add(current);

    const neighbors = edges[current] || [];
    for (let i = 0; i < neighbors.length; i += 1) {
      const edge = neighbors[i];
      if (visited.has(edge.to)) continue;
      const stepCost = getEdgeCost(edge, prevKind[current], mode);
      if (!Number.isFinite(stepCost)) continue;

      const candidate = currentCost + stepCost;
      if (candidate < (dist[edge.to] ?? Infinity)) {
        dist[edge.to] = candidate;
        prev[edge.to] = current;
        prevKind[edge.to] = edge.kind;
        heap.push({ id: edge.to, cost: candidate });
      }
    }
  }

  if (!Number.isFinite(dist[endId])) return null;

  const nodeIds = [];
  let cursor = endId;
  while (cursor !== undefined) {
    nodeIds.unshift(cursor);
    cursor = prev[cursor];
  }

  return buildRouteDetails(nodeIds, nodes);
}

/**
 * Finds the nearest location matching a category ("washroom" or "lift") from startId.
 */
function findNearestByCategory(startId, targetCategory, mode = "any") {
  const { nodes, edges } = COLLEGE_DATA.graph;
  if (!nodes[startId]) return null;

  const targets = new Set();
  if (targetCategory === "lift") {
    Object.values(nodes).forEach((n) => {
      if (n.type === "lift") targets.add(n.id);
    });
  } else {
    COLLEGE_DATA.floors.forEach((fl) => {
      fl.rooms.forEach((rm) => {
        if (rm.category === targetCategory) targets.add(rm.id);
      });
    });
  }

  const dist = { [startId]: 0 };
  const prevKind = {};
  const visited = new Set();
  const heap = new MinHeap();
  heap.push({ id: startId, cost: 0 });

  while (heap.size > 0) {
    const { id: current, cost: currentCost } = heap.pop();
    if (visited.has(current)) continue;
    if (targets.has(current) && current !== startId) return current;
    visited.add(current);

    const neighbors = edges[current] || [];
    for (let i = 0; i < neighbors.length; i += 1) {
      const edge = neighbors[i];
      if (visited.has(edge.to)) continue;
      const stepCost = getEdgeCost(edge, prevKind[current], mode);
      if (!Number.isFinite(stepCost)) continue;
      const candidate = currentCost + stepCost;
      if (candidate < (dist[edge.to] ?? Infinity)) {
        dist[edge.to] = candidate;
        prevKind[edge.to] = edge.kind;
        heap.push({ id: edge.to, cost: candidate });
      }
    }
  }
  return null;
}

function buildRouteDetails(nodeIds, nodes) {
  const segmentsByFloor = {};
  const floors = [];
  let totalWalkUnits = 0;
  let stairFloors = 0;
  let liftFloors = 0;
  let usedLift = false;

  for (let i = 0; i < nodeIds.length; i += 1) {
    const node = nodes[nodeIds[i]];
    if (!segmentsByFloor[node.floor]) {
      segmentsByFloor[node.floor] = [];
      floors.push(node.floor);
    }
    segmentsByFloor[node.floor].push({ x: node.x, y: node.y, id: node.id });

    if (i > 0) {
      const prevNode = nodes[nodeIds[i - 1]];
      if (prevNode.floor === node.floor) {
        totalWalkUnits += Math.hypot(node.x - prevNode.x, node.y - prevNode.y);
      } else if (node.type === "lift") {
        liftFloors += 1;
        usedLift = true;
      } else {
        stairFloors += 1;
      }
    }
  }

  const steps = generateDirections(nodeIds, nodes);
  const distanceMeters = Math.round(totalWalkUnits / MAP_CONFIG.unitsPerMeter);
  const estimatedSteps = Math.max(1, Math.round(distanceMeters / MAP_CONFIG.stepLengthMeters));
  const liftSeconds = usedLift ? 10 + liftFloors * 4 : 0;
  const stairSeconds = stairFloors * 14;
  const estimatedSeconds = Math.round(
    distanceMeters / MAP_CONFIG.walkingSpeedMps + liftSeconds + stairSeconds
  );

  return {
    nodeIds,
    floors,
    segmentsByFloor,
    steps,
    distanceMeters,
    estimatedSteps,
    estimatedSeconds
  };
}

function getCardinalInfo(dx, dy) {
  const rad = Math.atan2(dx, -dy);
  const deg = (rad * 180 / Math.PI + 360) % 360;
  const dirs = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"];
  const idx = Math.round(deg / 45) % 8;
  return { deg: Math.round(deg), label: dirs[idx] };
}

function generateDirections(nodeIds, nodes) {
  const steps = [];
  const startNode = nodes[nodeIds[0]];
  const endNode = nodes[nodeIds[nodeIds.length - 1]];

  steps.push({
    floor: startNode.floor,
    headingDeg: null,
    text: `Start at ${startNode.label}.`
  });

  let i = 0;
  while (i < nodeIds.length - 1) {
    const curr = nodes[nodeIds[i]];
    const next = nodes[nodeIds[i + 1]];

    if (curr.floor !== next.floor) {
      const fromFloor = curr.floor;
      const modeName = curr.type === "lift" ? "Lift" : "Stairs";
      let j = i + 1;
      while (j + 1 < nodeIds.length && nodes[nodeIds[j]].floor !== nodes[nodeIds[j + 1]].floor) {
        j += 1;
      }
      const toFloor = nodes[nodeIds[j]].floor;
      const directionWord = toFloor > fromFloor ? "up" : "down";
      const connectorLabel = curr.label.replace(/\s*\(Floor \d+\)/, "");

      steps.push({
        floor: fromFloor,
        headingDeg: null,
        text: `Take the ${connectorLabel} ${directionWord} from Floor ${fromFloor} to Floor ${toFloor} (${modeName}).`
      });
      i = j;
      continue;
    }

    const firstDx = next.x - curr.x;
    const firstDy = next.y - curr.y;
    const heading = getCardinalInfo(firstDx, firstDy);
    let legUnits = Math.hypot(firstDx, firstDy);
    let j = i + 1;

    while (j < nodeIds.length - 1) {
      const a = nodes[nodeIds[j]];
      const b = nodes[nodeIds[j + 1]];
      if (a.floor !== b.floor) break;

      const segDx = b.x - a.x;
      const segDy = b.y - a.y;
      const segLen = Math.hypot(segDx, segDy);
      if (segLen < 1) {
        j += 1;
        continue;
      }

      const nextHeading = getCardinalInfo(segDx, segDy);
      const angleDiff = Math.abs(((nextHeading.deg - heading.deg + 540) % 360) - 180);
      if (angleDiff > 35) break;

      legUnits += segLen;
      j += 1;
    }

    const legMeters = Math.max(1, Math.round(legUnits / MAP_CONFIG.unitsPerMeter));
    const target = nodes[nodeIds[j]];
    const targetName = target.label.replace(/\s*\(Floor \d+\)/, "");

    if (legUnits >= 15) {
      steps.push({
        floor: curr.floor,
        headingDeg: heading.deg,
        text: `Walk ${heading.label} (~${legMeters} m) toward ${targetName}.`
      });
    }

    i = j;
  }

  steps.push({
    floor: endNode.floor,
    headingDeg: null,
    text: `Arrive at ${endNode.label}.`
  });

  return steps;
}
