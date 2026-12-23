import { freeSlots, isOpen } from './hours';

const monday = [{ dayOfWeek: 1, startTime: '09:00', endTime: '10:00' }];
const at = (h: number, m = 0) => new Date(2030, 0, 7, h, m); // a Monday

describe('opening hours', () => {
  it('rejects a booking that ends after closing', () => {
    expect(isOpen(monday, at(9), at(9, 30))).toBe(true);
    expect(isOpen(monday, at(9, 45), at(10, 15))).toBe(false);
  });
  it('hides booked slots', () => {
    const busy = [{ date: at(9), endDate: at(9, 30) }];
    expect(freeSlots(monday, at(0), 30, busy, at(0))).toEqual([
      at(9, 30).toISOString(),
    ]);
  });
});
