import { newSpecPage, SpecPage } from '@stencil/core/testing';
import {
  getDaysOfMonth,
  getISODateString,
  getMonth,
  getWeekDays,
  getYear
} from '../../utils/utils';
import { WCDatepicker } from './wc-datepicker';

function getDisplayedDates(page: SpecPage) {
  return Array.from(
    page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
  ).map((el) => +(el.children[0] as HTMLElement).innerText);
}

function getSelectedMonth(page: SpecPage) {
  return +Array.from(
    page.root
      .querySelector<HTMLSelectElement>('.wc-datepicker__month-select')
      .querySelectorAll('option')
  )
    .find((option) => option.getAttribute('selected') === '')
    .getAttribute('value');
}

function getSelectedYear(page: SpecPage) {
  return +page.root.querySelector<HTMLInputElement>(
    '.wc-datepicker__year-select'
  ).value;
}

function getWeekdaysHeader(page: SpecPage) {
  return Array.from(
    page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__weekday')
  ).map((el) => el.innerText);
}

function triggerKeyDown(page: SpecPage, code: string, shiftKey = false) {
  page.root
    .querySelector('.wc-datepicker__calendar')
    .dispatchEvent(new KeyboardEvent('keydown', { code, shiftKey }));
}

function getCurrentDate(page: SpecPage) {
  return page.root
    .querySelector<HTMLTableCellElement>('.wc-datepicker__date--current')
    .getAttribute('data-date');
}

function renderDatepicker(attributes: string) {
  return newSpecPage({
    components: [WCDatepicker],
    html: `<wc-datepicker ${attributes}></wc-datepicker>`,
    language: 'en'
  });
}

async function clickButton(page: SpecPage, selector: string) {
  page.root.querySelector<HTMLButtonElement>(selector).click();
  await page.waitForChanges();
}

function isDisabledInFebruary(from: number, to: number) {
  return (date: Date) =>
    date.getMonth() === 1 && date.getDate() >= from && date.getDate() <= to;
}

async function pressPageKey(
  startDate: string,
  code: 'PageUp' | 'PageDown',
  {
    shiftKey = false,
    disableDate,
    attributes = ''
  }: {
    shiftKey?: boolean;
    disableDate?: (date: Date) => boolean;
    attributes?: string;
  } = {}
) {
  const page = await renderDatepicker(
    `start-date="${startDate}" ${attributes}`
  );

  if (disableDate) {
    page.root.disableDate = disableDate;
    await page.waitForChanges();
  }

  triggerKeyDown(page, code, shiftKey);
  await page.waitForChanges();

  return getCurrentDate(page);
}

