/**
 * 生成唯一的客户端消息ID
 * 格式: client_<timestamp>_<random>_<sequence>
 * 总长度不超过64个字符
 * 
 * 用于消息幂等性校验，防止重复发送
 */

let sequence = 0
const MAX_SEQUENCE = 9999

/**
 * 生成唯一的客户端消息ID
 * @returns {string} 唯一的客户端消息ID，格式为client_<timestamp>_<random>_<sequence>
 */
export function generateClientMsgId(): string {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substring(2, 8)
  const seq = (sequence = (sequence + 1) % MAX_SEQUENCE).toString(36).padStart(2, '0')
  
  const clientMsgId = `client_${timestamp}_${random}_${seq}`
  
  // 验证长度不超过64个字符
  if (clientMsgId.length > 64) {
    // 如果超过64字符，截断随机部分
    const maxRandomLen = 64 - `client_${timestamp}__${seq}`.length
    const truncatedRandom = random.substring(0, Math.max(1, maxRandomLen))
    return `client_${timestamp}_${truncatedRandom}_${seq}`
  }
  
  return clientMsgId
}

/**
 * 验证clientMsgId是否符合VARCHAR(64)格式要求
 * @param {string} clientMsgId - 待验证的客户端消息ID
 * @returns {boolean} 是否符合要求
 */
export function validateClientMsgId(clientMsgId: string): boolean {
  if (!clientMsgId || typeof clientMsgId !== 'string') {
    return false
  }
  
  // 检查长度不超过64
  if (clientMsgId.length > 64) {
    return false
  }
  
  // 检查非空
  if (clientMsgId.trim().length === 0) {
    return false
  }
  
  // 检查格式：只允许字母、数字、下划线和连字符
  const validPattern = /^[a-zA-Z0-9_-]+$/
  if (!validPattern.test(clientMsgId)) {
    return false
  }
  
  return true
}

/**
 * 生成并验证客户端消息ID
 * @returns {string} 验证通过的唯一客户端消息ID
 * @throws {Error} 如果生成的ID不符合要求
 */
export function generateAndValidateClientMsgId(): string {
  const clientMsgId = generateClientMsgId()
  
  if (!validateClientMsgId(clientMsgId)) {
    throw new Error(`Generated clientMsgId is invalid: ${clientMsgId}`)
  }
  
  return clientMsgId
}

export default {
  generateClientMsgId,
  validateClientMsgId,
  generateAndValidateClientMsgId
}