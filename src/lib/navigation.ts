export const nextScreenIndex = (currentIndex: number, total: number): number => {
  if (total <= 0) {
    return 0;
  }

  return (currentIndex + 1) % total;
};

export const previousScreenIndex = (currentIndex: number, total: number): number => {
  if (total <= 0) {
    return 0;
  }

  return (currentIndex - 1 + total) % total;
};

export const plusPressCountFrom = (from: number, to: number, total: number): number => {
  if (total <= 0) {
    return 0;
  }

  return (to - from + total) % total;
};
