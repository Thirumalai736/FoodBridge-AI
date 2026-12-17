export function buildMonthlyAnalytics(records = []) {
  const monthMap = new Map();

  records.forEach((item) => {
    const date = item?.createdAt ? new Date(item.createdAt) : null;
    if (!date || Number.isNaN(date.getTime())) return;

    const monthIndex = date.getMonth();
    const year = date.getFullYear();
    const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(date);
    const key = `${year}-${monthIndex}`;

    if (!monthMap.has(key)) {
      monthMap.set(key, {
        month: monthLabel,
        monthIndex,
        year,
        orderCount: 0,
        totalFoodKg: 0,
        totalRating: 0,
        ratingCount: 0,
      });
    }

    const bucket = monthMap.get(key);
    bucket.orderCount += 1;
    bucket.totalFoodKg += Number(item.quantityKg || item.quantity || 0) || 0;

    const rating = Number(item.rating ?? item.appRating ?? item.averageRating ?? item.score ?? 0);
    if (Number.isFinite(rating) && rating > 0) {
      bucket.totalRating += rating;
      bucket.ratingCount += 1;
    }
  });

  return Array.from(monthMap.values())
    .map((entry) => ({
      ...entry,
      averageRating: entry.ratingCount > 0 ? Number((entry.totalRating / entry.ratingCount).toFixed(2)) : 0,
      totalFoodKg: Number(entry.totalFoodKg.toFixed(2)),
    }))
    .sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.monthIndex - b.monthIndex;
    });
}

export function selectMonthData(monthlyData = [], selectedMonth, rawRecords = []) {
  if (!selectedMonth || selectedMonth === 'All months') return monthlyData;

  const targetMonth = selectedMonth.trim();
  const monthIndex = new Intl.DateTimeFormat('en-US', { month: 'short' }).format(new Date(2026, 0, 1));
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const filteredByMonth = Array.isArray(rawRecords) && rawRecords.length > 0
    ? rawRecords.filter((item) => {
        const date = item?.createdAt ? new Date(item.createdAt) : null;
        if (!date || Number.isNaN(date.getTime())) return false;
        return monthNames[date.getMonth()] === targetMonth;
      })
    : [];

  if (filteredByMonth.length > 0) {
    const buckets = new Map();

    filteredByMonth.forEach((item) => {
      const date = new Date(item.createdAt);
      const weekNumber = Math.min(5, Math.max(1, Math.ceil(date.getDate() / 7)));
      const key = `${targetMonth}-W${weekNumber}`;

      if (!buckets.has(key)) {
        buckets.set(key, {
          month: targetMonth,
          week: weekNumber,
          label: `${targetMonth} W${weekNumber}`,
          orderCount: 0,
          totalFoodKg: 0,
          totalRating: 0,
          ratingCount: 0,
        });
      }

      const bucket = buckets.get(key);
      bucket.orderCount += 1;
      bucket.totalFoodKg += Number(item.quantityKg || item.quantity || 0) || 0;

      const rating = Number(item.rating ?? item.appRating ?? item.averageRating ?? item.score ?? 0);
      if (Number.isFinite(rating) && rating > 0) {
        bucket.totalRating += rating;
        bucket.ratingCount += 1;
      }
    });

    return Array.from(buckets.values())
      .map((entry) => ({
        ...entry,
        averageRating: entry.ratingCount > 0 ? Number((entry.totalRating / entry.ratingCount).toFixed(2)) : 0,
        totalFoodKg: Number(entry.totalFoodKg.toFixed(2)),
      }))
      .sort((a, b) => a.week - b.week);
  }

  return monthlyData.filter((item) => item.month === targetMonth);
}
