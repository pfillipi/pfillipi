/** The default workout in Løpeintervaller (src/data.ts in that repository), as time segments. */
type Zone = "w" | "b" | "g" | "y" | "r";
type Block = { run: number; rest: number; reps: number; last?: number; z: Zone; rz: Zone };

const blocks: Block[] = [
  { run: 120, rest: 60, reps: 5, z: "g", rz: "b" },
  { run: 90, rest: 45, reps: 5, z: "g", rz: "b" },
  { run: 60, rest: 30, reps: 5, last: 60, z: "y", rz: "b" },
  { run: 60, rest: 20, reps: 5, last: 60, z: "y", rz: "b" },
  { run: 45, rest: 10, reps: 5, last: 60, z: "r", rz: "b" },
  { run: 30, rest: 5, reps: 5, last: 60, z: "r", rz: "b" },
  { run: 240, rest: 0, reps: 1, z: "w", rz: "w" },
];

export const session = blocks.flatMap((b) =>
  Array.from({ length: b.reps }, (_, i) => [
    { zone: b.z, seconds: b.run },
    { zone: b.rz, seconds: i === b.reps - 1 ? (b.last ?? b.rest) : b.rest },
  ])
    .flat()
    .filter((s) => s.seconds > 0),
);

export const level: Record<Zone, number> = { w: 1, b: 2, g: 3, y: 4, r: 5 };
