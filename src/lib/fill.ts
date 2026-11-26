export function fill(template: string, values: Record<string, string | number> = {}) {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    if (!(name in values)) throw new Error(`Missing value "${name}" for text: ${template}`);
    return String(values[name]);
  });
}
