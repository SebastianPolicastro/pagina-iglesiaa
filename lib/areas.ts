import { AREAS } from "./areas.mjs";

export { AREAS };
export const nombreArea = (id: string) => AREAS.find((a) => a.id === id)?.nombre ?? id;
