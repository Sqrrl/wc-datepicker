import {
  addDays,
  addMonths,
  getDaysOfMonth,
  getFirstOfMonth,
  getFirstOfWeek,
  getISODateString,
  getLastOfMonth,
  getLastOfWeek,
  getMonth,
  getMonths,
  getNextDay,
  getNextMonth,
  getNextYear,
  getPreviousDay,
  getPreviousMonth,
  getPreviousYear,
  getWeekDays,
  getYear,
  isDateInRange,
  isSameDay,
  subDays
} from './utils';

describe('format', () => {
  it('adds days to date', () => {
    expect(addDays(new Date('2022-01-01'), 1)).toEqual(new Date('2022-01-02'));
    expect(addDays(new Date('2022-01-01'), 10)).toEqual(new Date('2022-01-11'));
    expect(addDays(new Date('2022-01-01'), 60)).toEqual(new Date('2022-03-02'));
    expect(addDays(new Date('2022-01-01'), 365)).toEqual(
      new Date('2023-01-01')
    );
    expect(addDays(new Date('2022-01-01'), -1)).toEqual(new Date('2021-12-31'));
  });

  it('adds months to date and keeps the day of month', () => {
    expect(addMonths(new Date('2026-11-16'), 1)).toEqual(
      new Date('2026-12-16')
    );
    expect(addMonths(new Date('2026-12-16'), 1)).toEqual(
      new Date('2027-01-16')
    );
    expect(addMonths(new Date('2026-01-16'), -1)).toEqual(
      new Date('2025-12-16')
    );
    expect(addMonths(new Date('2026-01-31'), 1)).toEqual(
      new Date('2026-02-28')
    );
    expect(addMonths(new Date('2028-01-31'), 1)).toEqual(
      new Date('2028-02-29')
    );
    expect(addMonths(new Date('2026-03-31'), -1)).toEqual(
      new Date('2026-02-28')
    );
    expect(addMonths(new Date('2028-02-29'), 12)).toEqual(
      new Date('2029-02-28')
    );
    expect(addMonths(new Date('2028-02-29'), -12)).toEqual(
      new Date('2027-02-28')
    );
  });

  it('returns first day of week', () => {
    expect(getFirstOfWeek(new Date('2026-04-08'), 0)).toEqual(new Date('2026-04-05'));
    expect(getFirstOfWeek(new Date('2026-04-08'), 1)).toEqual(new Date('2026-04-06'));
    expect(getFirstOfWeek(new Date('2026-04-08'), 2)).toEqual(new Date('2026-04-07'));
    expect(getFirstOfWeek(new Date('2026-04-08'), 3)).toEqual(new Date('2026-04-08'));
    expect(getFirstOfWeek(new Date('2026-04-08'), 4)).toEqual(new Date('2026-04-02'));
    expect(getFirstOfWeek(new Date('2026-04-08'), 5)).toEqual(new Date('2026-04-03'));
    expect(getFirstOfWeek(new Date('2026-04-08'), 6)).toEqual(new Date('2026-04-04'));
  })

  it('returns last day of week', () => {
    expect(getLastOfWeek(new Date('2026-04-08'), 0)).toEqual(new Date('2026-04-11'));
    expect(getLastOfWeek(new Date('2026-04-08'), 1)).toEqual(new Date('2026-04-12'));
    expect(getLastOfWeek(new Date('2026-04-08'), 2)).toEqual(new Date('2026-04-13'));
    expect(getLastOfWeek(new Date('2026-04-08'), 3)).toEqual(new Date('2026-04-14'));
    expect(getLastOfWeek(new Date('2026-04-08'), 4)).toEqual(new Date('2026-04-08'));
    expect(getLastOfWeek(new Date('2026-04-08'), 5)).toEqual(new Date('2026-04-09'));
    expect(getLastOfWeek(new Date('2026-04-08'), 6)).toEqual(new Date('2026-04-10'));
  })

  it('returns (padded) days of month', () => {
    const expected = new Array(31)
      .fill(undefined)
      .map(
        (_, index) => new Date(`2022-01-${String(index + 1).padStart(2, '0')}`)
      );

    expect(getDaysOfMonth(new Date('2022-01-01'))).toEqual(expected);

    expect(getDaysOfMonth(new Date('2022-01-01'), true, 3)).toEqual([
      new Date('2021-12-29'),
      new Date('2021-12-30'),
      new Date('2021-12-31'),
      ...expected,
      new Date('2022-02-01')
    ]);
  });

  it('returns first of month', () => {
    const expected = new Date('2022-01-01');

    expect(getFirstOfMonth(new Date('2022-01-01'))).toEqual(expected);
    expect(getFirstOfMonth(new Date('2022-01-20'))).toEqual(expected);
  });

  it('returns ISO date string', () => {
    expect(getISODateString(new Date('2022-01-01'))).toEqual('2022-01-01');
    expect(getISODateString(new Date('2022-01-20'))).toEqual('2022-01-20');
    expect(getISODateString('2022-01-20' as unknown as Date)).toEqual(
      undefined
    );
  });

  it('returns last of month', () => {
    const expected = new Date('2022-01-31');

    expect(getLastOfMonth(new Date('2022-01-01'))).toEqual(expected);
    expect(getLastOfMonth(new Date('2022-01-20'))).toEqual(expected);
    expect(getLastOfMonth(new Date('2022-01-31'))).toEqual(expected);
  });

  it('returns month', () => {
    expect(getMonth(new Date('2022-01-01'))).toEqual(1);
    expect(getMonth(new Date('2022-01-31'))).toEqual(1);
    expect(getMonth(new Date('2022-02-31'))).toEqual(3);
  });

  it('returns months labels', () => {
    const expected = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December'
    ];

    expect(getMonths('en-US')).toEqual(expected);
  });

  it('returns next day', () => {
    expect(getNextDay(new Date('2022-01-01'))).toEqual(new Date('2022-01-02'));
    expect(getNextDay(new Date('2022-01-31'))).toEqual(new Date('2022-02-01'));
    expect(getNextDay(new Date('2022-12-31'))).toEqual(new Date('2023-01-01'));
  });

  it('returns next month', () => {
    expect(getNextMonth(new Date('2022-01-01'))).toEqual(
      new Date('2022-02-01')
    );

    expect(getNextMonth(new Date('2022-12-20'))).toEqual(
      new Date('2023-01-01')
    );
  });

  it('returns next year', () => {
    expect(getNextYear(new Date('2022-01-01'))).toEqual(new Date('2023-01-01'));
    expect(getNextYear(new Date('2022-12-31'))).toEqual(new Date('2023-12-31'));
  });

  it('returns previous day', () => {
    expect(getPreviousDay(new Date('2022-01-01'))).toEqual(
      new Date('2021-12-31')
    );

    expect(getPreviousDay(new Date('2022-01-31'))).toEqual(
      new Date('2022-01-30')
    );
  });

  it('returns previous month', () => {
    expect(getPreviousMonth(new Date('2022-01-01'))).toEqual(
      new Date('2021-12-01')
    );

    expect(getPreviousMonth(new Date('2022-12-20'))).toEqual(
      new Date('2022-11-01')
    );
  });

  it('returns previous year', () => {
    expect(getPreviousYear(new Date('2022-01-01'))).toEqual(
      new Date('2021-01-01')
    );
    expect(getPreviousYear(new Date('2022-12-31'))).toEqual(
      new Date('2021-12-31')
    );
  });

  it('returns weekday labels with max 3 characters', () => {
    expect(getWeekDays(0, 'en-US')).toEqual([
      ['Sun', 'Sunday'],
      ['Mon', 'Monday'],
      ['Tue', 'Tuesday'],
      ['Wed', 'Wednesday'],
      ['Thu', 'Thursday'],
      ['Fri', 'Friday'],
      ['Sat', 'Saturday']
    ]);

    expect(getWeekDays(1, 'en-US')).toEqual([
      ['Mon', 'Monday'],
      ['Tue', 'Tuesday'],
      ['Wed', 'Wednesday'],
      ['Thu', 'Thursday'],
      ['Fri', 'Friday'],
      ['Sat', 'Saturday'],
      ['Sun', 'Sunday']
    ]);

    expect(getWeekDays(1, 'pt-PT')).toEqual([
      ['seg', 'segunda-feira'],
      ['ter', 'terça-feira'],
      ['qua', 'quarta-feira'],
      ['qui', 'quinta-feira'],
      ['sex', 'sexta-feira'],
      ['sáb', 'sábado'],
      ['dom', 'domingo']
    ]);
  });

  it('returns year', () => {
    expect(getYear(new Date('2022-01-01'))).toEqual(2022);
  });

  it('returns whether date is in range', () => {
    expect(
      isDateInRange(new Date('2022-01-01'), {
        from: new Date('2022-01-01'),
        to: new Date('2022-01-01')
      })
    ).toEqual(true);

    expect(
      isDateInRange(new Date('2022-01-01'), {
        from: new Date('2021-01-01'),
        to: new Date('2022-02-01')
      })
    ).toEqual(true);

    expect(
      isDateInRange(new Date('2022-01-01'), {
        from: new Date('2022-02-01'),
        to: new Date('2021-01-01')
      })
    ).toEqual(true);

    expect(
      isDateInRange(new Date('2022-01-01'), {
        from: new Date('2022-01-02'),
        to: new Date('2022-02-01')
      })
    ).toEqual(false);
  });

  it('returns wheather dates are same day', () => {
    expect(isSameDay(new Date('2022-01-01'), new Date('2022-01-01'))).toEqual(
      true
    );

    expect(isSameDay(new Date('2022-01-01'), new Date('2021-01-01'))).toEqual(
      false
    );

    expect(isSameDay(new Date('2022-01-02'), new Date('2022-01-01'))).toEqual(
      false
    );
  });

  it('subs days of date', () => {
    expect(subDays(new Date('2022-01-01'), 1)).toEqual(new Date('2021-12-31'));
    expect(subDays(new Date('2022-01-11'), 10)).toEqual(new Date('2022-01-01'));
    expect(subDays(new Date('2022-03-02'), 60)).toEqual(new Date('2022-01-01'));
    expect(subDays(new Date('2023-01-01'), 365)).toEqual(
      new Date('2022-01-01')
    );
    expect(subDays(new Date('2022-01-01'), -1)).toEqual(new Date('2022-01-02'));
  });
});
