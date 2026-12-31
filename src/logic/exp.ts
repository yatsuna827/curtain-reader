export type ExpType = '60万' | '80万' | '100万' | '105万' | '125万' | '164万';

export const expAt = (type: ExpType, level: number): number => {
  if (level === 1) return 1;

  const cube = level ** 3;
  switch (type) {
    case '60万':
      if (level <= 50) return Math.floor((cube * (100 - level)) / 50);
      if (level <= 68) return Math.floor((cube * (150 - level)) / 100);
      if (level <= 98) return Math.floor((cube * Math.floor((1911 - 10 * level) / 3)) / 500);
      return Math.floor((cube * (160 - level)) / 100);
    case '80万':
      return Math.floor((4 * cube) / 5);
    case '100万':
      return cube;
    case '105万':
      return Math.floor((6 * cube) / 5) - 15 * level ** 2 + 100 * level - 140;
    case '125万':
      return Math.floor((5 * cube) / 4);
    case '164万':
      if (level <= 15) return Math.floor((cube * (Math.floor((level + 1) / 3) + 24)) / 50);
      if (level <= 36) return Math.floor((cube * (level + 14)) / 50);
      return Math.floor((cube * (Math.floor(level / 2) + 32)) / 50);

    default:
      throw new Error(`不明な経験値タイプ: ${type}`);
  }
};
