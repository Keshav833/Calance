const FALLBACK_MESSAGE = "Something went wrong. Please try again.";

const firstMessage = (value) => {
  if (Array.isArray(value)) return value.find((v) => typeof v === "string") ?? null;
  if (typeof value === "string") return value;
  return null;
};

export const normalizeApiError = (error) => {
  const data = error?.response?.data;

  if (typeof data === "string" && data) {
    return { message: data, fieldErrors: {} };
  }

  if (!data || typeof data !== "object") {
    return { message: FALLBACK_MESSAGE, fieldErrors: {} };
  }

  if (typeof data.detail === "string" && data.detail) {
    return { message: data.detail, fieldErrors: {} };
  }

  const fieldErrors = {};
  const messages = [];

  for (const [key, value] of Object.entries(data)) {
    if (key === "non_field_errors") {
      const list = Array.isArray(value) ? value : [value];
      messages.push(...list.filter((v) => typeof v === "string"));
      continue;
    }
    const msg = firstMessage(value);
    if (msg) {
      fieldErrors[key] = Array.isArray(value) ? value : [msg];
      messages.push(msg);
    }
  }

  return {
    message: messages[0] ?? FALLBACK_MESSAGE,
    fieldErrors,
  };
};

export const getErrorMessage = (error) => normalizeApiError(error).message;
