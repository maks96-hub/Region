/** Версия одним файлом: без сервера и без связи с программами на компьютере */
export const DEMO = import.meta.env.MODE === 'single';
/** Игра открыта с сайта в интернете, а не со своего компьютера: сервера-моста там нет, прогресс хранит браузер */
export const HOSTED = !DEMO && typeof location !== 'undefined' && location.protocol === 'https:';
