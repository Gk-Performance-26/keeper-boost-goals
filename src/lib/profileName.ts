export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 40;

/** Limpa espaços a mais e corta ao limite que a base de dados aceita. */
export const cleanName = (value: string) => value.replace(/\s+/g, " ").trim().slice(0, NAME_MAX_LENGTH);

/** Um nome público: 2 a 40 caracteres e nunca um email. */
export const isValidName = (value: string) => cleanName(value).length >= NAME_MIN_LENGTH && !value.includes("@");
