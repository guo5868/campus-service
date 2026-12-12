/**
 * token 落盘加密（沿用实验六做法）
 * 说明：前端加密只是提高门槛，真正的安全边界在 HTTPS 与服务端校验
 */
import CryptoJS from 'crypto-js'

const SECRET_KEY = 'campus-service-admin-2026'

export const encrypt = (plain) => CryptoJS.AES.encrypt(String(plain), SECRET_KEY).toString()

export const decrypt = (cipher) => {
  try {
    return CryptoJS.AES.decrypt(cipher, SECRET_KEY).toString(CryptoJS.enc.Utf8)
  } catch (e) {
    return ''
  }
}