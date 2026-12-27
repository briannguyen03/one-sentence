// blackjack.c, taught from nothing in your browser. The same table, the same
// learning and the same 100,000 hands as startTrain() in the original.

const ALPHA = 0.1618, GAMMA = 0.899, START = 0.314, END = 0.02718;
export const HANDS = 100000;
const RANKS = '23456789TJQKA';   // a card is 0 to 51: suit * 13 + rank, suits H D C S

export const rank = (card) => RANKS[card % 13];
export const suit = (card) => Math.floor(card / 13);
const value = (card) => { const r = card % 13; return r < 8 ? r + 2 : r < 12 ? 10 : 11; };

// The best total, and whether an ace still counts as 11
export function total(hand) {
  let sum = 0, aces = 0;
  for (const c of hand) { sum += value(c); if (c % 13 === 12) aces++; }
  while (sum > 21 && aces > 0) { sum -= 10; aces--; }
  return { sum, soft: aces > 0 ? 1 : 0 };
}

export function makeAgent(random = Math.random) {
  const Q = new Float32Array(22 * 12 * 2 * 2);
  const deck = Uint8Array.from({ length: 52 }, (_, i) => i);
  let hands = 0, wins = 0, top = 0;

  // The original shuffles all 52. Only the cards that get dealt need it.
  const deal = () => { const j = top + Math.floor(random() * (52 - top)), c = deck[j]; deck[j] = deck[top]; deck[top++] = c; return c; };
  const upcard = (card) => (card % 13 === 12 ? 1 : value(card));
  const at = ({ sum, soft }, up) => (Math.min(21, Math.max(4, sum)) * 24 + up * 2 + soft) * 2;   // + 0 to stand, + 1 to hit
  const choose = (s) => (Q[s] > Q[s + 1] ? 0 : Q[s + 1] > Q[s] ? 1 : random() < 0.5 ? 0 : 1);

  function finish(mine, dealer) {
    while (total(dealer).sum < 17) dealer.push(deal());
    const a = total(mine).sum, b = total(dealer).sum;
    return b > 21 || a > b ? 1 : a === b ? 0 : -1;
  }

  function learn() {
    const epsilon = Math.max(END, START - (++hands * (START - END)) / HANDS);
    top = 0;
    const mine = [deal(), deal()], dealer = [deal(), deal()], up = upcard(dealer[0]);
    for (;;) {
      const s = at(total(mine), up), move = random() < epsilon ? (random() < 0.5 ? 0 : 1) : choose(s), q = s + move;
      let reward, next = 0, over = true;
      if (move === 0) reward = finish(mine, dealer);
      else {
        mine.push(deal());
        const t = total(mine);
        if (t.sum > 21) reward = -1;
        else if (t.sum === 21) reward = 1;
        else { const n = at(t, up); reward = 0; next = Math.max(Q[n], Q[n + 1]); over = false; }
      }
      Q[q] += ALPHA * (reward + GAMMA * next - Q[q]);
      if (over) { if (reward > 0) wins++; return; }
    }
  }

  return {
    get hands() { return hands; },
    get rate() { return hands ? wins / hands : 0; },
    train(n) { for (let i = 0; i < n && hands < HANDS; i++) learn(); return hands < HANDS; },
    // One hand with everything it knows so far and no guessing. `moves` has one entry per decision.
    play() {
      top = 0;
      const mine = [deal(), deal()], dealer = [deal(), deal()], up = upcard(dealer[0]), moves = [];
      for (;;) {
        const t = total(mine);
        if (t.sum >= 21) break;
        const hit = choose(at(t, up)) === 1;
        moves.push({ sum: t.sum, soft: t.soft, up, hit });
        if (!hit) break;
        mine.push(deal());
      }
      const result = total(mine).sum > 21 ? -1 : finish(mine, dealer);
      return { mine, dealer, up, moves, result };
    }
  };
}
