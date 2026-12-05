const COMMON_WORDS = ['password', '123456', 'qwerty', 'letmein', 'welcome', 'iloveyou', 'motocare']

export function passwordChecks(password, email) {
  const lower = password.toLowerCase()
  const emailName = email.split('@')[0].toLowerCase()

  const hasCommonWord = COMMON_WORDS.some((word) => lower.includes(word))
  const hasEmailName = emailName.length >= 3 && lower.includes(emailName)

  return [
    { label: 'At least 12 characters', ok: password.length >= 12 },
    { label: 'A lowercase letter', ok: /[a-z]/.test(password) },
    { label: 'An uppercase letter', ok: /[A-Z]/.test(password) },
    { label: 'A number', ok: /[0-9]/.test(password) },
    { label: 'A symbol such as ! @ # $ ?', ok: /[^A-Za-z0-9]/.test(password) },
    {
      label: 'No common word and no part of your email',
      ok: password.length > 0 && !hasCommonWord && !hasEmailName,
    },
  ]
}