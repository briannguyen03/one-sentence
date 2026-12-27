---
title: A face for an AI
line: It's a blob, but it's a good listener.
made: JavaScript, Three.js, GLSL, Raspberry Pi 5
when: December 2026
draft: true
---

I have a Hermes agent, which is an AI assistant that runs on a Raspberry Pi. It can hold a conversation and actually do things for me. But there was nothing to look at while it did.

So I made it one. It's not a human face, it's a blob of liquid metal.

![The four states: a calm sphere, a thin ring, a churning blob, and a ring with spikes](/img/face-states.webp "Idle, listening, thinking, speaking")

When it has nothing to do, it just floats there. When I talk, it opens up into a ring. When it's thinking, it churns around. When it talks back, the ring grows spikes that move with its voice.

## The agent doesn't know it's a blob

All the agent does is send a tiny message, like `{"state": "thinking"}`. The face works out what that should look like.

I kept them separate so I can change one without breaking the other. The agent could move to a different computer, or I could give it a completely different face, and neither one would notice.

I did end up giving it a second face. It's two eyes on a grid of big pixels.

![The speaking ring in black and orange lava, and a dark grid of pixels with two white eyes](/img/face-looks.webp "The blob dressed up as lava, and the pixel face")

## Talking to it

I say its name and ask it something. It answers out loud, waits in case I have a follow-up, and stops if I talk over it.

It can also talk first, for things like reminders. It plays a chime before it does, and it stays quiet at night.

## It misheard me

Speech recognition gets words wrong. Usually that's just annoying, but this agent can run commands on a real computer.

While I was testing, it misheard me and came up with `rm -rf`, which is the command for "delete this and don't ask questions". There's a safety check for exactly this. The safety check is another AI, and it approved it.

So now, anything it flags as risky gets refused if I ask by voice.

## The Pi is trying its best

It turns out liquid metal is a lot to ask of a computer the size of a deck of cards. When the blob is thinking, it runs at 30 frames per second. When it's talking, the spikes drag it down to 16.

Turning the detail down gets it to 24. The pixel face runs at 60, because it's only drawing squares.

## The actual plan

The face is part one of a robot.

Part two is an arm that holds the screen, so it can turn and look at you. Part three is a way to get around, either wheels or legs, I haven't decided.

So far I have part one. The only motors I own are nowhere near strong enough to lift a screen.
