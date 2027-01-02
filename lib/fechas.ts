// Todas las fechas del sitio se muestran en hora de Buenos Aires, esté donde esté el servidor.
export const ZONA = "America/Argentina/Buenos_Aires";
export const parte = (d: Date, opciones: Intl.DateTimeFormatOptions) => d.toLocaleDateString("es-AR", { ...opciones, timeZone: ZONA });
export const fecha = (d: Date) => d.toLocaleString("es-AR", { dateStyle: "long", timeStyle: "short", hourCycle: "h23", timeZone: ZONA });
export const fechaBreve = (d: Date) => d.toLocaleString("es-AR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA });
export const hora = (d: Date) => d.toLocaleTimeString("es-AR", { timeStyle: "short", hourCycle: "h23", timeZone: ZONA });
// Año-mes-día, para comparar fechas y armar enlaces.
export const dia = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: ZONA });
// Formato que pide el campo de fecha y hora de los formularios.
export const paraCampo = (d: Date) => `${dia(d)}T${hora(d)}`;
// Un campamento ocupa varios días; una vigilia que termina a la madrugada, uno solo.
export const ultimoDia = (e: { start: Date; end: Date | null }) => { const d = e.end ? dia(new Date(e.end.getTime() - 6 * 36e5)) : ""; return d > dia(e.start) ? d : dia(e.start); };
