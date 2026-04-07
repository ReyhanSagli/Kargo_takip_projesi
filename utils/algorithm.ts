import { getDistance } from "./math";

export interface Point {
  id: string; // "START" for Central Distribution or Cargo ID
  lat: number;
  lng: number;
}

// İzmit Yürüyüş Yolu - Dağıtım Merkezi
export const COURIER_START_LAT = 40.7640;
export const COURIER_START_LNG = 29.9320;

/**
 * Gets the distance matrix between all points via OSRM Table API.
 * Returns null if OSRM is unreachable or there's an error.
 */
async function getOSRMTableMatrix(points: Point[]): Promise<number[][] | null> {
  // If points are > 100, OSRM public API will bounce it. Safe limit.
  if (points.length > 99) return null;

  try {
    const coordsStr = points.map(p => `${p.lng},${p.lat}`).join(";");
    const url = `https://router.project-osrm.org/table/v1/driving/${coordsStr}?annotations=duration`;
    
    // Set a very short timeout to avoid hanging the backend
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 sec timeout

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) return null;

    const data = await res.json();
    if (data.code === "Ok" && data.durations) {
      return data.durations;
    }
  } catch (err) {
    console.error("OSRM Table API Error (Fallback to Euclidean):", err);
  }
  return null;
}

/**
 * Calculates delivery order using Prim's algorithm for MST 
 * and building a path by traversing the MST.
 */
export async function calculateDeliveryOrder(points: Point[]): Promise<Point[]> {
  if (points.length <= 1) return points;

  const V = points.length;
  // Mesafe Matrisi oluşturuluyor
  let graph: number[][] = Array.from({ length: V }, () => Array(V).fill(0));

  console.log(`Calculating TSP for ${V} nodes. Attempting OSRM Distance Matrix...`);
  const osrmMatrix = await getOSRMTableMatrix(points);

  if (osrmMatrix) {
    console.log("OSRM Distance Matrix fetched successfully!");
    graph = osrmMatrix;
  } else {
    console.log("OSRM Table failed or bypassed. Using Euclidean Distance Fallback.");
    // Fallback to purely geometric distance if OSRM is down
    for (let i = 0; i < V; i++) {
        for (let j = 0; j < V; j++) {
        if (i !== j) {
            graph[i][j] = getDistance(points[i].lat, points[i].lng, points[j].lat, points[j].lng);
        }
        }
    }
  }

  // Prim algorithm implementation for Minimum Spanning Tree (MST)
  const parent: number[] = Array(V).fill(-1);
  const key: number[] = Array(V).fill(Infinity);
  const mstSet: boolean[] = Array(V).fill(false);

  // Root node is always points[0], which should be the Courier Start Point
  key[0] = 0;
  parent[0] = -1;

  for (let count = 0; count < V - 1; count++) {
    let min = Infinity;
    let minIndex = -1;

    for (let v = 0; v < V; v++) {
      if (mstSet[v] === false && key[v] < min) {
        min = key[v];
        minIndex = v;
      }
    }

    if (minIndex === -1) break;

    mstSet[minIndex] = true;

    for (let v = 0; v < V; v++) {
      if (
        graph[minIndex][v] !== null && 
        mstSet[v] === false && 
        graph[minIndex][v] < key[v]
      ) {
        parent[v] = minIndex;
        key[v] = graph[minIndex][v];
      }
    }
  }

  // Rota Sıralaması: Pre-order traversal over MST to generate sequential TSP path
  const treeAdj: Map<number, number[]> = new Map();
  for (let i = 1; i < V; i++) {
    const p = parent[i];
    if (p !== -1) {
      if (!treeAdj.has(p)) treeAdj.set(p, []);
      treeAdj.get(p)!.push(i);
    }
  }

  const visited = new Set<number>();
  const pathIndices: number[] = [];

  function dfs(curr: number) {
    visited.add(curr);
    pathIndices.push(curr);
    const children = treeAdj.get(curr) || [];
    for (const child of children) {
      if (!visited.has(child)) {
        dfs(child);
      }
    }
  }

  dfs(0);

  return pathIndices.map(i => points[i]);
}
