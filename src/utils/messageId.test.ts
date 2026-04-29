/**
 * clientMsgId 生成器测试
 * 运行: npx vitest run src/utils/messageId.test.ts
 */

import { describe, it, expect } from 'vitest'
import { generateClientMsgId, validateClientMsgId, generateAndValidateClientMsgId } from './messageId'

describe('messageId', () => {
  describe('generateClientMsgId', () => {
    it('should generate a unique ID', () => {
      const id1 = generateClientMsgId()
      const id2 = generateClientMsgId()
      expect(id1).not.toBe(id2)
    })

    it('should generate ID with correct format', () => {
      const id = generateClientMsgId()
      expect(id).toMatch(/^client_[a-z0-9]+_[a-z0-9]+_[a-z0-9]+$/)
    })

    it('should generate ID with length <= 64', () => {
      for (let i = 0; i < 100; i++) {
        const id = generateClientMsgId()
        expect(id.length).toBeLessThanOrEqual(64)
      }
    })

    it('should generate unique IDs in sequence', () => {
      const ids = new Set<string>()
      for (let i = 0; i < 1000; i++) {
        const id = generateClientMsgId()
        expect(ids.has(id)).toBe(false)
        ids.add(id)
      }
    })
  })

  describe('validateClientMsgId', () => {
    it('should return true for valid ID', () => {
      const id = generateClientMsgId()
      expect(validateClientMsgId(id)).toBe(true)
    })

    it('should return false for empty string', () => {
      expect(validateClientMsgId('')).toBe(false)
    })

    it('should return false for null', () => {
      expect(validateClientMsgId(null as any)).toBe(false)
    })

    it('should return false for undefined', () => {
      expect(validateClientMsgId(undefined as any)).toBe(false)
    })

    it('should return false for ID longer than 64 chars', () => {
      const longId = 'a'.repeat(65)
      expect(validateClientMsgId(longId)).toBe(false)
    })

    it('should return false for ID with special characters', () => {
      expect(validateClientMsgId('client_123_abc@')).toBe(false)
      expect(validateClientMsgId('client_123_abc#')).toBe(false)
      expect(validateClientMsgId('client_123_abc!')).toBe(false)
    })

    it('should return true for ID with allowed characters', () => {
      expect(validateClientMsgId('client_123-abc')).toBe(true)
      expect(validateClientMsgId('client_123_abc')).toBe(true)
    })
  })

  describe('generateAndValidateClientMsgId', () => {
    it('should generate and return valid ID', () => {
      const id = generateAndValidateClientMsgId()
      expect(validateClientMsgId(id)).toBe(true)
    })
  })
})