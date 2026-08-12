export function secondsBetween(start, end = Date.now()) {
  if (!start) return 0;
  const startMs = new Date(start).getTime();
  const endMs = end instanceof Date ? end.getTime() : Number(end);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return 0;
  return Math.max(0, Math.floor((endMs - startMs) / 1000));
}

export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  const parts = [minutes.toString().padStart(2, "0"), remainingSeconds.toString().padStart(2, "0")];
  if (hours > 0) parts.unshift(hours.toString().padStart(2, "0"));
  return parts.join(":");
}
