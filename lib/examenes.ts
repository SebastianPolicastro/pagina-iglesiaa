// Un material puede tener varios exámenes: el primero está en formUrl y los demás en moreForms.
export const examenesDe = (m: { formUrl: string | null; moreForms: string[] }) => [m.formUrl, ...m.moreForms].filter((url): url is string => !!url);
export const guardarExamenes = ([primero, ...moreForms]: string[]) => ({ formUrl: primero ?? null, moreForms });
