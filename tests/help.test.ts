import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchesHelpSearch } from '../src/features/help/utils/search.ts'
import { helpVi } from '../src/app/i18n/locales/help.vi.ts'
import { helpEn } from '../src/app/i18n/locales/help.en.ts'

test('Vietnamese search supports accents, uppercase Đ and multiple words', () => {
  assert.equal(matchesHelpSearch('Đăng ký nội trú và thanh toán', '  DANG   KY  '), true)
  assert.equal(matchesHelpSearch('Hóa đơn điện nước', 'dien hoa'), true)
  assert.equal(matchesHelpSearch('Chuyển phòng', 'chuyen hoan'), false)
  assert.equal(matchesHelpSearch('Quy trình nhận phòng', '  '), true)
})

test('all 24 guides have complete matching Vietnamese and English content', () => {
  const vi = Object.entries(helpVi.articles)
  const en: Record<string, { title: string; steps: string[]; note: string; question: string }> =
    helpEn.articles
  assert.equal(vi.length, 24)
  assert.deepEqual(Object.keys(helpVi.articles).sort(), Object.keys(helpEn.articles).sort())
  for (const [id, article] of vi) {
    assert.equal(article.steps.length, en[id].steps.length, id)
    for (const language of [article, en[id]]) {
      assert.ok(language.title.trim(), id)
      assert.ok(language.note.trim(), id)
      assert.ok(language.question.trim(), id)
      assert.ok(language.steps.length >= 4 && language.steps.every((step) => step.trim()), id)
    }
  }
})

test('shared help labels have the same translation structure', () => {
  function keys(value: unknown, prefix = ''): string[] {
    if (!value || typeof value !== 'object') return [prefix]
    return Object.entries(value).flatMap(([key, child]) => keys(child, `${prefix}.${key}`))
  }
  assert.deepEqual(keys(helpVi).sort(), keys(helpEn).sort())
})
