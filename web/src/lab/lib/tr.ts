/** Мазмұнның тілі: әдепкіде қазақша (мәтін өзгермейді); орысша болса lib/ru.ts аудармашыны орнатады. */
let T: (s: string) => string = (s) => s;
export const tr = (s: string) => T(s);
export const setTr = (f: (s: string) => string) => { T = f; };