describe('wc-datepicker', () => {
  it('initially shows the current month', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker></wc-datepicker>`,
      language: 'en'
    });

    const selectedMonth = getSelectedMonth(page);
    const selectedYear = getSelectedYear(page);
    const displayedDates = getDisplayedDates(page);

    expect(selectedMonth).toBe(getMonth(new Date()));
    expect(selectedYear).toBe(getYear(new Date()));

    expect(displayedDates).toEqual(
      getDaysOfMonth(new Date(), true, 7).map((date) => date.getDate())
    );
  });

  it('pads a four-week month only when fixed rows are enabled', async () => {
    const page = await renderDatepicker('start-date="2026-02-01"');
    expect(getDisplayedDates(page)).toHaveLength(28);

    page.root.setAttribute('fixed-rows', '');
    await page.waitForChanges();
    expect(page.root.querySelectorAll('tbody tr')).toHaveLength(6);
    expect(getDisplayedDates(page)).toHaveLength(42);
    expect(getDisplayedDates(page).slice(-14)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14
    ]);

    page.root.removeAttribute('fixed-rows');
    await page.waitForChanges();
    expect(getDisplayedDates(page)).toHaveLength(28);
  });

  it('keeps six rows across month changes and respects the date limits', async () => {
    const page = await renderDatepicker(
      'start-date="2026-05-01" first-day-of-week="1" fixed-rows max-date="2026-06-03"'
    );
    const dates = () => page.root.querySelectorAll('tbody [data-date]');

    expect(dates()).toHaveLength(42);
    expect(dates()[0].getAttribute('data-date')).toBe('2026-04-27');
    expect(dates()[41].getAttribute('data-date')).toBe('2026-06-07');
    expect(dates()[41].getAttribute('aria-disabled')).toBe('true');

    await clickButton(page, '.wc-datepicker__next-month-button');
    expect(dates()).toHaveLength(42);
    expect(dates()[0].getAttribute('data-date')).toBe('2026-06-01');
    expect(dates()[41].getAttribute('data-date')).toBe('2026-07-12');
  });

  it('shows no extra week when the month already spans six rows', async () => {
    const page = await renderDatepicker('start-date="2026-08-01" fixed-rows');
    expect(getDisplayedDates(page)).toHaveLength(42);
    expect(getDisplayedDates(page).slice(-5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('shows configured start date', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker></wc-datepicker>`,
      language: 'en'
    });

    page.root.startDate = new Date('1989-05-16');
    await page.waitForChanges();

    const selectedMonth = getSelectedMonth(page);
    const selectedYear = getSelectedYear(page);

    expect(selectedMonth).toBe(5);
    expect(selectedYear).toBe(1989);
  });

  it('shows weekday header', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker></wc-datepicker>`,
      language: 'en'
    });

    const weekdaysHeader1 = getWeekdaysHeader(page);

    expect(weekdaysHeader1).toEqual(
      getWeekDays(0, 'en-US').map((weekday) => weekday[0])
    );

    page.root.setAttribute('first-day-of-week', '1');
    await page.waitForChanges();

    const weekdaysHeader2 = getWeekdaysHeader(page);

    expect(weekdaysHeader2).toEqual(
      getWeekDays(1, 'en-US').map((weekday) => weekday[0])
    );

    page.root.setAttribute('locale', 'de-DE');
    await page.waitForChanges();

    const weekdaysHeader3 = getWeekdaysHeader(page);

    expect(weekdaysHeader3).toEqual(
      getWeekDays(1, 'de-DE').map((weekday) => weekday[0])
    );
  });

  it('fires selectDate events', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();

    page.root.startDate = new Date('2022-01-01');
    page.root.addEventListener('selectDate', spy);

    await page.waitForChanges();

    page.root
      .querySelector<HTMLTableCellElement>('.wc-datepicker__date')
      .click();

    triggerKeyDown(page, 'ArrowRight');
    triggerKeyDown(page, 'Space');

    triggerKeyDown(page, 'ArrowDown');
    triggerKeyDown(page, 'Enter');

    triggerKeyDown(page, 'ArrowUp');
    triggerKeyDown(page, 'Enter');

    triggerKeyDown(page, 'ArrowLeft');
    triggerKeyDown(page, 'Enter');

    expect(spy.mock.calls[0][0].detail).toEqual('2021-12-26');
    expect(spy.mock.calls[1][0].detail).toEqual('2021-12-27');
    expect(spy.mock.calls[2][0].detail).toEqual('2022-01-03');
    expect(spy.mock.calls[3][0].detail).toEqual('2021-12-27');
    expect(spy.mock.calls[4][0].detail).toEqual('2021-12-26');

    page.root.setAttribute('range', 'true');
    await page.waitForChanges();

    page.root
      .querySelector<HTMLTableCellElement>('.wc-datepicker__date')
      .click();

    triggerKeyDown(page, 'ArrowRight');
    triggerKeyDown(page, 'Space');

    expect(spy.mock.calls[5][0].detail).toEqual(undefined);
    expect(spy.mock.calls[6][0].detail).toEqual(['2021-11-28']);
    expect(spy.mock.calls[7][0].detail).toEqual(['2021-11-28', '2021-11-29']);

    page.root
      .querySelector<HTMLTableCellElement>('.wc-datepicker__date')
      .click();

    expect(spy.mock.calls[6][0].detail).toEqual(['2021-11-28']);
  });

  it('highlights current date with keyboard selection', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker></wc-datepicker>`,
      language: 'en'
    });

    page.root.startDate = new Date('2022-01-01');

    await page.waitForChanges();

    triggerKeyDown(page, 'ArrowRight');
    await page.waitForChanges();

    expect(
      page.root.querySelector('.wc-datepicker__date--current').children[0]
        .innerHTML
    ).toBe('2');

    triggerKeyDown(page, 'ArrowRight');
    await page.waitForChanges();

    expect(
      page.root.querySelector('.wc-datepicker__date--current').children[0]
        .innerHTML
    ).toBe('3');

    triggerKeyDown(page, 'ArrowDown');
    await page.waitForChanges();

    expect(
      page.root.querySelector('.wc-datepicker__date--current').children[0]
        .innerHTML
    ).toBe('10');

    triggerKeyDown(page, 'ArrowLeft');
    await page.waitForChanges();

    expect(
      page.root.querySelector('.wc-datepicker__date--current').children[0]
        .innerHTML
    ).toBe('9');

    triggerKeyDown(page, 'ArrowUp');
    await page.waitForChanges();

    expect(
      page.root.querySelector('.wc-datepicker__date--current').children[0]
        .innerHTML
    ).toBe('2');

    triggerKeyDown(page, 'End');
    await page.waitForChanges();

    expect(
      page.root.querySelector('.wc-datepicker__date--current').children[0]
        .innerHTML
    ).toBe('31');

    triggerKeyDown(page, 'Home');
    await page.waitForChanges();

    expect(
      page.root.querySelector('.wc-datepicker__date--current').children[0]
        .innerHTML
    ).toBe('1');

    triggerKeyDown(page, 'PageDown');
    await page.waitForChanges();

    expect(
      page.root.querySelector('.wc-datepicker__date--current').children[0]
        .innerHTML
    ).toBe('1');

    triggerKeyDown(page, 'PageUp');
    await page.waitForChanges();

    expect(
      page.root.querySelector('.wc-datepicker__date--current').children[0]
        .innerHTML
    ).toBe('1');
  });

  it('keeps the day of month when navigating months and years with page keys', async () => {
    expect(await pressPageKey('2026-01-31', 'PageDown')).toBe('2026-02-28');
    expect(await pressPageKey('2026-11-16', 'PageDown')).toBe('2026-12-16');
    expect(await pressPageKey('2026-03-31', 'PageUp')).toBe('2026-02-28');
    expect(await pressPageKey('2026-01-16', 'PageUp')).toBe('2025-12-16');
    const shiftKey = true;

    expect(await pressPageKey('2028-02-29', 'PageDown', { shiftKey })).toBe(
      '2029-02-28'
    );
    expect(await pressPageKey('2028-02-29', 'PageUp', { shiftKey })).toBe(
      '2027-02-28'
    );
  });

  it('moves to the closest available date in the target month with page keys', async () => {
    expect(
      await pressPageKey('2026-01-20', 'PageDown', {
        disableDate: isDisabledInFebruary(16, 28)
      })
    ).toBe('2026-02-15');
    expect(
      await pressPageKey('2026-01-20', 'PageDown', {
        disableDate: isDisabledInFebruary(1, 24)
      })
    ).toBe('2026-02-25');
    expect(
      await pressPageKey('2026-01-20', 'PageDown', {
        disableDate: isDisabledInFebruary(1, 28)
      })
    ).toBe('2026-01-20');
    expect(
      await pressPageKey('2026-01-20', 'PageUp', {
        disableDate: (date: Date) => getISODateString(date) === '2025-12-20'
      })
    ).toBe('2025-12-21');
  });

  it('keeps page key navigation within minDate and maxDate', async () => {
    const maxDate = 'max-date="2026-02-10"';
    const minDate = 'min-date="2026-02-25"';

    expect(
      await pressPageKey('2026-01-20', 'PageDown', { attributes: maxDate })
    ).toBe('2026-02-10');
    expect(
      await pressPageKey('2026-03-20', 'PageUp', { attributes: minDate })
    ).toBe('2026-02-25');
    expect(
      await pressPageKey('2026-02-05', 'PageDown', { attributes: maxDate })
    ).toBe('2026-02-05');
  });

  it('keeps the day of month when navigating with month and year buttons', async () => {
    const page = await renderDatepicker(
      'start-date="2028-01-31" show-year-stepper="true"'
    );

    await clickButton(page, '.wc-datepicker__next-month-button');
    expect(getCurrentDate(page)).toBe('2028-02-29');

    await clickButton(page, '.wc-datepicker__next-year-button');
    expect(getCurrentDate(page)).toBe('2029-02-28');

    await clickButton(page, '.wc-datepicker__previous-month-button');
    expect(getCurrentDate(page)).toBe('2029-01-28');

    await clickButton(page, '.wc-datepicker__previous-year-button');
    expect(getCurrentDate(page)).toBe('2028-01-28');
  });

  it('keeps month button navigation within minDate and maxDate', async () => {
    const maxPage = await renderDatepicker(
      'start-date="2026-01-20" max-date="2026-02-10"'
    );

    await clickButton(maxPage, '.wc-datepicker__next-month-button');
    expect(getCurrentDate(maxPage)).toBe('2026-02-10');

    const minPage = await renderDatepicker(
      'start-date="2026-03-20" min-date="2026-02-25"'
    );

    await clickButton(minPage, '.wc-datepicker__previous-month-button');
    expect(getCurrentDate(minPage)).toBe('2026-02-25');
  });

  it('moves to the closest available date with month button and month select', async () => {
    const buttonPage = await renderDatepicker('start-date="2026-01-20"');

    buttonPage.root.disableDate = isDisabledInFebruary(16, 28);
    await clickButton(buttonPage, '.wc-datepicker__next-month-button');
    expect(getCurrentDate(buttonPage)).toBe('2026-02-15');

    const selectPage = await renderDatepicker('start-date="2026-01-20"');
    const monthSelect = selectPage.root.querySelector<HTMLSelectElement>(
      '.wc-datepicker__month-select'
    );

    selectPage.root.disableDate = isDisabledInFebruary(1, 24);
    monthSelect.value = '2';
    monthSelect.dispatchEvent(new Event('change', { bubbles: true }));
    await selectPage.waitForChanges();
    expect(getCurrentDate(selectPage)).toBe('2026-02-25');
  });

  it('moves to the closest available date with year button and year input', async () => {
    const buttonPage = await renderDatepicker(
      'start-date="2027-02-20" show-year-stepper="true"'
    );

    buttonPage.root.disableDate = isDisabledInFebruary(16, 28);
    await clickButton(buttonPage, '.wc-datepicker__previous-year-button');
    expect(getCurrentDate(buttonPage)).toBe('2026-02-15');

    const inputPage = await renderDatepicker('start-date="2027-02-20"');
    const yearInput = inputPage.root.querySelector<HTMLInputElement>(
      '.wc-datepicker__year-select'
    );

    inputPage.root.disableDate = isDisabledInFebruary(1, 24);
    yearInput.value = '2026';
    yearInput.dispatchEvent(new Event('change', { bubbles: true }));
    await inputPage.waitForChanges();
    expect(getCurrentDate(inputPage)).toBe('2026-02-25');
  });

  it('still changes the month with buttons if all dates in it are disabled', async () => {
    const page = await renderDatepicker('start-date="2026-01-20"');

    page.root.disableDate = isDisabledInFebruary(1, 28);
    await clickButton(page, '.wc-datepicker__next-month-button');
    expect(getCurrentDate(page)).toBe('2026-02-20');
  });

  it('highlights current date with keyboard selection in navigate-weeks mode', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker navigate-weeks></wc-datepicker>`,
      language: 'en'
    });

    page.root.startDate = new Date('2026-04-08');

    await page.waitForChanges();

    triggerKeyDown(page, 'End');
    await page.waitForChanges();

    expect(
      page.root.querySelector('.wc-datepicker__date--current').children[0]
        .innerHTML
    ).toBe('11');

    triggerKeyDown(page, 'Home');
    await page.waitForChanges();

    expect(
      page.root.querySelector('.wc-datepicker__date--current').children[0]
        .innerHTML
    ).toBe('5');
  });

  it('resets value after range prop is changed', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();

    page.root.addEventListener('selectDate', spy);
    page.root.value = new Date('1989-05-16');

    page.root.setAttribute('range', 'true');

    expect(page.root.value).toBeUndefined();
    expect(spy.mock.calls[0][0].detail).toBeUndefined();
  });

  it('disables dates', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();

    page.root.addEventListener('selectDate', spy);
    page.root.setAttribute('start-date', '2022-01-01');
    page.root.disableDate = (date: Date) =>
      getISODateString(date) === '2022-01-01';

    await page.waitForChanges();

    const dateCell = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-01');

    dateCell.click();

    expect(dateCell.getAttribute('aria-disabled')).toBe('true');
    expect(spy).not.toHaveBeenCalled();
  });

  it('changes months', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-01"></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();
    page.root.addEventListener('changeMonth', spy);

    const monthSelect = page.root.querySelector<HTMLSelectElement>(
      '.wc-datepicker__month-select'
    );
    const previousMonthButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__previous-month-button'
    );

    const nextMonthButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__next-month-button'
    );

    monthSelect.value = '5';
    monthSelect.dispatchEvent(new Event('change'));

    await page.waitForChanges();

    expect(spy.mock.calls[0][0].detail).toEqual({
      month: 5,
      year: 2022,
      day: 1
    });

    previousMonthButton.click();
    await page.waitForChanges();

    expect(spy.mock.calls[1][0].detail).toEqual({
      month: 4,
      year: 2022,
      day: 1
    });

    nextMonthButton.click();
    await page.waitForChanges();

    expect(spy.mock.calls[2][0].detail).toEqual({
      month: 5,
      year: 2022,
      day: 1
    });
  });

  it('clamps date when switching month and date is no longer valid', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-31"></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();
    page.root.addEventListener('changeMonth', spy);

    const monthSelect = page.root.querySelector<HTMLSelectElement>(
      '.wc-datepicker__month-select'
    );

    expect(getSelectedMonth(page)).toBe(1);
    expect(getSelectedYear(page)).toBe(2022);

    monthSelect.value = '2';
    monthSelect.dispatchEvent(new Event('change'));
    await page.waitForChanges();

    expect(spy.mock.calls[0][0].detail).toEqual({
      month: 2,
      year: 2022,
      day: 28
    });
  });

  it('clamps date when switching year and date is no longer valid (leap years)', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2020-02-29"></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();
    page.root.addEventListener('changeMonth', spy);

    const yearSelect = page.root.querySelector<HTMLInputElement>(
      '.wc-datepicker__year-select'
    );

    yearSelect.value = '2021';
    yearSelect.dispatchEvent(new Event('change'));
    await page.waitForChanges();

    expect(spy.mock.calls[0][0].detail).toEqual({
      month: 2,
      year: 2021,
      day: 28
    });
  });

  it('changes year', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker show-year-stepper="true" start-date="2022-01-01"></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();
    page.root.addEventListener('changeMonth', spy);

    const yearSelect = page.root.querySelector<HTMLInputElement>(
      '.wc-datepicker__year-select'
    );

    const previousYearButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__previous-year-button'
    );

    const nextYearButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__next-year-button'
    );

    expect(yearSelect.value).toEqual('2022');

    yearSelect.value = '1989';
    yearSelect.dispatchEvent(new Event('change'));

    await page.waitForChanges();

    expect(spy.mock.calls[0][0].detail).toEqual({
      month: 1,
      year: 1989,
      day: 1
    });

    previousYearButton.click();
    await page.waitForChanges();

    expect(yearSelect.value).toEqual('1988');
    expect(spy.mock.calls[1][0].detail).toEqual({
      month: 1,
      year: 1988,
      day: 1
    });

    nextYearButton.click();
    await page.waitForChanges();

    expect(yearSelect.value).toEqual('1989');
    expect(spy.mock.calls[2][0].detail).toEqual({
      month: 1,
      year: 1989,
      day: 1
    });
  });

  it('jumps to current month', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker show-today-button="true" start-date="1989-01-01"></wc-datepicker>`,
      language: 'en'
    });

    const todayButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__today-button'
    );

    const today = new Date();

    const yearSelect = page.root.querySelector<HTMLInputElement>(
      '.wc-datepicker__year-select'
    );

    expect(yearSelect.value).toEqual('1989');

    todayButton.click();
    await page.waitForChanges();

    expect(yearSelect.value).toEqual(today.getFullYear().toString());
  });

  it('clears its value', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker show-clear-button="true" start-date="2022-01-01"></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();

    const clearButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__clear-button'
    );

    page.root.addEventListener('selectDate', spy);

    page.root
      .querySelector<HTMLTableCellElement>('.wc-datepicker__date')
      .click();

    expect(spy.mock.calls[0][0].detail).toBe('2021-12-26');

    clearButton.click();
    await page.waitForChanges();

    expect(spy.mock.calls[1][0].detail).toBe(undefined);
  });

  it('can be disabled', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker disabled></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();

    page.root.startDate = new Date('2022-01-01');
    page.root.addEventListener('selectDate', spy);
    page.root.addEventListener('changeMonth', spy);

    await page.waitForChanges();

    page.root
      .querySelector<HTMLTableCellElement>('.wc-datepicker__date')
      .click();

    triggerKeyDown(page, 'ArrowRight');
    triggerKeyDown(page, 'Space');

    expect(
      page.root.children[0].classList.contains('wc-datepicker--disabled')
    ).toBeTruthy();

    expect(spy).not.toHaveBeenCalled();
  });

  it('resets invalid years', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker></wc-datepicker>`,
      language: 'en'
    });

    const yearSelect = page.root.querySelector<HTMLInputElement>(
      '.wc-datepicker__year-select'
    );

    yearSelect.value = '100000';
    yearSelect.dispatchEvent(new Event('change'));

    await page.waitForChanges();

    expect(yearSelect.value).toBe('9999');

    yearSelect.value = '-1';
    yearSelect.dispatchEvent(new Event('change'));

    await page.waitForChanges();

    expect(yearSelect.value).toBe('0');
  });

  it('respects goToRangeStartOnSelect by jumping to start or end of range', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker range></wc-datepicker>`,
      language: 'en'
    });

    const jan1 = new Date('2022-01-01');
    const mar1 = new Date('2022-03-01');

    page.root.goToRangeStartOnSelect = true;
    page.root.value = [jan1, mar1];
    await page.waitForChanges();

    expect(getSelectedMonth(page)).toBe(1);
    expect(getSelectedYear(page)).toBe(2022);

    page.root.goToRangeStartOnSelect = false;
    page.root.value = [jan1, mar1];
    await page.waitForChanges();

    expect(getSelectedMonth(page)).toBe(3);
    expect(getSelectedYear(page)).toBe(2022);
  });

  it('handles mouse hover events for date cells', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker range start-date="2022-01-01"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const mockTarget = {
      closest: jest.fn().mockReturnValue({
        dataset: { date: '2022-01-05' }
      })
    };

    const component = page.rootInstance as WCDatepicker;
    const mockEvent = { target: mockTarget } as unknown as MouseEvent;

    component['onMouseEnter'](mockEvent);
    await page.waitForChanges();

    expect(component['hoveredDate']).toBeDefined();
    expect(component['hoveredDate'].toISOString()).toContain('2022-01-05');

    component['onMouseLeave']();
    await page.waitForChanges();

    expect(component['hoveredDate']).toBeUndefined();
  });

  it('ignores mouse events when disabled', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker disabled range start-date="2022-01-01"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const component = page.rootInstance as WCDatepicker;

    expect(component.disabled).toBe(true);

    const mockTarget = {
      closest: jest.fn().mockReturnValue({
        dataset: { date: '2022-01-05' }
      })
    };

    const mockEvent = { target: mockTarget } as unknown as MouseEvent;

    component['onMouseEnter'](mockEvent);
    await page.waitForChanges();

    expect(component['hoveredDate']).toBeUndefined();
  });

  it('updates current date on focus event', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-01"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const component = page.rootInstance as WCDatepicker;
    const initialCurrentDate = component['currentDate'];

    expect(initialCurrentDate.toISOString()).toContain('2022-01-01');

    const mockTarget = {
      dataset: { date: '2022-01-15' }
    };

    const mockEvent = { target: mockTarget } as unknown as FocusEvent;

    component['onFocus'](mockEvent);
    await page.waitForChanges();

    expect(component['currentDate']).toBeDefined();
    expect(component['currentDate'].toISOString()).toContain('2022-01-15');
  });

  it('disables dates before minDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-15" min-date="2022-01-10"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const jan5 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-05');

    const jan15 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-15');

    expect(jan5.getAttribute('aria-disabled')).toBe('true');
    expect(jan15.getAttribute('aria-disabled')).toBe('false');
  });

  it('disables dates after maxDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-15" max-date="2022-01-20"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const jan25 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-25');

    const jan15 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-15');

    expect(jan25.getAttribute('aria-disabled')).toBe('true');
    expect(jan15.getAttribute('aria-disabled')).toBe('false');
  });

  it('prevents selecting a date before minDate via click', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-15" min-date="2022-01-10"></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();
    page.root.addEventListener('selectDate', spy);

    await page.waitForChanges();

    const jan5 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-05');

    jan5.click();

    expect(spy).not.toHaveBeenCalled();
  });

  it('prevents selecting a date after maxDate via click', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-15" max-date="2022-01-20"></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();
    page.root.addEventListener('selectDate', spy);

    await page.waitForChanges();

    const jan25 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-25');

    jan25.click();

    expect(spy).not.toHaveBeenCalled();
  });

  it('prevents selecting an out-of-range date via keyboard', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-10" min-date="2022-01-10" max-date="2022-01-10"></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();
    page.root.addEventListener('selectDate', spy);

    await page.waitForChanges();

    triggerKeyDown(page, 'ArrowLeft');
    triggerKeyDown(page, 'Space');

    expect(spy).not.toHaveBeenCalled();

    triggerKeyDown(page, 'ArrowRight');
    triggerKeyDown(page, 'ArrowRight');
    triggerKeyDown(page, 'Enter');

    expect(spy).not.toHaveBeenCalled();
  });

  it('snaps currentDate forward to minDate when startDate is before minDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-01" min-date="2022-03-15"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    expect(getSelectedMonth(page)).toBe(3);
    expect(getSelectedYear(page)).toBe(2022);
  });

  it('snaps currentDate back to maxDate when startDate is after maxDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-06-01" max-date="2022-03-15"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    expect(getSelectedMonth(page)).toBe(3);
    expect(getSelectedYear(page)).toBe(2022);
  });

  it('snaps currentDate when minDate prop changes dynamically', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-15"></wc-datepicker>`,
      language: 'en'
    });

    expect(getSelectedMonth(page)).toBe(1);

    page.root.setAttribute('min-date', '2022-06-01');
    await page.waitForChanges();

    expect(getSelectedMonth(page)).toBe(6);
    expect(getSelectedYear(page)).toBe(2022);
  });

  it('snaps currentDate when maxDate prop changes dynamically', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-06-15"></wc-datepicker>`,
      language: 'en'
    });

    expect(getSelectedMonth(page)).toBe(6);

    page.root.setAttribute('max-date', '2022-03-01');
    await page.waitForChanges();

    expect(getSelectedMonth(page)).toBe(3);
    expect(getSelectedYear(page)).toBe(2022);
  });

  it('disables the previous month button when navigating would go below minDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-15" min-date="2022-01-01"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const previousMonthButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__previous-month-button'
    );

    expect(previousMonthButton.hasAttribute('disabled')).toBe(true);
  });

  it('does not disable the previous month button when previous month contains dates >= minDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-02-15" min-date="2022-01-20"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const previousMonthButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__previous-month-button'
    );

    expect(previousMonthButton.hasAttribute('disabled')).toBe(false);
  });

  it('disables the next month button when navigating would go above maxDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-15" max-date="2022-01-31"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const nextMonthButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__next-month-button'
    );

    expect(nextMonthButton.hasAttribute('disabled')).toBe(true);
  });

  it('does not disable the next month button when next month contains dates <= maxDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-15" max-date="2022-02-10"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const nextMonthButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__next-month-button'
    );

    expect(nextMonthButton.hasAttribute('disabled')).toBe(false);
  });

  it('works with both minDate and maxDate together', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-15" min-date="2022-01-10" max-date="2022-01-20"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const jan5 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-05');

    const jan15 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-15');

    const jan25 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-25');

    expect(jan5.getAttribute('aria-disabled')).toBe('true');
    expect(jan15.getAttribute('aria-disabled')).toBe('false');
    expect(jan25.getAttribute('aria-disabled')).toBe('true');

    const previousMonthButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__previous-month-button'
    );
    const nextMonthButton = page.root.querySelector<HTMLButtonElement>(
      '.wc-datepicker__next-month-button'
    );

    expect(previousMonthButton.hasAttribute('disabled')).toBe(true);
    expect(nextMonthButton.hasAttribute('disabled')).toBe(true);
  });

  it('allows selecting dates on the minDate and maxDate boundaries', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-15" min-date="2022-01-10" max-date="2022-01-20"></wc-datepicker>`,
      language: 'en'
    });

    const spy = jest.fn();
    page.root.addEventListener('selectDate', spy);

    await page.waitForChanges();

    const jan10 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-10');

    const jan20 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-20');

    expect(jan10.getAttribute('aria-disabled')).toBe('false');
    expect(jan20.getAttribute('aria-disabled')).toBe('false');

    jan10.click();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][0].detail).toBe('2022-01-10');

    jan20.click();
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy.mock.calls[1][0].detail).toBe('2022-01-20');
  });

  it('combines minDate/maxDate with the disableDate callback', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-01-15" min-date="2022-01-10" max-date="2022-01-20"></wc-datepicker>`,
      language: 'en'
    });

    page.root.disableDate = (date: Date) =>
      getISODateString(date) === '2022-01-15';

    await page.waitForChanges();

    const jan15 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-15');

    const jan9 = Array.from(
      page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
    ).find((el) => el.dataset.date === '2022-01-09');

    expect(jan15.getAttribute('aria-disabled')).toBe('true');
    expect(jan9.getAttribute('aria-disabled')).toBe('true');
  });

  it('disables month options entirely before minDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-03-15" min-date="2022-03-15"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const options = page.root
      .querySelector<HTMLSelectElement>('.wc-datepicker__month-select')
      .querySelectorAll('option');

    expect(options[0].hasAttribute('disabled')).toBe(true);
    expect(options[1].hasAttribute('disabled')).toBe(true);
    expect(options[2].hasAttribute('disabled')).toBe(false);
  });

  it('disables month options entirely after maxDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-03-15" max-date="2022-03-15"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const options = page.root
      .querySelector<HTMLSelectElement>('.wc-datepicker__month-select')
      .querySelectorAll('option');

    expect(options[2].hasAttribute('disabled')).toBe(false);
    expect(options[3].hasAttribute('disabled')).toBe(true);
    expect(options[11].hasAttribute('disabled')).toBe(true);
  });

  it('keeps month options enabled when the month partially overlaps min/max range', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-03-15" min-date="2022-03-15"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const options = page.root
      .querySelector<HTMLSelectElement>('.wc-datepicker__month-select')
      .querySelectorAll('option');

    expect(options[2].hasAttribute('disabled')).toBe(false);
  });

  it('enables all month options when minDate and maxDate are unset', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-06-15"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const options = page.root
      .querySelector<HTMLSelectElement>('.wc-datepicker__month-select')
      .querySelectorAll('option');

    options.forEach((option) => {
      expect(option.hasAttribute('disabled')).toBe(false);
    });
  });

  it('sets year input min/max from minDate and maxDate years', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-06-15" min-date="2021-03-01" max-date="2023-08-31"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const yearInput = page.root.querySelector<HTMLInputElement>(
      '.wc-datepicker__year-select'
    );

    expect(yearInput.getAttribute('min')).toBe('2021');
    expect(yearInput.getAttribute('max')).toBe('2023');
  });

  it('defaults year input min/max to 1 and 9999 without minDate/maxDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-06-15"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const yearInput = page.root.querySelector<HTMLInputElement>(
      '.wc-datepicker__year-select'
    );

    expect(yearInput.getAttribute('min')).toBe('1');
    expect(yearInput.getAttribute('max')).toBe('9999');
  });

  it('clamps typed year below minDate year and snaps currentDate to minDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-03-15" min-date="2022-03-15"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const yearInput = page.root.querySelector<HTMLInputElement>(
      '.wc-datepicker__year-select'
    );
    const component = page.rootInstance as WCDatepicker;

    yearInput.value = '2020';
    yearInput.dispatchEvent(new Event('change', { bubbles: true }));
    await page.waitForChanges();

    expect(yearInput.value).toBe('2022');
    expect(getSelectedMonth(page)).toBe(3);
    expect(component['currentDate'].getDate()).toBe(15);
  });

  it('clamps typed year above maxDate year and snaps currentDate to maxDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-03-15" max-date="2022-03-15"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const yearInput = page.root.querySelector<HTMLInputElement>(
      '.wc-datepicker__year-select'
    );
    const component = page.rootInstance as WCDatepicker;

    yearInput.value = '2025';
    yearInput.dispatchEvent(new Event('change', { bubbles: true }));
    await page.waitForChanges();

    expect(yearInput.value).toBe('2022');
    expect(getSelectedMonth(page)).toBe(3);
    expect(component['currentDate'].getDate()).toBe(15);
  });

  it('snaps currentDate to minDate when year is in range but month/day is before minDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-03-15" min-date="2022-03-15"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const yearInput = page.root.querySelector<HTMLInputElement>(
      '.wc-datepicker__year-select'
    );
    const component = page.rootInstance as WCDatepicker;

    component['currentDate'] = new Date(2022, 0, 15);
    await page.waitForChanges();

    yearInput.value = '2022';
    yearInput.dispatchEvent(new Event('change', { bubbles: true }));
    await page.waitForChanges();

    expect(getSelectedMonth(page)).toBe(3);
    expect(component['currentDate'].getDate()).toBe(15);
  });

  it('snaps currentDate to minDate when month select yields a date before minDate', async () => {
    const page = await newSpecPage({
      components: [WCDatepicker],
      html: `<wc-datepicker start-date="2022-03-15" min-date="2022-03-15"></wc-datepicker>`,
      language: 'en'
    });

    await page.waitForChanges();

    const monthSelect = page.root.querySelector<HTMLSelectElement>(
      '.wc-datepicker__month-select'
    );
    const component = page.rootInstance as WCDatepicker;

    monthSelect.value = '1';
    monthSelect.dispatchEvent(new Event('change', { bubbles: true }));
    await page.waitForChanges();

    expect(getSelectedMonth(page)).toBe(3);
    expect(component['currentDate'].getDate()).toBe(15);
  });

  describe('multi selection', () => {
    it('emits sorted ISO strings for non-consecutive dates', async () => {
      const page = await newSpecPage({
        components: [WCDatepicker],
        html: `<wc-datepicker selection-mode="multiple" start-date="2022-01-01"></wc-datepicker>`,
        language: 'en'
      });

      const spy = jest.fn();

      page.root.addEventListener('selectDate', spy);
      await page.waitForChanges();

      const jan3 = Array.from(
        page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
      ).find((el) => el.dataset.date === '2022-01-03');
      const jan10 = Array.from(
        page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
      ).find((el) => el.dataset.date === '2022-01-10');
      const jan1 = Array.from(
        page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
      ).find((el) => el.dataset.date === '2022-01-01');

      jan3.click();
      expect(spy.mock.calls[0][0].detail).toEqual(['2022-01-03']);

      jan10.click();
      expect(spy.mock.calls[1][0].detail).toEqual(['2022-01-03', '2022-01-10']);

      jan1.click();
      expect(spy.mock.calls[2][0].detail).toEqual([
        '2022-01-01',
        '2022-01-03',
        '2022-01-10'
      ]);
    });

    it('deselects when clicking a selected date and emits remaining dates sorted', async () => {
      const page = await newSpecPage({
        components: [WCDatepicker],
        html: `<wc-datepicker selection-mode="multiple" start-date="2022-01-01"></wc-datepicker>`,
        language: 'en'
      });

      const spy = jest.fn();

      page.root.addEventListener('selectDate', spy);
      await page.waitForChanges();

      const jan5 = Array.from(
        page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
      ).find((el) => el.dataset.date === '2022-01-05');
      const jan12 = Array.from(
        page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
      ).find((el) => el.dataset.date === '2022-01-12');

      jan12.click();
      jan5.click();
      expect(spy.mock.calls[1][0].detail).toEqual(['2022-01-05', '2022-01-12']);

      jan5.click();
      expect(spy.mock.calls[2][0].detail).toEqual(['2022-01-12']);
    });

    it('toggles selection with Space/Enter in multiple mode', async () => {
      const page = await newSpecPage({
        components: [WCDatepicker],
        html: `<wc-datepicker selection-mode="multiple" start-date="2022-01-01"></wc-datepicker>`,
        language: 'en'
      });

      const spy = jest.fn();

      page.root.addEventListener('selectDate', spy);
      await page.waitForChanges();

      page.root
        .querySelector<HTMLTableCellElement>('.wc-datepicker__date')
        .click();
      expect(spy.mock.calls[0][0].detail).toEqual(['2021-12-26']);

      triggerKeyDown(page, 'ArrowRight');
      triggerKeyDown(page, 'Space');
      expect(spy.mock.calls[1][0].detail).toEqual(['2021-12-26', '2021-12-27']);

      triggerKeyDown(page, 'Enter');
      expect(spy.mock.calls[2][0].detail).toEqual(['2021-12-26']);
    });

    it('sets aria-multiselectable and aria-selected in multiple mode', async () => {
      const page = await newSpecPage({
        components: [WCDatepicker],
        html: `<wc-datepicker selection-mode="multiple" start-date="2022-01-01"></wc-datepicker>`,
        language: 'en'
      });

      await page.waitForChanges();

      const calendar = page.root.querySelector('.wc-datepicker__calendar');
      expect(calendar.getAttribute('aria-multiselectable')).toBe('true');

      const jan4 = Array.from(
        page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
      ).find((el) => el.dataset.date === '2022-01-04');

      jan4.click();
      await page.waitForChanges();

      const jan4After = Array.from(
        page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
      ).find((el) => el.dataset.date === '2022-01-04');

      expect(jan4After.getAttribute('aria-selected')).toBe('true');
    });

    it('resets value when selectionMode changes', async () => {
      const page = await newSpecPage({
        components: [WCDatepicker],
        html: `<wc-datepicker selection-mode="multiple" start-date="2022-01-01"></wc-datepicker>`,
        language: 'en'
      });

      const spy = jest.fn();

      page.root.addEventListener('selectDate', spy);
      await page.waitForChanges();

      page.root
        .querySelector<HTMLTableCellElement>('.wc-datepicker__date')
        .click();

      expect(spy).toHaveBeenCalled();

      page.root.selectionMode = 'single';
      await page.waitForChanges();

      expect(page.root.value).toBeUndefined();
      expect(
        spy.mock.calls[spy.mock.calls.length - 1][0].detail
      ).toBeUndefined();
    });

    it('does not apply range-only date classes in multiple mode', async () => {
      const page = await newSpecPage({
        components: [WCDatepicker],
        html: `<wc-datepicker selection-mode="multiple" start-date="2022-01-01"></wc-datepicker>`,
        language: 'en'
      });

      await page.waitForChanges();

      const jan3 = Array.from(
        page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
      ).find((el) => el.dataset.date === '2022-01-03');
      const jan10 = Array.from(
        page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
      ).find((el) => el.dataset.date === '2022-01-10');

      jan3.click();
      jan10.click();
      await page.waitForChanges();

      const jan5 = Array.from(
        page.root.querySelectorAll<HTMLTableCellElement>('.wc-datepicker__date')
      ).find((el) => el.dataset.date === '2022-01-05');

      expect(jan5.classList.contains('wc-datepicker__date--in-range')).toBe(
        false
      );
      expect(jan5.classList.contains('wc-datepicker__date--start')).toBe(false);
      expect(jan5.classList.contains('wc-datepicker__date--end')).toBe(false);
    });

    it('selectionMode="range" matches two-click range selection', async () => {
      const page = await newSpecPage({
        components: [WCDatepicker],
        html: `<wc-datepicker selection-mode="range" start-date="2022-01-01"></wc-datepicker>`,
        language: 'en'
      });

      const spy = jest.fn();

      page.root.addEventListener('selectDate', spy);
      await page.waitForChanges();

      page.root
        .querySelector<HTMLTableCellElement>('.wc-datepicker__date')
        .click();

      triggerKeyDown(page, 'ArrowRight');
      triggerKeyDown(page, 'Space');

      expect(spy.mock.calls[0][0].detail).toEqual(['2021-12-26']);
      expect(spy.mock.calls[1][0].detail).toEqual(['2021-12-26', '2021-12-27']);
    });
  });

  describe('slots', () => {
    const slotHtml = {
      nextYear: `<span slot="button-year-next">next year</span>`,
      prevYear: `<span slot="button-year-prev">prev year</span>`,
      nextMonth: `<span slot="button-month-next">next month</span>`,
      prevMonth: `<span slot="button-month-prev">prev month</span>`,
      clear: `<span slot="button-clear">clear</span>`,
      today: `<span slot="button-today">today</span>`
    };

    it('contains slot content if given', async () => {
      const page = await newSpecPage({
        components: [WCDatepicker],
        html: `<wc-datepicker show-year-stepper show-month-stepper show-clear-button show-today-button>
  ${slotHtml.nextYear}
  ${slotHtml.prevYear}
  ${slotHtml.nextMonth}
  ${slotHtml.prevMonth}
  ${slotHtml.clear}
  ${slotHtml.today}
</wc-datepicker>`,
        language: 'en'
      });

      await page.waitForChanges();

      expect(
        page.root.querySelector('.wc-datepicker__previous-year-button')
          .innerHTML
      ).toContain(slotHtml.prevYear);
      expect(
        page.root.querySelector('.wc-datepicker__previous-month-button')
          .innerHTML
      ).toContain(slotHtml.prevMonth);
      expect(
        page.root.querySelector('.wc-datepicker__next-year-button').innerHTML
      ).toContain(slotHtml.nextYear);
      expect(
        page.root.querySelector('.wc-datepicker__next-month-button').innerHTML
      ).toContain(slotHtml.nextMonth);
      expect(
        page.root.querySelector('.wc-datepicker__today-button').innerHTML
      ).toContain(slotHtml.today);
      expect(
        page.root.querySelector('.wc-datepicker__clear-button').innerHTML
      ).toContain(slotHtml.clear);
    });

    it('not contains slot content if not given', async () => {
      const page = await newSpecPage({
        components: [WCDatepicker],
        html: `<wc-datepicker show-year-stepper show-month-stepper show-clear-button show-today-button></wc-datepicker>`,
        language: 'en'
      });

      await page.waitForChanges();

      expect(
        page.root.querySelector('.wc-datepicker__previous-year-button')
          .innerHTML
      ).not.toContain(slotHtml.prevYear);
      expect(
        page.root.querySelector('.wc-datepicker__previous-month-button')
          .innerHTML
      ).not.toContain(slotHtml.prevMonth);
      expect(
        page.root.querySelector('.wc-datepicker__next-year-button').innerHTML
      ).not.toContain(slotHtml.nextYear);
      expect(
        page.root.querySelector('.wc-datepicker__next-month-button').innerHTML
      ).not.toContain(slotHtml.nextMonth);
      expect(
        page.root.querySelector('.wc-datepicker__today-button').innerHTML
      ).not.toContain(slotHtml.today);
      expect(
        page.root.querySelector('.wc-datepicker__clear-button').innerHTML
      ).not.toContain(slotHtml.clear);
    });
  });
});
