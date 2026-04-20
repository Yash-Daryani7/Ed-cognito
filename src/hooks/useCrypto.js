import { useCallback, useMemo } from 'react'
import CryptoJS from 'crypto-js'

function toBase64(wordArray) {
  return CryptoJS.enc.Base64.stringify(wordArray)
}

function fromBase64(value) {
  return CryptoJS.enc.Base64.parse(value)
}

export default function useCrypto(passphrase, roomId) {
  const key = useMemo(() => {
    if (!passphrase || !roomId) {
      return null
    }

    return CryptoJS.PBKDF2(passphrase, roomId, {
      keySize: 256 / 32,
      iterations: 120000,
      hasher: CryptoJS.algo.SHA256,
    })
  }, [passphrase, roomId])

  const encrypt = useCallback(
    (plaintext) => {
      if (!key || !plaintext) {
        return ''
      }

      const iv = CryptoJS.lib.WordArray.random(16)
      const encrypted = CryptoJS.AES.encrypt(plaintext, key, {
        iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      })

      return JSON.stringify({
        algorithm: 'AES-256-CBC',
        iv: toBase64(iv),
        ciphertext: encrypted.ciphertext.toString(CryptoJS.enc.Base64),
      })
    },
    [key],
  )

  const decrypt = useCallback(
    (payload) => {
      if (!key || !payload) {
        return ''
      }

      try {
        const parsed = JSON.parse(payload)
        const iv = fromBase64(parsed.iv)
        const cipherParams = CryptoJS.lib.CipherParams.create({
          ciphertext: fromBase64(parsed.ciphertext),
        })

        return CryptoJS.AES.decrypt(cipherParams, key, {
          iv,
          mode: CryptoJS.mode.CBC,
          padding: CryptoJS.pad.Pkcs7,
        }).toString(CryptoJS.enc.Utf8)
      } catch (error) {
        console.warn('Unable to decrypt message payload.', error)
        return ''
      }
    },
    [key],
  )

  return {
    ready: Boolean(key),
    encrypt,
    decrypt,
  }
}
