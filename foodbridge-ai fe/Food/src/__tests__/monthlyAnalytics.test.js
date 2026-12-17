import { describe, it, expect } from 'vitest';
import { buildMonthlyAnalytics, selectMonthData } from '../utils/monthlyAnalytics';

describe('monthly analytics aggregation', () => {
  it('groups donation records by month and filters the selected month', () => {
    const records = [
      { createdAt: '2026-01-03T10:00:00Z', quantityKg: 10, rating: 4.5 },
      { createdAt: '2026-01-15T10:00:00Z', quantityKg: 20, rating: 4.8 },
      { createdAt: '2026-02-05T10:00:00Z', quantityKg: 25, rating: 4.2 },
      { createdAt: '2026-02-20T10:00:00Z', quantityKg: 30, rating: 4.9 }
    ];

    const monthly = buildMonthlyAnalytics(records);

    expect(monthly).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ month: 'Jan', orderCount: 2, totalFoodKg: 30, averageRating: 4.65 }),
        expect.objectContaining({ month: 'Feb', orderCount: 2, totalFoodKg: 55, averageRating: 4.55 })
      ])
    );

    expect(selectMonthData(monthly, 'Feb')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ month: 'Feb', orderCount: 2, totalFoodKg: 55 })
      ])
    );
  });

  it('returns a weekly trend for a selected month instead of collapsing to a single point', () => {
    const records = [
      { createdAt: '2026-01-05T10:00:00Z', quantityKg: 10, rating: 4.5 },
      { createdAt: '2026-01-12T10:00:00Z', quantityKg: 20, rating: 4.7 },
      { createdAt: '2026-01-18T10:00:00Z', quantityKg: 30, rating: 4.8 },
      { createdAt: '2026-01-25T10:00:00Z', quantityKg: 40, rating: 4.9 },
      { createdAt: '2026-02-05T10:00:00Z', quantityKg: 50, rating: 4.1 }
    ];

    const monthDetail = selectMonthData(buildMonthlyAnalytics(records), 'Jan', records);

    expect(monthDetail.length).toBeGreaterThan(1);
    expect(monthDetail.every((entry) => entry.month === 'Jan')).toBe(true);
    expect(monthDetail.some((entry) => entry.orderCount >= 1)).toBe(true);
  });
});
