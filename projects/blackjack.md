---
title: A blackjack player
line: It lost half a million hands to get this good.
made: C, Q-learning, no libraries
when: November 2025
repo: blackjack-agent
draft: true
---

This is a C program that taught itself blackjack. I never told it how to play well. I gave it two moves, hit and stand, and let it guess.

Then it plays 100,000 hands against a dealer and remembers what worked. I also let it go for a million once. It took two seconds, and it lost 521,831 of them.

![Terminal output from a run of a million hands, ending with a 40.67% win rate and four sample decisions](/img/blackjack.webp "A million hands. Not a great night.")

## How it learns

The method is called Q-learning, but it's really just a big table of notes. For every situation, it writes down how well each move has gone so far. A situation is three things:

- what it's holding
- the card the dealer is showing
- whether it has an ace that can still count as 11

After every hand, it goes back and adjusts the note for the move it made. Win, and the number goes up. Lose, and it goes down. This is the same thing in math:

```
Q(s, a) ← Q(s, a) + α [ r + γ max Q(s', a') − Q(s, a) ]
```

It also has to try things it doesn't think will work, or it would never find out it was wrong. So at the start about a third of its moves are random, and by the end it's under 3%.

## The settings

Every program like this has a few numbers you have to pick yourself. Mine are:

- **0.1618** for how fast it learns, which is the golden ratio divided by 10.
- **0.314** for how often it guesses at the start, which is pi divided by 10.
- **0.02718** for how often it guesses at the end, which is e divided by 100.

## Is it any good?

It wins about 40.6% of the time. That sounds bad, but the house is supposed to win at blackjack, and playing ten times more hands barely moves the number.

I also didn't give it much to work with. It can't double down or split, because I never added them.

To be fair, I went a little easy on it too. If it hits and lands on exactly 21, I count that as a win right away, even though the dealer could still tie. So the real number is a bit lower.

## It still can't decide about 16

If you train it a few times, it always agrees with itself on the easy hands. It will stand on 20 every single time.

But give it a 16 against a dealer's 10, and it depends on the day. Usually it hits. Sometimes it comes out of training convinced it should stand.

That one is my fault. It learns at the same speed the whole way through, so a bit of bad luck in the last few hands can change its mind. Slowing it down over time is the first thing I'd fix.

## Try it

The cards on my front page are this same program, rewritten to run in your browser. It learns from scratch every time you open them, then plays with what it figured out.

The C version also lets you play the dealer yourself. You start with $100, and it's fake, which is probably for the best.
