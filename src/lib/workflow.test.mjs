import assert from 'node:assert/strict'
import test from 'node:test'
import { canTransition } from './workflow.mjs'

test('Creators can submit drafts and cancel drafts or submitted requests', () => {
  assert.equal(canTransition('Creator', 'draft', 'submit'), true)
  assert.equal(canTransition('Creator', 'draft', 'cancel'), true)
  assert.equal(canTransition('Creator', 'submitted', 'cancel'), true)
})

test('Reviewers can only approve or reject submitted requests', () => {
  assert.equal(canTransition('Reviewer', 'submitted', 'approve'), true)
  assert.equal(canTransition('Reviewer', 'submitted', 'reject'), true)
  assert.equal(canTransition('Reviewer', 'draft', 'approve'), false)
  assert.equal(canTransition('Reviewer', 'approved', 'reject'), false)
})

test('roles cannot perform each other’s actions or repeat terminal transitions', () => {
  assert.equal(canTransition('Creator', 'submitted', 'approve'), false)
  assert.equal(canTransition('Reviewer', 'submitted', 'cancel'), false)
  assert.equal(canTransition('Creator', 'cancelled', 'submit'), false)
  assert.equal(canTransition('Creator', 'approved', 'cancel'), false)
})
