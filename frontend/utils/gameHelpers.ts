export function getPerformanceLevel(score: number, totalQuestions: number) {
  const percentage = Math.round((score / totalQuestions) * 100);
  
  if (percentage >= 90) return { level: 'Excellent', color: 'text-green-500' };
  if (percentage >= 75) return { level: 'Great', color: 'text-blue-500' };
  if (percentage >= 50) return { level: 'Good', color: 'text-yellow-500' };
  return { level: 'Keep Practicing', color: 'text-orange-500' };
}

export function formatGameType(gameType: string): string {
  return gameType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
}

export function formatDifficulty(difficulty: string): string {
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}

export function calculateLevel(xp: number): number {
  return Math.floor(xp / 100);
}

export function getXPProgress(xp: number): { current: number; next: number; percentage: number } {
  const currentLevelXP = xp % 100;
  return {
    current: currentLevelXP,
    next: 100,
    percentage: (currentLevelXP / 100) * 100
  };
}
