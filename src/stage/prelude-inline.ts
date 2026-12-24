import { startPrelude } from './prelude'

/* Этот файл встраивается прямо в HTML главной страницы (scripts/prerender.mjs): заставка оживает, не дожидаясь загрузки остального кода */
const canvas = document.querySelector<HTMLCanvasElement>('.stage__prelude')
if (canvas) startPrelude(canvas)
