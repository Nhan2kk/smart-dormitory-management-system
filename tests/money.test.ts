import assert from 'node:assert/strict'
import { test } from 'node:test'
import { caretAfterFormat, formatMoneyInput, parseMoneyInput } from '../src/common/utils/money.ts'

test('money input groups thousands with dots', () => {
  assert.equal(formatMoneyInput(0), '0')
  assert.equal(formatMoneyInput(100), '100')
  assert.equal(formatMoneyInput(100000), '100.000')
  assert.equal(formatMoneyInput(1500000), '1.500.000')
  assert.equal(formatMoneyInput(null), '')
})

test('money input parses typed text back to a number', () => {
  assert.equal(parseMoneyInput('1.500.000'), 1500000)
  assert.equal(parseMoneyInput('1.500.000 đ'), 1500000)
  assert.equal(parseMoneyInput('00120'), 120)
  assert.equal(parseMoneyInput(''), null)
  assert.equal(parseMoneyInput('abc'), null)
})

test('caret stays after the same digit once dots are inserted', () => {
  // "150000|0" → "1.500.000": 6 digits before the caret → after the sixth digit.
  assert.equal(caretAfterFormat('1.500.000', 6), 8)
  assert.equal(caretAfterFormat('1.500.000', 1), 1)
  assert.equal(caretAfterFormat('1.500.000', 0), 0)
  assert.equal(caretAfterFormat('1.500.000', 7), 9)
})
