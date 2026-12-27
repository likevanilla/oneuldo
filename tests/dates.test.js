import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import process from 'node:process'
import { URL } from 'node:url'
import { test } from 'node:test'
import { addDays, changeMonth, getWeek, getCalendarWeeks, getDateKey, getDelayToNextDay, getMonthStart, isDateKey } from '../src/dates.js'

test('calendar dates validate leap years, early years and malformed values', () => {
  for (const valid of ['0001-01-01', '2000-02-29', '2028-02-29', '9999-12-31']) assert.equal(isDateKey(valid), true)
  for (const invalid of ['0000-01-01', '1900-02-29', '2026-02-29', '2026-04-31', '2026-13-01', '2026-1-01', '', null, ['2026-12-15']]) {
    assert.equal(isDateKey(invalid), false)
  }
})

test('month, year and leap-day transitions use local calendar dates without changing their input', () => {
  for (const [year, month, day, expected] of [[2026, 11, 31, '2027-01-01'], [2028, 1, 28, '2028-02-29'], [2028, 1, 29, '2028-03-01'], [2026, 1, 28, '2026-03-01']]) {
    const date = new Date(year, month, day, 23, 45)
    const original = date.getTime()
    assert.equal(getDateKey(addDays(date, 1)), expected)
    assert.equal(date.getTime(), original)
  }
  const lastDay = new Date(2026, 11, 31, 12)
  assert.equal(getDateKey(getMonthStart(lastDay, 1)), '2027-01-01')
  assert.equal(getDateKey(getMonthStart(lastDay, -1)), '2026-11-01')
})

test('all dates appear exactly once in the correct weekday column', () => {
  for (const year of [1, 1900, 2000, 2026, 2028]) {
    for (let month = 0; month < 12; month++) {
      const start = new Date(0)
      start.setFullYear(year, month, 1)
      start.setHours(12, 0, 0, 0)
      const weeks = getCalendarWeeks(start)
      const dates = weeks.flat().filter(Boolean)
      assert.ok(weeks.length >= 4 && weeks.length <= 6)
      assert.equal(new Set(dates.map(getDateKey)).size, dates.length)
      assert.equal(dates.length, addDays(getMonthStart(start, 1), -1).getDate())
      assert.equal(dates[0].getDate(), 1)
      for (const week of weeks) {
        week.forEach((date, column) => {
          if (!date) return
          assert.equal(date.getDay(), column)
          assert.equal(date.getMonth(), month)
          assert.equal(date.getFullYear(), year)
        })
      }
    }
  }
})

test('next-day refresh is scheduled at midnight instead of a fixed 24-hour delay', () => {
  assert.equal(getDelayToNextDay(new Date(2026, 11, 31, 23, 59, 59, 900)), 100)
  assert.equal(getDelayToNextDay(new Date(2026, 11, 31, 12)), 12 * 60 * 60 * 1000)
})

test('local tomorrow and midnight remain correct across timezones and daylight-saving changes', () => {
  const datesUrl = new URL('../src/dates.js', import.meta.url).href
  for (const zone of ['Asia/Seoul', 'America/Los_Angeles', 'America/New_York', 'Pacific/Kiritimati']) {
    const script = `import assert from 'node:assert/strict';
      import {addDays,getDateKey,getDelayToNextDay} from ${JSON.stringify(datesUrl)};
      assert.equal(getDateKey(new Date(2026,0,1,0,30)), '2026-01-01');
      assert.equal(getDateKey(addDays(new Date(2026,11,31,23,50),1)), '2027-01-01');
      assert.equal(getDateKey(addDays(new Date(2026,2,7,2,30),1)), '2026-03-08');
      assert.equal(getDateKey(addDays(new Date(2026,9,31,2,30),1)), '2026-11-01');
      if (${JSON.stringify(zone)}.startsWith('America/')) {
        assert.equal(getDelayToNextDay(new Date(2026,2,8)), 23*60*60*1000);
        assert.equal(getDelayToNextDay(new Date(2026,10,1)), 25*60*60*1000);
      }
    `
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], { env: { ...process.env, TZ: zone }, encoding: 'utf8' })
    assert.equal(result.status, 0, zone + ': ' + result.stderr)
  }
})

test('week starts on Sunday and navigation keeps valid local dates across years and leap days', () => {
  const thursday = new Date(2026, 11, 31, 16)
  const week = getWeek(thursday)
  assert.deepEqual(week.map(getDateKey), [
    '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02',
  ])
  assert.deepEqual(getWeek(week[0]), week)
  assert.equal(getDateKey(changeMonth(thursday, 1)), '2027-01-31')
  assert.equal(getDateKey(changeMonth(new Date(2028, 2, 31), -1)), '2028-02-29')
  assert.equal(getDateKey(changeMonth(new Date(2026, 0, 30), 1)), '2026-02-28')
  assert.equal(getDateKey(thursday), '2026-12-31')
})
