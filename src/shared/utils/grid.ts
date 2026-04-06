export type GridPosition = {
  x: number;
  y: number;
};

export const GRID_WIDTH = 8;
export const GRID_HEIGHT = 8;

export function tileKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

export function positionsEqual(a: GridPosition, b: GridPosition): boolean {
  return a.x === b.x && a.y === b.y;
}

export function manhattanDistance(a: GridPosition, b: GridPosition): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function isWithinBounds(position: GridPosition, width = GRID_WIDTH, height = GRID_HEIGHT): boolean {
  return position.x >= 0 && position.y >= 0 && position.x < width && position.y < height;
}

export function getOrthogonalNeighbors(position: GridPosition): GridPosition[] {
  return [
    { x: position.x + 1, y: position.y },
    { x: position.x - 1, y: position.y },
    { x: position.x, y: position.y + 1 },
    { x: position.x, y: position.y - 1 },
  ];
}

export function getReachableTiles(
  origin: GridPosition,
  movement: number,
  occupied: Set<string>,
  width = GRID_WIDTH,
  height = GRID_HEIGHT,
): Map<string, number> {
  const visited = new Map<string, number>();
  const queue: Array<{ position: GridPosition; distance: number }> = [{ position: origin, distance: 0 }];

  visited.set(tileKey(origin), 0);

  while (queue.length > 0) {
    const current = queue.shift();

    if (!current) {
      continue;
    }

    for (const neighbor of getOrthogonalNeighbors(current.position)) {
      if (!isWithinBounds(neighbor, width, height)) {
        continue;
      }

      const nextDistance = current.distance + 1;
      const neighborKey = tileKey(neighbor);

      if (nextDistance > movement || visited.has(neighborKey)) {
        continue;
      }

      if (occupied.has(neighborKey) && !positionsEqual(neighbor, origin)) {
        continue;
      }

      visited.set(neighborKey, nextDistance);
      queue.push({ position: neighbor, distance: nextDistance });
    }
  }

  return visited;
}
