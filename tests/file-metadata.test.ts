import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolveFileMimeType, withFileExtension } from '../src/common/utils/file-metadata.ts'

test('original document extensions identify UUID-hosted files served as generic binary data', () => {
  assert.equal(
    resolveFileMimeType('14-tin-nhan-ho-tro.md', 'application/octet-stream', 'binary/octet-stream'),
    'text/markdown',
  )
  assert.equal(resolveFileMimeType('Nội quy.PDF', 'application/octet-stream'), 'application/pdf')
  assert.equal(
    resolveFileMimeType('Nội quy.docx', 'application/octet-stream'),
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  )
})

test('specific MIME metadata takes precedence and handles parameters and generic fallbacks', () => {
  assert.equal(resolveFileMimeType('document', 'APPLICATION/PDF; charset=utf-8'), 'application/pdf')
  assert.equal(
    resolveFileMimeType('document', 'application/octet-stream', 'text/plain; charset=utf-8'),
    'text/plain',
  )
  assert.equal(resolveFileMimeType('document', null, 'application/octet-stream'), '')
  assert.equal(resolveFileMimeType('document.unknown', 'application/octet-stream'), '')
})

test('title-only downloads receive their document extension while original names are preserved', () => {
  assert.equal(withFileExtension('Nội quy', 'application/pdf'), 'Nội quy.pdf')
  assert.equal(withFileExtension('14-tin-nhan-ho-tro', 'text/markdown'), '14-tin-nhan-ho-tro.md')
  assert.equal(
    withFileExtension(
      'Nội quy',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ),
    'Nội quy.docx',
  )
  assert.equal(withFileExtension('Nội quy.PDF', 'application/pdf'), 'Nội quy.PDF')
  assert.equal(withFileExtension('Nội quy.md', 'text/plain'), 'Nội quy.md')
  assert.equal(withFileExtension('document', 'application/octet-stream'), 'document')
})
