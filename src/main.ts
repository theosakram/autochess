import { createGame, rollWheel } from './game/game';
import { mountApp } from './ui/app';
import { showHome } from './ui/home';
import './style.css';

const PLAYER_ID = 'you';

const root = document.querySelector<HTMLElement>('#app')!;
const { botLevel, season } = await showHome(root);

const seed = Date.now();
const state = createGame(seed, [
  { id: PLAYER_ID, name: 'You', isBot: false },
  ...Array.from({ length: 7 }, (_, i) => ({ id: `bot${i + 1}`, name: `Bot ${i + 1}`, isBot: true, botLevel })),
], rollWheel(seed), season);

await mountApp(root, state, PLAYER_ID);
