import { env, pipeline } from '@xenova/transformers';

let embedder: Awaited<ReturnType<typeof pipeline>> | null = null;

const MODEL_ID = 'Xenova/all-MiniLM-L6-v2';

function normalizeVector(vector: number[]): number[] {
  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vector.map((v) => v / norm);
}

function meanPool(sequence: number[][]): number[] {
  if (sequence.length === 0) return [];
  const dims = sequence[0].length;
  const sums = new Array(dims).fill(0);
  for (const token of sequence) {
    for (let i = 0; i < dims; i += 1) {
      sums[i] += token[i];
    }
  }
  return sums.map((v) => v / sequence.length);
}

export async function ensureEmbedder(): Promise<void> {
  if (embedder) return;
  env.allowLocalModels = false;
  env.allowRemoteModels = true;
  embedder = await pipeline('feature-extraction', MODEL_ID);
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  await ensureEmbedder();
  if (!embedder) return [];
  const outputs = await embedder(texts, { pooling: 'none', normalize: false });
  const data = outputs.data as number[][][];
  return data.map((sequence) => normalizeVector(meanPool(sequence)));
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0;
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) {
    sum += a[i] * b[i];
  }
  return sum;
}
